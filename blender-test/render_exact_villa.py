"""
1:1 Exact Yasar Villa Blender Cycles Story Renderer

Imports the REAL Three.js villa exported by clicking "Export Exact GLB" inside
`Explore in 3D` (dev mode) on the `scroll-photoreal` branch — so EVERY stair tread,
glass lift shaft, door, wall, window mullion, balcony rail, solar panel & GLB model
matches the live 3D website down to the millimeter!

Usage:
  1. Click "Explore in 3D" -> "Export Exact GLB" (saves yasar_villa_exact.glb)
  2. Move it to blender-test/yasar_villa_exact.glb (or pass path after `--`)
  3. Run:
     ~/.local/bin/blender --background --python blender-test/render_exact_villa.py

Outputs directly to public/story/:
  - arrival.jpg
  - living.jpg
  - master.jpg
  - bathroom.jpg
  - balcony.jpg
  - rooftop.jpg
"""

import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
DEFAULT_GLB = os.path.join(SCRIPT_DIR, "yasar_villa_exact.glb")
OUT_DIR = os.path.join(REPO_ROOT, "public", "story")
os.makedirs(OUT_DIR, exist_ok=True)


def three_to_blender(pt):
    """Three.js Y-up (x, y, z) -> Blender Z-up (x, -z, y) matching glTF importer."""
    return Vector((pt[0], -pt[2], pt[1]))


# Exact cinematic cut cameras matching src/config/propertyData.js (+ poolside & stairs!)
CHAPTER_CAMERAS = [
    ("arrival.jpg",  (17.4,  6.4,   20.6), (-0.6,  2.75, -0.6),  44.0),
    ("poolside.jpg", (11.8,  2.15,  13.8), (-0.8,  2.35, -1.5),  44.0),
    ("living.jpg",   (3.4,   1.92,  -1.75), (-1.1, 1.38, -4.85), 58.0),
    ("stairs.jpg",   (1.55,  2.35,  -3.4),  (1.25, 4.75, -6.2),  52.0),
    ("master.jpg",   (-1.45, 5.58,  -2.95), (-0.25, 4.88, -5.65), 56.0),
    ("bathroom.jpg", (-5.15, 5.55,  -2.95), (-7.0, 4.95, -5.65), 60.0),
    ("balcony.jpg",  (3.6,   5.4,   0.85), (-2.2,  4.75, -3.0),  48.0),
    ("rooftop.jpg",  (5.4,   12.2,  6.2),  (-3.2,  8.2,  -3.5),  48.0),
]


def setup_world_and_ground(scene):
    # Ground lawn plane extending out so zero black horizon void appears in exterior/balcony shots
    bpy.ops.mesh.primitive_plane_add(size=400.0, location=(0.0, 0.0, -0.02))
    ground = bpy.context.active_object
    ground.name = "CyclesGroundPlane"
    gmat = bpy.data.materials.new("CyclesGroundMat")
    gmat.use_nodes = True
    bsdf = gmat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.14, 0.19, 0.10, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.96
    ground.data.materials.append(gmat)

    world = bpy.data.worlds.new("YasarGoldenHour")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.68
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_disc = True
    sky.sun_elevation = math.radians(15.6)
    sky.sun_rotation = math.radians(238.0)  # Matches Three.js golden sunPos [28, 9.2, 17] from SE!
    sky.air_density = 1.2
    sky.dust_density = 2.0
    sky.ozone_density = 1.0
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def main():
    glb_path = DEFAULT_GLB
    if "--" in sys.argv:
        args = sys.argv[sys.argv.index("--") + 1:]
        if args:
            glb_path = os.path.abspath(args[0])

    if not os.path.exists(glb_path):
        print(f"[ERR] Missing exported villa GLB: {glb_path}")
        print('      Open Explore in 3D in dev mode and click "Export Exact GLB" first.')
        sys.exit(1)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    print(f"[IMPORT] Loading exact villa from {glb_path} ...")
    bpy.ops.import_scene.gltf(filepath=glb_path)

    # Tune imported Three.js materials so real Nishita sunlight pours cleanly through glass!
    for mat in bpy.data.materials:
        if not mat or not mat.use_nodes:
            continue
        low = mat.name.lower()
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        if not bsdf:
            continue
        if any(k in low for k in ("glass", "window", "glazing", "balustrade", "showerglass")):
            nt.nodes.clear()
            out = nt.nodes.new("ShaderNodeOutputMaterial")
            tr = nt.nodes.new("ShaderNodeBsdfTransparent")
            tr.inputs["Color"].default_value = (0.94, 0.97, 0.97, 1.0)
            gl = nt.nodes.new("ShaderNodeBsdfGlossy")
            gl.inputs["Color"].default_value = (0.98, 0.99, 1.0, 1.0)
            gl.inputs["Roughness"].default_value = 0.03
            lw = nt.nodes.new("ShaderNodeLayerWeight")
            lw.inputs["Blend"].default_value = 0.14
            mx = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(lw.outputs["Facing"], mx.inputs["Fac"])
            nt.links.new(tr.outputs["BSDF"], mx.inputs[1])
            nt.links.new(gl.outputs["BSDF"], mx.inputs[2])
            nt.links.new(mx.outputs["Shader"], out.inputs["Surface"])
        elif any(k in low for k in ("mirror",)):
            bsdf.inputs["Metallic"].default_value = 1.0
            bsdf.inputs["Roughness"].default_value = 0.02
        elif any(k in low for k in ("plaster", "wall", "fabric", "linen", "cloth", "rug")):
            if not bsdf.inputs["Roughness"].is_linked:
                bsdf.inputs["Roughness"].default_value = max(0.88, bsdf.inputs["Roughness"].default_value)

    setup_world_and_ground(scene)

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

    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_use_gpu = False
    scene.cycles.use_auto_tile = True
    scene.cycles.tile_size = 512
    # Cap huge exported PNG textures to 1K on GPU so whole house fits in 4 GB GTX 1650 VRAM!
    scene.render.use_simplify = True
    scene.cycles.texture_limit_render = "1024"
    scene.cycles.samples = 48
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 8

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.15

    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90

    cam_data = bpy.data.cameras.new("StoryCam")
    cam_obj = bpy.data.objects.new("StoryCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    print(f"[STORY] Scene ready: {len(bpy.data.objects)} objects, {len(bpy.data.materials)} materials, {len(bpy.data.images)} images, device={scene.cycles.device}")

    for fname, pos_t, tgt_t, fov_deg in CHAPTER_CAMERAS:
        pos = three_to_blender(pos_t)
        tgt = three_to_blender(tgt_t)
        cam_obj.location = pos
        cam_obj.rotation_euler = (tgt - pos).to_track_quat("-Z", "Y").to_euler()
        cam_data.angle = math.radians(fov_deg)
        out_path = os.path.join(OUT_DIR, fname)
        scene.render.filepath = out_path
        print(f"[STORY] Rendering {fname} from exact 3D camera {pos_t} (device={scene.cycles.device})...")
        try:
            bpy.ops.render.render(write_still=True)
        except RuntimeError as exc:
            err = str(exc).lower()
            if ("memory" in err or "cuda" in err) and scene.cycles.device == "GPU":
                print(f"[STORY] GPU VRAM limit hit ({exc}) — switching cleanly to CPU (23 GB RAM)...")
                scene.cycles.device = "CPU"
                bpy.ops.render.render(write_still=True)
            else:
                raise
        print(f"[STORY OK] {out_path}")

    print("[STORY DONE] All exact chapter renders saved to:", OUT_DIR)


if __name__ == "__main__":
    main()
