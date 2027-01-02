"""
Exact 1:1 All-Rooms Blender 4.2 Cycles Panorama & Hero Renderer — Yasar Villa

Imports blender-test/yasar_villa_complete.glb (all core + lazy room props including
real freestanding bathtub, bottom toilet seat, fixed powder room washbasin & faucet,
living/kitchen, master suite, balcony, rooftop pergola, pool, Jeep, real neighbor villas).

Supports:
  --mode preview : fast 1600x800 @ 24 spp JPEGs to /tmp/pano_previews/ for visual QA
  --mode final   : crisp 4096x2048 @ 52 spp PNGs -> high-quality WebP q=90 in public/panos/
  --spots a,b,c  : comma-separated subset (default: all)
"""

import argparse
import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
sys.path.insert(0, SCRIPT_DIR)

# Reuse exact verified neighbor-villa, treeline, pool-water, glass & HDRI helpers
from render_exterior_photoreal import (
    add_surround_ground,
    place_real_neighbor_villas,
    remove_fake_neighbor_boxes,
    scatter_estate_treeline,
    setup_world,
    three_to_blender,
    tune_materials,
)

DEFAULT_GLB = os.path.join(SCRIPT_DIR, "yasar_villa_complete.glb")
OUT_DIR = os.path.join(REPO_ROOT, "public", "panos")
PREV_DIR = "/tmp/pano_previews"

# Exact standing spots in Three.js Y-up coords (x, y, z)
# Floor Y refs: Ground=0.28, Powder=0.30, Upper=3.98, Balcony=3.98, Rooftop=7.60
PANO_SPOTS = [
    ("living",       (-0.20, 1.88, -2.95), (-2.10, 1.65, -5.20), 1.35, False),
    ("powder",       (-3.20, 1.72, -8.35), (-2.60, 1.35, -8.90), 0.55, True),
    ("bedroom",      (-0.95, 5.56, -3.55), (-0.15, 5.15, -6.00), 1.15, False),
    ("bathroom",     (-6.35, 5.56, -3.65), (-6.70, 5.00, -1.80), 1.15, False),
    ("balcony",      (-0.40, 5.58, -0.35), (2.00,  5.00,  5.00), 0.25, False),
    ("rooftop",      (-1.60, 9.22, -2.55), (1.50,  8.80,  3.00), 0.05, False),
]

# Exact unobstructed 16:9 hero perspective of the live 3D Master Suite (zero stair-rail foreground block!)
HERO_BEDROOM = ("master_bedroom_hero", (-2.15, 5.45, -2.55), (0.35, 4.95, -5.85), 54.0, 1.25)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--glb", default=DEFAULT_GLB)
    ap.add_argument("--mode", choices=["preview", "final"], default="preview")
    ap.add_argument("--spots", default="living,powder,bedroom,bathroom,balcony,rooftop,bedroom_hero")
    ap.add_argument("--samples", type=int, default=0)
    ap.add_argument("--hdri-rot", type=float, default=355.0)
    ap.add_argument("--tex-limit", default="1024")
    ap.add_argument("--cpu", action="store_true")
    return ap.parse_args(argv)


def add_powder_practical_lights():
    """Adds real installed practicals ONLY inside the windowless bottom powder room:
    1) ceiling recessed downlight at (-3.2, 3.00, -8.55)
    2) gentle mirror halo warm bounce at (-2.30, 1.90, -8.86)"""
    col = bpy.data.collections.new("PowderPracticals")
    bpy.context.scene.collection.children.link(col)

    dl = bpy.data.lights.new("PowderCeilingDownlight", type="AREA")
    dl.shape = "DISK"
    dl.size = 0.28
    dl.energy = 32.0
    dl.color = (1.0, 0.89, 0.74)
    dl_obj = bpy.data.objects.new("PowderCeilingDownlight", dl)
    dl_obj.location = three_to_blender((-3.2, 2.98, -8.55))
    dl_obj.rotation_euler = (0.0, 0.0, 0.0)  # points straight down -Z in Blender
    col.objects.link(dl_obj)

    hl = bpy.data.lights.new("PowderMirrorWarmGlow", type="AREA")
    hl.shape = "RECTANGLE"
    hl.size = 0.65
    hl.size_y = 0.85
    hl.energy = 16.0
    hl.color = (1.0, 0.84, 0.64)
    hl_obj = bpy.data.objects.new("PowderMirrorWarmGlow", hl)
    hl_obj.location = three_to_blender((-2.34, 1.90, -8.86))
    # Aim West (-X) across the basin & mirror user area
    aim = three_to_blender((-3.2, 1.65, -8.86)) - hl_obj.location
    hl_obj.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
    col.objects.link(hl_obj)
    return col


def add_subtle_interior_practicals():
    """Restrained practical lighting right inside real installed ceiling fixtures
    for bathroom, living/kitchen, and master suite so shaded corners read cleanly."""
    bath_col = bpy.data.collections.new("BathPracticals")
    bpy.context.scene.collection.children.link(bath_col)
    bl = bpy.data.lights.new("BathCeilingLight", type="AREA")
    bl.shape = "DISK"
    bl.size = 0.65
    bl.energy = 52.0
    bl.color = (1.0, 0.92, 0.82)
    bl_obj = bpy.data.objects.new("BathCeilingLight", bl)
    bl_obj.location = three_to_blender((-6.6, 6.65, -3.5))
    bl_obj.rotation_euler = (0.0, 0.0, 0.0)
    bath_col.objects.link(bl_obj)

    living_col = bpy.data.collections.new("LivingPracticals")
    bpy.context.scene.collection.children.link(living_col)
    for nm, pos_t, sz, e in [
        ("LivingLinearLight", (-0.6, 3.12, -4.4), 1.4, 48.0),
        ("KitchenCeilingLight", (-4.1, 3.12, -5.6), 1.1, 56.0),
    ]:
        l = bpy.data.lights.new(nm, type="AREA")
        l.shape = "RECTANGLE"
        l.size = sz
        l.size_y = 0.42
        l.energy = e
        l.color = (1.0, 0.92, 0.80)
        lo = bpy.data.objects.new(nm, l)
        lo.location = three_to_blender(pos_t)
        lo.rotation_euler = (0.0, 0.0, 0.0)
        living_col.objects.link(lo)

    bed_col = bpy.data.collections.new("BedPracticals")
    bpy.context.scene.collection.children.link(bed_col)
    bl2 = bpy.data.lights.new("MasterLinearLight", type="AREA")
    bl2.shape = "RECTANGLE"
    bl2.size = 1.6
    bl2.size_y = 0.35
    bl2.energy = 42.0
    bl2.color = (1.0, 0.90, 0.76)
    bl2_obj = bpy.data.objects.new("MasterLinearLight", bl2)
    bl2_obj.location = three_to_blender((-0.3, 6.52, -4.6))
    bl2_obj.rotation_euler = (0.0, 0.0, 0.0)
    bed_col.objects.link(bl2_obj)

    return bath_col, living_col, bed_col


def configure_cycles(scene, args):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU" if args.cpu else "GPU"
    if not args.cpu:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            prefs.compute_device_type = "CUDA"
            prefs.get_devices()
            cuda_devs = [d for d in prefs.devices if d.type == "CUDA"]
            if cuda_devs:
                for d in prefs.devices:
                    d.use = d.type == "CUDA"
            else:
                scene.cycles.device = "CPU"
        except Exception:
            scene.cycles.device = "CPU"

    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025 if args.mode == "final" else 0.04
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_use_gpu = False
    scene.cycles.use_auto_tile = True
    scene.cycles.tile_size = 512
    scene.render.use_simplify = True
    scene.cycles.texture_limit_render = args.tex_limit
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 12
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass


def render_safe(scene):
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError as exc:
        if scene.cycles.device == "GPU":
            print(f"[ALL] GPU limit ({exc}) — switching cleanly to CPU...")
            scene.cycles.device = "CPU"
            bpy.ops.render.render(write_still=True)
        else:
            raise


def main():
    args = parse_args()
    if not os.path.exists(args.glb):
        print(f"[ERR] Missing {args.glb}")
        sys.exit(1)

    wanted = {s.strip() for s in args.spots.split(",") if s.strip()}
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(PREV_DIR, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    print(f"[ALL] Importing {args.glb}...")
    bpy.ops.import_scene.gltf(filepath=args.glb)
    # yasar_villa_complete.glb already contains real neighborVillaA/B GLBs from the live site!
    scatter_estate_treeline()
    tune_materials()
    add_surround_ground()
    setup_world(scene, args.hdri_rot)

    powder_col = add_powder_practical_lights()
    bath_col, living_col, bed_col = add_subtle_interior_practicals()
    powder_col.hide_render = True
    bath_col.hide_render = True
    living_col.hide_render = True
    bed_col.hide_render = True

    configure_cycles(scene, args)

    cam_data = bpy.data.cameras.new("RoomPanoCam")
    cam_obj = bpy.data.objects.new("RoomPanoCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    if args.mode == "preview":
        pw, ph = 1280, 640
        spp = args.samples or 20
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 86
        target_dir = PREV_DIR
        ext = "jpg"
    else:
        pw, ph = 4096, 2048
        spp = args.samples or 40
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGB"
        scene.render.image_settings.compression = 15
        target_dir = "/tmp/panos_final_png"
        os.makedirs(target_dir, exist_ok=True)
        ext = "png"

    for name, pos_t, look_t, exposure, is_powder in PANO_SPOTS:
        if name not in wanted:
            continue
        powder_col.hide_render = not is_powder
        bath_col.hide_render = name != "bathroom"
        living_col.hide_render = name != "living"
        bed_col.hide_render = name != "bedroom"
        scene.view_settings.exposure = exposure
        scene.cycles.samples = spp
        scene.render.resolution_x = pw
        scene.render.resolution_y = ph

        pos = three_to_blender(pos_t)
        look = three_to_blender(look_t) - pos
        yaw = math.atan2(-look.x, look.y)
        cam_data.type = "PANO"
        cam_data.panorama_type = "EQUIRECTANGULAR"
        cam_data.clip_start = 0.08
        cam_data.clip_end = 500.0
        cam_obj.location = pos
        cam_obj.rotation_euler = (math.pi * 0.5, 0.0, yaw)

        fname = f"{name}_360.{ext}"
        out_path = os.path.join(target_dir, fname)
        scene.render.filepath = out_path
        print(f"[ALL] Rendering {name} ({pw}x{ph} @ {spp} spp, exp={exposure}) -> {out_path}")
        render_safe(scene)
        print(f"[ALL OK] {out_path}")

    if "bedroom_hero" in wanted:
        powder_col.hide_render = True
        bath_col.hide_render = True
        living_col.hide_render = True
        bed_col.hide_render = False
        hname, pos_t, tgt_t, fov_deg, exposure = HERO_BEDROOM
        hw, hh = (1280, 720) if args.mode == "preview" else (1600, 900)
        scene.view_settings.exposure = exposure
        scene.cycles.samples = spp
        scene.render.resolution_x = hw
        scene.render.resolution_y = hh
        cam_data.type = "PERSP"
        cam_data.sensor_fit = "VERTICAL"
        cam_data.angle = math.radians(fov_deg)
        cam_data.clip_start = 0.08
        cam_data.clip_end = 500.0
        pos = three_to_blender(pos_t)
        tgt = three_to_blender(tgt_t)
        cam_obj.location = pos
        cam_obj.rotation_euler = (tgt - pos).to_track_quat("-Z", "Y").to_euler()
        out_path = os.path.join(target_dir, f"{hname}.{ext}")
        scene.render.filepath = out_path
        print(f"[ALL] Rendering {hname} ({hw}x{hh} @ {spp} spp, exp={exposure}) -> {out_path}")
        render_safe(scene)
        print(f"[ALL OK] {out_path}")

    print("[ALL DONE]")


if __name__ == "__main__":
    main()
