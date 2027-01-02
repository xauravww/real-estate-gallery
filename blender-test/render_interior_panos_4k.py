"""
Renders crisp 4K (4096x2048) equirectangular master suite panoramas from
blender-test/renders/master_bedroom_test.blend to lossless PNGs in /tmp/
ready to encode as high-quality WebP (q=90, method=6) in public/panos/.
"""

import math
import os
import bpy

SPOTS = [
    ("/tmp/master_bedroom_360_4k.png", (-0.25, 1.72, 1.58)),
    ("/tmp/master_bedside_360_4k.png", (-1.35, 2.75, 1.56)),
]


def main():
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
            print(f"[INT-4K] Using GPU CUDA: {cuda_devs[0].name}")
        else:
            scene.cycles.device = "CPU"
    except Exception as exc:
        print(f"[INT-4K] CUDA fallback to CPU: {exc}")
        scene.cycles.device = "CPU"

    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_use_gpu = False
    scene.cycles.use_auto_tile = True
    scene.cycles.tile_size = 512
    scene.cycles.samples = 64
    scene.render.resolution_x = 4096
    scene.render.resolution_y = 2048
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.compression = 15

    cam_data = bpy.data.cameras.get("TourPanoCam") or bpy.data.cameras.new("TourPanoCam")
    cam_data.type = "PANO"
    cam_data.panorama_type = "EQUIRECTANGULAR"
    cam_obj = bpy.data.objects.get("TourPanoCam")
    if cam_obj is None:
        cam_obj = bpy.data.objects.new("TourPanoCam", cam_data)
        bpy.context.collection.objects.link(cam_obj)
    cam_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    scene.camera = cam_obj

    for out_path, pos in SPOTS:
        cam_obj.location = pos
        scene.render.filepath = out_path
        print(f"[INT-4K] Rendering {out_path} at {pos} (4096x2048 @ 64 spp, device={scene.cycles.device})...")
        try:
            bpy.ops.render.render(write_still=True)
        except RuntimeError as exc:
            if scene.cycles.device == "GPU":
                print(f"[INT-4K] GPU limit ({exc}) — falling back to CPU...")
                scene.cycles.device = "CPU"
                bpy.ops.render.render(write_still=True)
            else:
                raise
        print(f"[INT-4K OK] {out_path}")

    print("[INT-4K DONE]")


if __name__ == "__main__":
    main()
