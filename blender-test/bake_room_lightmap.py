"""
Phase 2 — Bakes pure Cycles indirect GI irradiance lightmaps from
blender-test/renders/master_bedroom_test.blend onto individual structural planes
(Floor, NorthWall, Ceiling) so Live 3D / Walk Mode in Three.js inherits real
golden-hour multi-bounce sunlight & soft contact AO with ZERO geometry changes!

Outputs to public/lightmaps/ (tiny ~40-90 KB JPEGs, zero overlap UV issues):
  - master_floor_lm.jpg
  - master_north_lm.jpg
  - master_ceil_lm.jpg

Run (ONLY after tour spot render finishes):
  ~/.local/bin/blender --background blender-test/renders/master_bedroom_test.blend \
    --python blender-test/bake_room_lightmap.py
"""

import os
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(REPO_ROOT, "public", "lightmaps")
os.makedirs(OUT_DIR, exist_ok=True)


def set_device(scene):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "CUDA"
        prefs.get_devices()
        cuda_devs = [d for d in prefs.devices if d.type == "CUDA"]
        if cuda_devs:
            for d in prefs.devices:
                d.use = d.type == "CUDA"
            scene.cycles.device = "GPU"
        else:
            scene.cycles.device = "CPU"
    except Exception:
        scene.cycles.device = "CPU"
    scene.cycles.denoising_use_gpu = False
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.samples = 48
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.04


def make_bake_plane(name, width, height, loc, rot, res=1024):
    """Creates a clean single-face planar UV bake target offset 3 mm inside the room."""
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, height, 1.0)
    bpy.ops.object.transform_apply(scale=True)

    # Pure diffuse white material so bake records pure incident GI irradiance (no albedo tint!)
    mat = bpy.data.materials.new(f"{name}_BakeMat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 1.0

    img = bpy.data.images.new(f"{name}_img", width=res, height=res, alpha=False, float_buffer=False)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.nodes.active = tex
    obj.data.materials.append(mat)
    return obj, img


def bake_target(scene, obj, img, out_name):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # Bake DIRECT + INDIRECT diffuse irradiance (no color pass so Three.js PBR textures multiply cleanly!)
    scene.render.bake.margin = 4
    scene.render.bake.use_clear = True
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = False

    print(f"[BAKE] Baking {out_name} (device={scene.cycles.device})...")
    try:
        bpy.ops.object.bake(type="DIFFUSE")
    except RuntimeError as exc:
        if "GPU memory" in str(exc) and scene.cycles.device == "GPU":
            print("[BAKE] GPU VRAM tight — switching to CPU bake...")
            scene.cycles.device = "CPU"
            bpy.ops.object.bake(type="DIFFUSE")
        else:
            raise

    out_path = os.path.join(OUT_DIR, out_name)
    img.filepath_raw = out_path
    img.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    img.save_render(out_path, scene=scene)
    print(f"[BAKE OK] {out_path}")

    # Hide baked helper plane before next target so planes never shadow each other
    obj.hide_render = True
    obj.hide_viewport = True


def main():
    scene = bpy.context.scene
    set_device(scene)

    # Exact interior bounds matching master_bedroom_cycles.py & Three.js buildInterior.js
    # Floor: x=[-3.68, +3.68], y=[0.0, 5.0], z=0.004 (offset above Floor slab)
    # North: x=[-3.68, +3.68], z=[0.0, 3.04], y=4.994 (facing -Y into room)
    # Ceil:  x=[-3.68, +3.68], y=[0.0, 5.0], z=3.034 (facing -Z down into room)
    import math

    targets = [
        ("BakeFloor", 7.36, 5.00, (0.0, 2.50, 0.004), (0.0, 0.0, 0.0), "master_floor_lm.jpg", 1024),
        ("BakeNorth", 7.36, 3.04, (0.0, 4.992, 1.52), (math.pi * 0.5, 0.0, math.pi), "master_north_lm.jpg", 1024),
        ("BakeCeil",  7.36, 5.00, (0.0, 2.50, 3.032), (math.pi, 0.0, 0.0), "master_ceil_lm.jpg", 768),
    ]

    created = []
    for name, w, h, loc, rot, fname, res in targets:
        obj, img = make_bake_plane(name, w, h, loc, rot, res=res)
        obj.hide_render = True
        created.append((obj, img, fname))

    for obj, img, fname in created:
        obj.hide_render = False
        obj.hide_viewport = False
        bake_target(scene, obj, img, fname)

    print("[BAKE DONE] All 3 lightmaps saved in:", OUT_DIR)


if __name__ == "__main__":
    main()
