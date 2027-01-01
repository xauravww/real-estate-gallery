"""
Renders 5 extra Matterport-style 360° equirectangular walking spots directly from
the already-built blender-test/renders/master_bedroom_test.blend (ZERO scene rebuild!).

Outputs directly to public/panos/ (2048x1024 @ 64 spp — fast, crisp, power-of-2 WebGL-safe!):
  - master_bedside_360.jpg
  - master_wardrobe_360.jpg
  - master_doorway_360.jpg
  - master_reading_360.jpg
  - master_balcony_360.jpg

Run (after master_bedroom_test.blend finishes updating):
  ~/.local/bin/blender --background blender-test/renders/master_bedroom_test.blend \
    --python blender-test/render_tour_spots.py
"""

import math
import os
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(REPO_ROOT, "public", "panos")
os.makedirs(OUT_DIR, exist_ok=True)

# Exact Blender coordinates (X=East, Y=North/headboard, Z=Up)
SPOTS = [
    ("master_bedroom_360.jpg",  (-0.25, 1.72, 1.58)),
    ("master_bedside_360.jpg",  (-1.35, 2.75, 1.56)),
    ("master_wardrobe_360.jpg", (-2.05, 3.28, 1.56)),
    ("master_doorway_360.jpg",  (-2.25, 1.42, 1.56)),
    ("master_reading_360.jpg",  (1.55,  1.88, 1.56)),
    ("master_balcony_360.jpg",  (0.00, -1.20, 1.56)),
]


def apply_quick_material_patches():
    """Applies generated EastArtwork linen canvas & muted stoneware vase before rendering spots."""
    art_path = os.path.join(SCRIPT_DIR, "renders", "artwork_canvas.png")
    canvas = bpy.data.objects.get("EastArtwork_canvas")
    if canvas and os.path.exists(art_path):
        art_mat = bpy.data.materials.new("EastArtwork_GalleryMat")
        art_mat.use_nodes = True
        nt = art_mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = 0.92
        bsdf.inputs["Specular IOR Level"].default_value = 0.12
        img = bpy.data.images.load(art_path, check_existing=True)
        img.colorspace_settings.name = "sRGB"
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        canvas.data.materials.clear()
        canvas.data.materials.append(art_mat)
        print("[PATCH] Attached artwork_canvas.png to EastArtwork_canvas")

    # Mute bright blue/orange vase image texture -> warm matte cream stoneware across all vase meshes
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        names = [obj.name]
        cur = obj.parent
        while cur is not None:
            names.append(cur.name)
            cur = cur.parent
        if "vase" in " ".join(names).lower():
            stone = bpy.data.materials.get("MutedStonewareVase")
            if stone is None:
                stone = bpy.data.materials.new("MutedStonewareVase")
                stone.use_nodes = True
                bsdf = stone.node_tree.nodes.get("Principled BSDF")
                bsdf.inputs["Base Color"].default_value = (0.76, 0.72, 0.66, 1.0)
                bsdf.inputs["Roughness"].default_value = 0.74
                bsdf.inputs["Metallic"].default_value = 0.0
            obj.data.materials.clear()
            obj.data.materials.append(stone)
            print(f"[PATCH] Muted vase material on {obj.name}")


def render_spots():
    apply_quick_material_patches()
    bpy.ops.wm.save_mainfile()
    scene = bpy.context.scene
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
            print(f"[TOUR] Using GPU CUDA: {cuda_devs[0].name}")
        else:
            scene.cycles.device = "CPU"
    except Exception as exc:
        print(f"[TOUR] CUDA fallback to CPU: {exc}")
        scene.cycles.device = "CPU"

    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_use_gpu = False  # keeps ~800 MB GPU VRAM free when browser is open!
    scene.cycles.use_auto_tile = True
    scene.cycles.tile_size = 512
    scene.cycles.samples = 64
    scene.render.resolution_x = 2048
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90

    # Create or reuse dedicated equirectangular tour camera
    cam_data = bpy.data.cameras.get("TourPanoCam") or bpy.data.cameras.new("TourPanoCam")
    cam_data.type = "PANO"
    cam_data.panorama_type = "EQUIRECTANGULAR"
    cam_obj = bpy.data.objects.get("TourPanoCam")
    if cam_obj is None:
        cam_obj = bpy.data.objects.new("TourPanoCam", cam_data)
        bpy.context.collection.objects.link(cam_obj)
    cam_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    scene.camera = cam_obj

    for fname, pos in SPOTS:
        out_path = os.path.join(OUT_DIR, fname)
        cam_obj.location = pos
        scene.render.filepath = out_path
        print(f"[TOUR] Rendering {fname} at {pos} (2048x1024 @ 64 spp, device={scene.cycles.device})...")
        try:
            bpy.ops.render.render(write_still=True)
        except RuntimeError as exc:
            if "GPU memory" in str(exc) and scene.cycles.device == "GPU":
                print("[TOUR] GPU VRAM tight with browser open — switching cleanly to CPU (23 GB RAM)...")
                scene.cycles.device = "CPU"
                bpy.ops.render.render(write_still=True)
            else:
                raise
        print(f"[TOUR OK] {out_path}")

    print("[TOUR DONE] All 5 walking spots exported to:", OUT_DIR)


if __name__ == "__main__":
    render_spots()
