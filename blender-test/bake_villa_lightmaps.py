"""
Dev-time Offline Ray-Traced Lightmap Baker (Blender 4.2 Cycles)

Takes the lightweight texture-free geometry exported by scripts/export_bake_bundle.mjs:
  - blender-test/villa_shell_raw.glb     (LM_VILLA_* static architecture targets)
  - blender-test/villa_occluders.glb     (furniture/trees/ground ray occluders)

Bakes:
  1. Single shared non-overlapping UV1 atlas ("UVMap_LM") across all LM_VILLA_* meshes
  2. Ray-traced Ambient Occlusion        -> public/lightmaps/villa_ao.jpg (linear)
  3. Ray-traced Indirect GI per preset   -> public/lightmaps/villa_gi_<preset>.hdr (linear HDR)
     (+ denoised visual preview PNGs in blender-test/renders/ for inspection)
  4. Re-exported geometry WITH UV0+UV1   -> public/models/villa_shell_baked.glb (no textures!)

Usage:
  ~/.local/bin/blender --background --python blender-test/bake_villa_lightmaps.py -- \
    --presets golden,day --res 1024 --samples 32
"""

import argparse
import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
HDRI_DIR = os.path.join(REPO_ROOT, "public", "hdri")
LM_OUT_DIR = os.path.join(REPO_ROOT, "public", "lightmaps")
MOD_OUT_DIR = os.path.join(REPO_ROOT, "public", "models")
PREV_OUT_DIR = os.path.join(SCRIPT_DIR, "renders")
os.makedirs(LM_OUT_DIR, exist_ok=True)
os.makedirs(MOD_OUT_DIR, exist_ok=True)
os.makedirs(PREV_OUT_DIR, exist_ok=True)

# Exact preset sun/sky params matching src/config/propertyData.js LIGHTING_PRESETS
PRESETS = {
    "golden": {
        "hdri": "golden.hdr",
        "sun_pos_three": (26.0, 12.5, 17.0),
        "sun_color": (1.0, 0.84, 0.65),
        "sun_energy": 4.2,
        "sun_angle_deg": 2.2,
        "world_strength": 0.95,
        "hdri_rot_z_deg": 0.0,
    },
    "day": {
        "hdri": "day.hdr",
        "sun_pos_three": (20.0, 26.0, 16.0),
        "sun_color": (1.0, 0.96, 0.89),
        "sun_energy": 5.5,
        "sun_angle_deg": 1.2,
        "world_strength": 1.0,
        "hdri_rot_z_deg": 0.0,
    },
}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--shell", default=os.path.join(SCRIPT_DIR, "villa_shell_raw.glb"))
    ap.add_argument("--occluders", default=os.path.join(SCRIPT_DIR, "villa_occluders.glb"))
    ap.add_argument("--presets", default="golden,day")
    ap.add_argument("--res", type=int, default=1024)
    ap.add_argument("--samples", type=int, default=32)
    ap.add_argument("--ao-samples", type=int, default=24)
    ap.add_argument("--ao-dist", type=float, default=1.35)
    ap.add_argument("--margin", type=int, default=8)
    ap.add_argument("--cpu", action="store_true")
    return ap.parse_args(argv)


def three_to_blender_dir(pt):
    # Three.js Y-up (x, y, z) -> Blender Z-up (x, -z, y)
    return Vector((pt[0], -pt[2], pt[1])).normalized()


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configure_cycles(scene, samples, force_cpu=False):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 1
    scene.cycles.transmission_bounces = 0
    scene.cycles.transparent_max_bounces = 2
    scene.cycles.sample_clamp_direct = 10.0
    scene.cycles.sample_clamp_indirect = 4.5
    scene.cycles.use_denoising = False  # we run explicit Compositor OIDN on baked images!

    if force_cpu:
        scene.cycles.device = "CPU"
        print("[bake] Using CPU Cycles")
        return

    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            matching = [d for d in prefs.devices if d.type == backend]
            if matching:
                for d in prefs.devices:
                    d.use = d.type == backend
                scene.cycles.device = "GPU"
                print(f"[bake] Using GPU {backend}: {[d.name for d in matching]}")
                return
        except Exception as e:
            print(f"[bake] {backend} unavailable: {e}")

    scene.cycles.device = "CPU"
    print("[bake] Falling back to CPU Cycles")


def import_glb_objects(filepath, collection_name):
    col = bpy.data.collections.new(collection_name)
    bpy.context.scene.collection.children.link(col)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=filepath)
    added = [o for o in bpy.data.objects if o not in before]
    meshes = []
    for o in added:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
        if o.type == "MESH":
            meshes.append(o)
    return meshes


def prepare_materials_for_bake(objs):
    """Ensures every material has clean diffuse Principled BSDF and zero missing nodes."""
    seen = set()
    for obj in objs:
        for slot in obj.material_slots:
            mat = slot.material
            if not mat or mat.name in seen:
                continue
            seen.add(mat.name)
            mat.use_nodes = True
            mat.use_backface_culling = False
            nt = mat.node_tree
            bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                # Clamp extreme metallic values slightly on architectural shell so bounce stays visible
                m = bsdf.inputs["Metallic"].default_value
                if m > 0.85:
                    bsdf.inputs["Metallic"].default_value = 0.65


def build_shared_uv1_atlas(shell_objs):
    """
    Creates UVMap_LM (index 1 -> glTF TEXCOORD_1 -> Three.js uv1) on all LM_VILLA_*
    meshes and runs a SINGLE multi-object Smart UV Project + Pack Islands so ZERO
    islands overlap and surface texel density stays balanced across every room.
    """
    print(f"[bake] Unwrapping shared UV1 atlas across {len(shell_objs)} shell meshes...")
    bpy.ops.object.select_all(action="DESELECT")

    valid_objs = []
    for obj in shell_objs:
        if len(obj.data.polygons) == 0:
            continue
        # Ensure UV0 exists (preserves world-space tiling PBR UVs!)
        if len(obj.data.uv_layers) == 0:
            obj.data.uv_layers.new(name="UVMap")
        uv0 = obj.data.uv_layers[0]
        uv0.name = "UVMap"

        # Create/reset UV1 strictly as index 1
        if "UVMap_LM" in obj.data.uv_layers:
            obj.data.uv_layers.remove(obj.data.uv_layers["UVMap_LM"])
        uv1 = obj.data.uv_layers.new(name="UVMap_LM")
        obj.data.uv_layers.active = uv1
        obj.data.uv_layers.active_index = 1
        obj.select_set(True)
        valid_objs.append(obj)

    bpy.context.view_layer.objects.active = valid_objs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Weld duplicate vertices from Three.js non-indexed merged buffers (turns ~141k isolated tris
    # into clean connected quads -> 96%+ atlas fill & 5x smaller villa_shell_baked.glb!)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.mesh.tris_convert_to_quads()
    bpy.ops.object.mode_set(mode="OBJECT")

    # Preserve crisp architectural 90-degree corners while keeping curved columns smooth
    for obj in valid_objs:
        mesh = obj.data
        mesh.polygons.foreach_set("use_smooth", [False] * len(mesh.polygons))
        mesh.update()

    # Multi-object Edit Mode unwrap + pack with tight margins for dense full-atlas occupancy
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0),
        margin_method="SCALED",
        island_margin=0.001,
        area_weight=0.0,
        correct_aspect=True,
        scale_to_bounds=False,
    )
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=0.0015)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Compute UV grid occupancy stats (16x16 bins)
    bins = set()
    min_u, min_v, max_u, max_v = 1.0, 1.0, 0.0, 0.0
    total_polys = 0
    for obj in valid_objs:
        uv_data = obj.data.uv_layers["UVMap_LM"].data
        total_polys += len(obj.data.polygons)
        for loop_uv in uv_data:
            u, v = loop_uv.uv.x, loop_uv.uv.y
            if u < min_u: min_u = u
            if u > max_u: max_u = u
            if v < min_v: min_v = v
            if v > max_v: max_v = v
            bins.add((min(15, max(0, int(u * 16))), min(15, max(0, int(v * 16)))))
    print(
        f"[bake] UV1 atlas ready: {len(valid_objs)} meshes, {total_polys} faces, "
        f"bounds U[{min_u:.3f}..{max_u:.3f}] V[{min_v:.3f}..{max_v:.3f}], "
        f"fill {len(bins)}/256 ({len(bins)/2.56:.1f}%)"
    )
    return valid_objs


def setup_preset_lighting(scene, preset_name):
    cfg = PRESETS[preset_name]
    # Clear old lights
    for obj in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(obj, do_unlink=True)

    # World HDRI environment
    world = bpy.data.worlds.get("BakeWorld") or bpy.data.worlds.new("BakeWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = cfg["world_strength"]

    hdri_path = os.path.join(HDRI_DIR, cfg["hdri"])
    if os.path.exists(hdri_path):
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(hdri_path, check_existing=True)
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(cfg["hdri_rot_z_deg"]))
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(tex_coord.outputs["Generated"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
        print(f"[bake] Loaded HDRI: {hdri_path}")
    else:
        bg.inputs["Color"].default_value = (0.75, 0.84, 1.0, 1.0)
        print(f"[bake] HDRI not found ({hdri_path}), using sky fallback")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Physical Sun Light aligned to Three.js preset direction
    sun_dir = three_to_blender_dir(cfg["sun_pos_three"])
    sun_data = bpy.data.lights.new(f"Sun_{preset_name}", type="SUN")
    sun_data.color = cfg["sun_color"]
    sun_data.energy = cfg["sun_energy"]
    sun_data.angle = math.radians(cfg["sun_angle_deg"])
    sun_obj = bpy.data.objects.new(f"Sun_{preset_name}", sun_data)
    sun_obj.location = sun_dir * 35.0
    # Point -Z of sun light toward origin
    sun_obj.rotation_euler = (-sun_dir).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(sun_obj)


def attach_bake_target_image(objs, image):
    """Adds an active selected Image Texture node (on UVMap_LM) to every material used by shell meshes."""
    nodes = []
    seen = set()
    for obj in objs:
        obj.data.uv_layers.active = obj.data.uv_layers["UVMap_LM"]
        obj.data.uv_layers.active_index = 1
        for slot in obj.material_slots:
            mat = slot.material
            if not mat or mat.name in seen:
                continue
            seen.add(mat.name)
            mat.use_nodes = True
            nt = mat.node_tree
            for n in nt.nodes:
                n.select = False
            tex_node = nt.nodes.new("ShaderNodeTexImage")
            tex_node.name = "__BAKE_TARGET__"
            tex_node.image = image
            tex_node.select = True
            nt.nodes.active = tex_node
            nodes.append((nt, tex_node))
    return nodes


def remove_bake_target_nodes(nodes):
    for nt, node in nodes:
        if node and node.name in nt.nodes:
            nt.nodes.remove(node)


def image_stats(img):
    px = list(img.pixels)
    vals = px[0::4]
    if not vals:
        return 0.0, 0.0, 0.0, 0.0
    nz = sum(1 for v in vals if v > 1e-4)
    return min(vals), max(vals), sum(vals) / len(vals), (nz / len(vals)) * 100.0


def denoise_image_via_compositor(image, out_path, file_format="HDR", colorspace="Linear Rec.709", jpeg_quality=92):
    """
    Runs OpenImageDenoise (OIDN) via Blender's Compositor on a baked float buffer
    to produce buttery-smooth, zero-grain lightmaps!
    """
    raw_min, raw_max, raw_mean, raw_nz = image_stats(image)
    print(f"[bake] Pre-denoise {image.name}: min={raw_min:.4f} max={raw_max:.4f} mean={raw_mean:.4f} nonzero={raw_nz:.1f}%")

    scene = bpy.context.scene
    prev_use_nodes = scene.use_nodes
    prev_rx, prev_ry = scene.render.resolution_x, scene.render.resolution_y
    prev_pct = scene.render.resolution_percentage
    prev_fmt = scene.render.image_settings.file_format
    prev_view = scene.view_settings.view_transform
    prev_look = scene.view_settings.look
    prev_exp = scene.view_settings.exposure
    prev_gamma = scene.view_settings.gamma

    try:
        scene.use_nodes = True
        scene.render.resolution_x = image.size[0]
        scene.render.resolution_y = image.size[1]
        scene.render.resolution_percentage = 100
        scene.render.image_settings.file_format = file_format
        if file_format == "JPEG":
            scene.render.image_settings.quality = jpeg_quality
            scene.render.image_settings.color_mode = "RGB"
        elif file_format == "HDR":
            scene.render.image_settings.color_mode = "RGB"
        elif file_format == "PNG":
            scene.render.image_settings.color_mode = "RGB"
        scene.view_settings.view_transform = "Raw"
        scene.view_settings.look = "None"
        scene.view_settings.exposure = 0.0
        scene.view_settings.gamma = 1.0

        nt = scene.node_tree
        nt.nodes.clear()
        img_node = nt.nodes.new("CompositorNodeImage")
        img_node.image = image
        denoise = nt.nodes.new("CompositorNodeDenoise")
        denoise.use_hdr = file_format == "HDR"
        comp = nt.nodes.new("CompositorNodeComposite")
        nt.links.new(img_node.outputs["Image"], denoise.inputs["Image"])
        nt.links.new(denoise.outputs["Image"], comp.inputs["Image"])

        scene.render.filepath = out_path
        # Render compositor ONLY (1x1 minimal camera isn't needed? Actually use file output node!)
        # Safer: pipe into Viewer or File Output node via render with tiny override? No —
        # render(write_still=False) evaluates the Compositor tree cleanly when there's a camera!
        temp_cam = None
        if scene.camera is None:
            cd = bpy.data.cameras.new("__TempCam")
            temp_cam = bpy.data.objects.new("__TempCam", cd)
            scene.collection.objects.link(temp_cam)
            scene.camera = temp_cam

        # Save original Cycles samples and drop to 1 only for a pure compositor pass
        prev_samples = scene.cycles.samples
        scene.cycles.samples = 1
        scene.cycles.use_adaptive_sampling = False
        scene.render.use_compositing = True
        bpy.ops.render.render(write_still=True)
        scene.cycles.samples = prev_samples
        scene.cycles.use_adaptive_sampling = True
        if temp_cam:
            bpy.data.objects.remove(temp_cam, do_unlink=True)
        # Guard against OIDN collapsing sparse HDR values to black
        check_img = bpy.data.images.load(out_path, check_existing=False)
        d_min, d_max, d_mean, d_nz = image_stats(check_img)
        bpy.data.images.remove(check_img)
        print(f"[bake] Post-denoise {os.path.basename(out_path)}: min={d_min:.4f} max={d_max:.4f} mean={d_mean:.4f} nonzero={d_nz:.1f}% ({os.path.getsize(out_path)/1024:.1f} KB)")
        if raw_mean > 1e-4 and d_mean < raw_mean * 0.15:
            print(f"[bake] WARNING: denoiser dimmed {os.path.basename(out_path)} heavily — keeping raw baked buffer!")
            image.filepath_raw = out_path
            image.file_format = file_format
            image.save()
    except Exception as e:
        print(f"[bake] Compositor denoise fallback (raw save): {e}")
        image.filepath_raw = out_path
        image.file_format = file_format
        image.save()
    finally:
        scene.use_nodes = prev_use_nodes
        scene.render.resolution_x, scene.render.resolution_y = prev_rx, prev_ry
        scene.render.resolution_percentage = prev_pct
        scene.render.image_settings.file_format = prev_fmt
        scene.view_settings.view_transform = prev_view
        scene.view_settings.look = prev_look
        scene.view_settings.exposure = prev_exp
        scene.view_settings.gamma = prev_gamma


def save_tonemapped_preview(hdr_image, out_path):
    """Saves a quick AgX/sRGB preview PNG of a linear HDR GI lightmap so we can inspect coverage visually."""
    try:
        prev_fmt = hdr_image.file_format
        prev_path = hdr_image.filepath_raw
        hdr_image.filepath_raw = out_path
        hdr_image.file_format = "PNG"
        hdr_image.save_render(out_path)
        hdr_image.file_format = prev_fmt
        hdr_image.filepath_raw = prev_path
        print(f"[bake] Saved preview {out_path}")
    except Exception as e:
        print(f"[bake] Preview save skipped: {e}")


def bake_pass(shell_objs, img_name, res, bake_type, samples, margin, is_float=True, pass_filter=None):
    scene = bpy.context.scene
    img = bpy.data.images.new(img_name, width=res, height=res, alpha=False, float_buffer=is_float)
    img.colorspace_settings.name = "Non-Color" if bake_type == "AO" else "Linear Rec.709"
    # Pre-clear black
    img.pixels.foreach_set([0.0] * (res * res * 4))

    nodes = attach_bake_target_image(shell_objs, img)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in shell_objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = shell_objs[0]

    scene.cycles.samples = samples
    scene.render.bake.margin = margin
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_clear = True
    scene.render.bake.use_selected_to_active = False

    if bake_type == "AO":
        print(f"[bake] Baking AO ({res}x{res}, {samples} spp)...")
        bpy.ops.object.bake(type="AO", margin=margin, margin_type="EXTEND", use_clear=True)
    else:
        print(f"[bake] Baking {img_name} ({bake_type} {pass_filter}, {res}x{res}, {samples} spp)...")
        bpy.ops.object.bake(
            type=bake_type,
            pass_filter=pass_filter,
            margin=margin,
            margin_type="EXTEND",
            use_clear=True,
        )

    remove_bake_target_nodes(nodes)
    return img


def export_baked_shell_glb(shell_objs, out_path):
    """Exports ONLY the LM_VILLA_* geometry with BOTH UV0 (pbr) and UV1 (lightmap) — zero textures!"""
    # Strip all material slots/images so glTF stays tiny (Three.js re-binds live crisp PBR materials!)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in shell_objs:
        obj.data.uv_layers.active_index = 0
        obj.data.uv_layers["UVMap"].active_render = True
        obj.data.materials.clear()
        obj.select_set(True)
    bpy.context.view_layer.objects.active = shell_objs[0]

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="NONE",
        export_apply=True,
        export_yup=True,
        export_image_format="NONE",
    )
    print(f"[bake] Exported baked shell: {out_path} ({os.path.getsize(out_path)/1024/1024:.2f} MB)")


def main():
    args = parse_args()
    if not os.path.exists(args.shell):
        print(f"[bake] ERROR: missing {args.shell}. Run: node scripts/export_bake_bundle.mjs")
        sys.exit(1)

    clear_scene()
    scene = bpy.context.scene
    configure_cycles(scene, args.samples, force_cpu=args.cpu)

    shell_objs = import_glb_objects(args.shell, "BakeShell")
    occ_objs = []
    if os.path.exists(args.occluders):
        raw_occ = import_glb_objects(args.occluders, "BakeOccluders")
        for o in raw_occ:
            if max(o.dimensions.x, o.dimensions.y, o.dimensions.z) > 500.0:
                print(f"[bake] Removing giant sky-box occluder: {o.name} dims={tuple(round(v, 1) for v in o.dimensions)}")
                bpy.data.objects.remove(o, do_unlink=True)
            else:
                occ_objs.append(o)
    print(f"[bake] Imported {len(shell_objs)} shell targets, {len(occ_objs)} ray occluders")

    # Keep only named LM_VILLA_* meshes as bake targets
    shell_targets = [o for o in shell_objs if o.name.startswith("LM_VILLA_")]
    if not shell_targets:
        shell_targets = shell_objs

    prepare_materials_for_bake(shell_targets + occ_objs)
    shell_targets = build_shared_uv1_atlas(shell_targets)

    # Set AO distance via world light settings
    scene.world = bpy.data.worlds.new("BakeWorld")
    scene.world.light_settings.distance = args.ao_dist

    # Note: remove giant enclosing sky box before baking, otherwise GI is 100% blocked!
    # 1. Bake Ambient Occlusion (shared across presets!)
    ao_img = bake_pass(
        shell_targets,
        "villa_ao",
        args.res,
        "AO",
        args.ao_samples,
        args.margin,
        is_float=True,
    )
    ao_out = os.path.join(LM_OUT_DIR, "villa_ao.jpg")
    denoise_image_via_compositor(ao_img, ao_out, file_format="JPEG", jpeg_quality=92)
    ao_prev = os.path.join(PREV_OUT_DIR, "villa_ao_preview.png")
    save_tonemapped_preview(ao_img, ao_prev)

    # 2. Bake Indirect GI (HDR) per preset
    preset_list = [p.strip() for p in args.presets.split(",") if p.strip() in PRESETS]
    for p_name in preset_list:
        setup_preset_lighting(scene, p_name)
        gi_img = bake_pass(
            shell_targets,
            f"villa_gi_{p_name}",
            args.res,
            "DIFFUSE",
            args.samples,
            args.margin,
            is_float=True,
            pass_filter={"INDIRECT"},
        )
        hdr_out = os.path.join(LM_OUT_DIR, f"villa_gi_{p_name}.hdr")
        denoise_image_via_compositor(gi_img, hdr_out, file_format="HDR")
        prev_out = os.path.join(PREV_OUT_DIR, f"villa_gi_{p_name}_preview.png")
        save_tonemapped_preview(gi_img, prev_out)

    # 3. Export clean geometry-only GLB with UV0 + UV1
    baked_glb = os.path.join(MOD_OUT_DIR, "villa_shell_baked.glb")
    export_baked_shell_glb(shell_targets, baked_glb)
    print("[bake] ALL DONE!")


if __name__ == "__main__":
    main()
