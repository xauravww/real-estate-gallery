"""
Photoreal Blender 4.2 Cycles Exterior Renderer — Yasar Villa (1:1 Exact Live Scene)

Imports blender-test/yasar_villa_full.glb (exported directly from the live Three.js
app including lawn, pool, driveway, boundary wall, gate, bollards, trees, palms, Jeep,
neighbors, villa shell, rooftop pergola & furniture).

Uses real 4K Poly Haven HDRI sky (kloofendal_48d_partly_cloudy_puresky_4k.exr or
fallback public/hdri/day.hdr) + physically tuned glass, water ripples, foliage
subsurface/cutout, and AgX Medium High Contrast color management.

Outputs:
  - public/poster_cycles.jpg            (16:9 photoreal exterior hero)
  - public/panos/exterior_hero_360.jpg  (2:1 seamless equirectangular 360 courtyard view)

Usage:
  ~/.local/bin/blender --background --python blender-test/render_exterior_photoreal.py -- \
    --mode both --samples 64 --hero-res 1920x1080 --pano-res 2048x1024
"""

import argparse
import json
import math
import os
import random
import sys
import bmesh
import bpy
from mathutils import Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
DEFAULT_GLB = os.path.join(SCRIPT_DIR, "yasar_villa_full.glb")
DEFAULT_META = os.path.join(SCRIPT_DIR, "exterior_meta.json")
HDRI_CANDIDATES = [
    os.path.expanduser("~/Downloads/kloofendal_48d_partly_cloudy_puresky_4k.exr"),
    os.path.join(REPO_ROOT, "public", "hdri", "day.hdr"),
]
HERO_OUT = os.path.join(REPO_ROOT, "public", "poster_cycles.jpg")
PANO_OUT = os.path.join(REPO_ROOT, "public", "panos", "exterior_hero_360.jpg")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--glb", default=DEFAULT_GLB)
    ap.add_argument("--meta", default=DEFAULT_META)
    ap.add_argument("--mode", choices=["hero", "pano", "both"], default="both")
    ap.add_argument("--samples", type=int, default=64)
    ap.add_argument("--pano-samples", type=int, default=48)
    ap.add_argument("--hero-res", default="1920x1080")
    ap.add_argument("--pano-res", default="2048x1024")
    ap.add_argument("--pano-out", default=PANO_OUT)
    ap.add_argument("--tex-limit", default="1024")
    ap.add_argument("--adaptive-threshold", type=float, default=0.025)
    ap.add_argument("--exposure", type=float, default=-0.55)
    ap.add_argument("--hdri-rot", type=float, default=145.0)
    ap.add_argument("--cpu", action="store_true")
    return ap.parse_args(argv)


def three_to_blender(pt):
    """Three.js Y-up (x, y, z) -> Blender Z-up (x, -z, y) matching glTF importer."""
    return Vector((pt[0], -pt[2], pt[1]))


def setup_world(scene, hdri_rot_deg):
    hdri_path = next((p for p in HDRI_CANDIDATES if os.path.exists(p)), None)
    world = bpy.data.worlds.new("YasarExteriorHDRI")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")

    if hdri_path:
        print(f"[HDRI] Using real sky HDRI: {hdri_path}")
        coord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(hdri_rot_deg))
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        img = bpy.data.images.load(hdri_path, check_existing=True)
        env.image = img
        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Saturation"].default_value = 1.16
        hsv.inputs["Value"].default_value = 1.0
        bg.inputs["Strength"].default_value = 1.02
        nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
        nt.links.new(env.outputs["Color"], hsv.inputs["Color"])
        nt.links.new(hsv.outputs["Color"], bg.inputs["Color"])
    else:
        print("[HDRI] No HDRI file found — falling back to Nishita physical sky")
        sky = nt.nodes.new("ShaderNodeTexSky")
        sky.sky_type = "NISHITA"
        sky.sun_disc = True
        sky.sun_elevation = math.radians(38.0)
        sky.sun_rotation = math.radians(228.0)
        sky.air_density = 1.15
        sky.dust_density = 1.4
        bg.inputs["Strength"].default_value = 0.85
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])

    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Physical sunlight key aligned to SE 3/4 architectural raking angle (Three.js [22, 18, 16])
    # Gives crisp overhang shadows, warm sunlit facade, sparkling pool & bright interior bounce!
    sun_data = bpy.data.lights.new("DaySunKey", type="SUN")
    sun_data.energy = 4.0
    sun_data.color = (1.0, 0.96, 0.89)
    sun_data.angle = math.radians(1.4)
    sun_obj = bpy.data.objects.new("DaySunKey", sun_data)
    bpy.context.collection.objects.link(sun_obj)
    sun_dir = three_to_blender((22.0, 18.0, 16.0)).normalized()
    sun_obj.rotation_euler = (-sun_dir).to_track_quat("-Z", "Y").to_euler()


def build_pool_water_material():
    mat = bpy.data.materials.new("CyclesPoolWater")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.48, 0.86, 0.90, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.025
    bsdf.inputs["IOR"].default_value = 1.333
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = 0.90
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.6

    # Dual-scale subtle wind ripples so pool catches sparkling sky & villa reflections
    coord = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 4.2
    n1.inputs["Detail"].default_value = 4.0
    n1.inputs["Roughness"].default_value = 0.45

    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 13.5
    n2.inputs["Detail"].default_value = 3.0

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    mix.inputs["Factor"].default_value = 0.35

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.075
    bump.inputs["Distance"].default_value = 0.02

    nt.links.new(coord.outputs["Object"], n1.inputs["Vector"])
    nt.links.new(coord.outputs["Object"], n2.inputs["Vector"])
    nt.links.new(n1.outputs["Fac"], mix.inputs["A"])
    nt.links.new(n2.outputs["Fac"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_arch_glass_material(name="CyclesArchGlass"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr.inputs["Color"].default_value = (0.91, 0.96, 0.96, 1.0)
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Color"].default_value = (0.98, 0.99, 1.0, 1.0)
    gl.inputs["Roughness"].default_value = 0.02
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.16
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lw.outputs["Facing"], mx.inputs["Fac"])
    nt.links.new(tr.outputs["BSDF"], mx.inputs[1])
    nt.links.new(gl.outputs["BSDF"], mx.inputs[2])
    nt.links.new(mx.outputs["Shader"], out.inputs["Surface"])
    return mat


def tune_materials():
    arch_glass = build_arch_glass_material()
    water_mat = build_pool_water_material()

    # Assign true physical water strictly to PoolWaterMesh
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        if "poolwatermesh" in obj.name.lower() or obj.name.lower() == "poolwater":
            obj.data.materials.clear()
            obj.data.materials.append(water_mat)
            print(f"[MAT] Applied CyclesPoolWater to {obj.name}")

    for mat in bpy.data.materials:
        if not mat or not mat.use_nodes or mat in (arch_glass, water_mat):
            continue
        low = mat.name.lower()
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        if not bsdf:
            continue

        # Glass / windows / balustrades (catch both named glass AND unnamed low-roughness translucent glTF glass!)
        is_named_glass = any(k in low for k in ("glass", "window", "glazing", "balustrade", "showerglass"))
        has_alpha_tex = bsdf.inputs["Alpha"].is_linked
        alpha_val = bsdf.inputs["Alpha"].default_value
        rough_val = bsdf.inputs["Roughness"].default_value if not bsdf.inputs["Roughness"].is_linked else 1.0
        trans_val = (
            bsdf.inputs["Transmission Weight"].default_value
            if "Transmission Weight" in bsdf.inputs and not bsdf.inputs["Transmission Weight"].is_linked
            else 0.0
        )
        is_sheer = ("sheer" in low or "curtain" in low) or (alpha_val < 0.92 and not has_alpha_tex and rough_val > 0.65)
        is_phys_glass = (not has_alpha_tex) and (not is_sheer) and (
            (alpha_val < 0.88 and rough_val <= 0.35) or (trans_val > 0.25 and rough_val <= 0.35)
        )

        if (is_named_glass or is_phys_glass) and not any(k in low for k in ("frame", "dark_plastic", "wood", "metal", "badge")):
            nt.nodes.clear()
            out = nt.nodes.new("ShaderNodeOutputMaterial")
            tr = nt.nodes.new("ShaderNodeBsdfTransparent")
            tr.inputs["Color"].default_value = (0.95, 0.985, 0.985, 1.0)
            gl = nt.nodes.new("ShaderNodeBsdfGlossy")
            gl.inputs["Color"].default_value = (0.98, 0.99, 1.0, 1.0)
            gl.inputs["Roughness"].default_value = 0.02
            lw = nt.nodes.new("ShaderNodeLayerWeight")
            lw.inputs["Blend"].default_value = 0.16 if "balustrade" in low else 0.12
            mx = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(lw.outputs["Facing"], mx.inputs["Fac"])
            nt.links.new(tr.outputs["BSDF"], mx.inputs[1])
            nt.links.new(gl.outputs["BSDF"], mx.inputs[2])
            nt.links.new(mx.outputs["Shader"], out.inputs["Surface"])
            continue

        # Ensure transparent curtain/sheer stays translucent instead of opaque card
        if is_sheer and alpha_val < 0.95 and not has_alpha_tex:
            bsdf.inputs["Roughness"].default_value = 0.94
            continue

        # Mirrors
        if "mirror" in low:
            bsdf.inputs["Metallic"].default_value = 1.0
            bsdf.inputs["Roughness"].default_value = 0.02
            continue

        # Foliage/leaves: enable subtle sunlight translucency (SSS) + ensure clean alpha clip
        if any(k in low for k in ("leaf", "leaves", "foliage", "palm", "hedge", "shrub", "monstera", "dypsis", "tree", "grass")):
            if "Subsurface Weight" in bsdf.inputs and not bsdf.inputs["Subsurface Weight"].is_linked:
                bsdf.inputs["Subsurface Weight"].default_value = 0.16
            if not bsdf.inputs["Roughness"].is_linked:
                bsdf.inputs["Roughness"].default_value = max(0.56, bsdf.inputs["Roughness"].default_value)
            continue

        # Matte plaster / stone / concrete / fabric / rugs
        if any(k in low for k in ("plaster", "stucco", "fabric", "linen", "cloth", "rug", "towel", "sofa")):
            if not bsdf.inputs["Roughness"].is_linked:
                bsdf.inputs["Roughness"].default_value = max(0.88, bsdf.inputs["Roughness"].default_value)

        # Satin wood / walnut / deck
        if any(k in low for k in ("wood", "walnut", "oak", "deck", "plank", "teak")):
            if not bsdf.inputs["Roughness"].is_linked:
                bsdf.inputs["Roughness"].default_value = min(0.68, max(0.42, bsdf.inputs["Roughness"].default_value))


def remove_fake_neighbor_boxes():
    """Removes the 7 blocky placeholder neighbor villas outside the plot wall
    from batched static meshes (using connected face islands so zero plot geometry
    is ever touched)."""
    removed_faces = 0
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or not obj.name.startswith("Batched_Static"):
            continue
        mw = obj.matrix_world
        # Quick precheck: does this mesh even have vertices in neighbor zones?
        has_far = any(
            (mw @ v.co).z > 0.45 and (abs((mw @ v.co).x) > 15.5 or (mw @ v.co).y > 14.5 or (mw @ v.co).y < -20.0)
            for v in obj.data.vertices
        )
        if not has_far:
            continue

        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        visited = set()
        to_delete = []
        for f in bm.faces:
            if f.index in visited:
                continue
            # BFS connected face island
            stack = [f]
            island = []
            visited.add(f.index)
            while stack:
                cur = stack.pop()
                island.append(cur)
                for e in cur.edges:
                    for nf in e.link_faces:
                        if nf.index not in visited:
                            visited.add(nf.index)
                            stack.append(nf)
            # Compute island world bounding center & max height
            pts = [mw @ v.co for fa in island for v in fa.verts]
            cx = sum(p.x for p in pts) / len(pts)
            cy = sum(p.y for p in pts) / len(pts)
            max_z = max(p.z for p in pts)
            if max_z > 0.45 and (abs(cx) > 15.5 or cy > 14.5 or cy < -20.0):
                to_delete.extend(island)

        if to_delete:
            removed_faces += len(to_delete)
            bmesh.ops.delete(bm, geom=to_delete, context="FACES")
            bm.to_mesh(obj.data)
            obj.data.update()
            print(f"[BG] Removed {len(to_delete)} fake neighbor faces from {obj.name}")
        bm.free()
    print(f"[BG] Total fake neighbor faces removed: {removed_faces}")


def _import_reusable_model(glb_path, target_height, strip_outer_lot=False):
    """Imports a GLB once, optionally strips wide low outer fence/lot slabs,
    and returns list of (mesh_data, normalized_matrix) using exact 4x4 matrix
    math so nested hierarchies NEVER explode or float when instanced."""
    if not os.path.exists(glb_path):
        return []
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    new_objs = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    meshes = [o for o in new_objs if o.type == "MESH"]
    if not meshes:
        return []

    kept = []
    for m in meshes:
        if strip_outer_lot:
            pts = [m.matrix_world @ Vector(c) for c in m.bound_box]
            dx = max(p.x for p in pts) - min(p.x for p in pts)
            dy = max(p.y for p in pts) - min(p.y for p in pts)
            max_z = max(p.z for p in pts)
            # Drop wide low outer fence / ground / perimeter slab meshes cleanly
            if max_z < 2.6 and (dx > 18.0 or dy > 18.0):
                continue
            if any(k in m.name.lower() for k in ("rectangle007", "line05", "line06", "plane")):
                continue
        kept.append(m)
    meshes = kept if kept else meshes

    min_x = min_y = min_z = 1e9
    max_x = max_y = max_z = -1e9
    for m in meshes:
        for c in m.bound_box:
            wc = m.matrix_world @ Vector(c)
            min_x = min(min_x, wc.x); max_x = max(max_x, wc.x)
            min_y = min(min_y, wc.y); max_y = max(max_y, wc.y)
            min_z = min(min_z, wc.z); max_z = max(max_z, wc.z)
    h = max(0.01, max_z - min_z)
    sc = target_height / h
    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5

    # Exact lossless transform: translate base-center to origin, then uniform scale
    norm_mat = Matrix.Scale(sc, 4) @ Matrix.Translation(Vector((-cx, -cy, -min_z)))
    templates = [(m.data, norm_mat @ m.matrix_world.copy()) for m in meshes]
    for o in new_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    return templates


def place_real_neighbor_villas():
    """Places our verified clean CC-BY Sketchfab luxury villas across the exact
    outer neighbor footprints (a = modern stone/wood, b = white modern gabled),
    avoiding blank rear walls & keeping 100% cohesive luxury neighborhood scale."""
    tpls = {
        "a": _import_reusable_model(os.path.join(SCRIPT_DIR, "neighbor_villa_a_raw.glb"), 7.4, strip_outer_lot=False),
        "b": _import_reusable_model(os.path.join(SCRIPT_DIR, "neighbor_villa_b_raw.glb"), 7.8, strip_outer_lot=False),
    }
    if not any(tpls.values()):
        print("[BG] No real neighbor villa GLBs found — skipping")
        return

    # Three.js (x, z, yaw_deg, variant, scale_mult)
    # Orient fronts toward the street/plot so ZERO blank backs face the camera!
    sites = [
        (-26.0, -21.0, 194.0, "b", 1.00),  # Back-left white modern house facing street/villa
        ( 26.5, -20.0, 162.0, "a", 1.02),  # Back-right stone/wood villa facing camera/street
        (  1.5, -31.0, 182.0, "b", 1.05),  # Far rear white architectural house
        (-29.0,   1.5,  90.0, "a", 0.98),  # Left neighbor facing east (front side visible)
        ( 28.5,   2.0, -90.0, "b", 0.98),  # Right neighbor facing west toward Yasar Villa
        (-23.0,  33.0,   5.0, "b", 1.02),  # Across street left
        ( 22.0,  34.0,  -8.0, "a", 1.02),  # Across street right
    ]

    col = bpy.data.collections.new("RealNeighborVillas")
    bpy.context.scene.collection.children.link(col)
    placed = 0
    for idx, (nx, nz, yaw_deg, var, sc_m) in enumerate(sites):
        tpl = tpls.get(var)
        if not tpl:
            continue
        parent = bpy.data.objects.new(f"NeighborVilla_{idx:02d}_{var}", None)
        parent.location = three_to_blender((nx, -0.10, nz))
        parent.rotation_euler = (0.0, 0.0, math.radians(yaw_deg))
        parent.scale = (sc_m, sc_m, sc_m)
        col.objects.link(parent)
        for pi, (data, local_mat) in enumerate(tpl):
            inst = bpy.data.objects.new(f"NeighborVilla_{idx:02d}_{var}_p{pi}", data)
            inst.parent = parent
            inst.matrix_parent_inverse = Matrix.Identity(4)
            inst.matrix_basis = local_mat
            col.objects.link(inst)
        placed += 1
    print(f"[BG] Placed {placed} real Sketchfab luxury neighbor villas (exact matrix instancing)")


def scatter_estate_treeline():
    """Tucks real leafy trees & palms organically between and behind the real
    neighbor villas, hiding any bare green horizon strip across both hero & 360°."""
    tree_path = os.path.join(SCRIPT_DIR, "garden_tree_decoded.glb")
    palm_path = os.path.join(SCRIPT_DIR, "garden_palm_decoded.glb")
    tree_tpl = _import_reusable_model(tree_path, 9.5)
    palm_tpl = _import_reusable_model(palm_path, 8.6)
    if not tree_tpl and not palm_tpl:
        print("[BG] No garden tree/palm GLBs found for surround")
        return

    rng = random.Random(42)
    placements = [
        # Lush rear canopy line behind Yasar Villa & flanking neighbor gaps
        (-16.5, -15.5, 1.12, False),
        (-10.2, -16.8, 1.24, False),
        (-3.5,  -17.8, 1.18, False),
        ( 4.5,  -17.5, 1.22, False),
        (10.8,  -15.8, 1.08, True),
        (17.2,  -15.2, 1.20, False),
        (-36.0, -14.0, 1.38, False),
        (-35.0, -24.0, 1.44, False),
        (-15.0, -28.0, 1.38, False),
        ( 14.5, -27.5, 1.36, False),
        ( 35.5, -14.5, 1.40, False),
        ( 36.0, -25.0, 1.46, False),
        # Side avenue strips flanking the driveway & east lawn (covers left/right horizon!)
        (-19.0, -9.0,  1.12, False),
        (-19.8,  8.8,  0.98, True),
        (-34.0, -4.0,  1.42, False),
        (-34.5,  9.5,  1.34, False),
        ( 18.8, -8.0,  1.15, False),
        ( 19.2,  7.2,  1.18, False),
        ( 17.8, 14.0,  0.96, True),
        ( 34.5, -3.5,  1.42, False),
        ( 34.0,  9.0,  1.36, False),
        # Across street gaps (behind hero camera, visible when turning 180° in 360°)
        (-12.0, 29.0,  1.28, False),
        ( -2.0, 31.5,  1.36, False),
        (  8.5, 30.2,  1.18, True),
        ( 32.0, 23.0,  1.30, False),
        (-32.0, 22.0,  1.28, False),
    ]

    col = bpy.data.collections.new("EstateTreeline")
    bpy.context.scene.collection.children.link(col)
    count = 0
    for idx, (tx, tz, sc_m, is_palm) in enumerate(placements):
        tpl = palm_tpl if (is_palm and palm_tpl) else tree_tpl
        if not tpl:
            continue
        yaw = rng.uniform(0.0, math.tau)
        tilt_x = rng.uniform(-0.025, 0.025)
        tilt_y = rng.uniform(-0.025, 0.025)
        base = three_to_blender((tx, -0.08, tz))
        parent = bpy.data.objects.new(f"BgTree_{idx:02d}", None)
        parent.location = base
        parent.rotation_euler = (tilt_x, tilt_y, yaw)
        parent.scale = (sc_m, sc_m, sc_m)
        col.objects.link(parent)
        for pi, (data, local_mat) in enumerate(tpl):
            inst = bpy.data.objects.new(f"BgTree_{idx:02d}_p{pi}", data)
            inst.parent = parent
            inst.matrix_parent_inverse = Matrix.Identity(4)
            inst.matrix_basis = local_mat
            col.objects.link(inst)
        count += 1
    print(f"[BG] Scattered {count} real estate trees & palms outside plot wall")


def add_surround_ground():
    # Distant lawn horizon plane below plot slab so zero black void appears behind boundary walls
    bpy.ops.mesh.primitive_plane_add(size=500.0, location=(0.0, 0.0, -0.14))
    ground = bpy.context.active_object
    ground.name = "DistantHorizonGround"
    mat = bpy.data.materials.new("DistantGroundMat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.11, 0.16, 0.075, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.96
    # Subtle multi-scale organic color variation so distant ground never reads flat CG
    coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 0.22
    noise.inputs["Detail"].default_value = 4.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.075, 0.115, 0.055, 1.0)
    ramp.color_ramp.elements[1].color = (0.155, 0.215, 0.095, 1.0)
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    ground.data.materials.append(mat)


def configure_render(scene, args):
    scene.render.engine = "CYCLES"
    if args.cpu:
        scene.cycles.device = "CPU"
    else:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            prefs.compute_device_type = "CUDA"
            prefs.get_devices()
            cuda_devs = [d for d in prefs.devices if d.type == "CUDA"]
            if cuda_devs:
                for d in prefs.devices:
                    d.use = d.type == "CUDA"
                scene.cycles.device = "GPU"
                print(f"[CYCLES] Using GPU CUDA: {cuda_devs[0].name}")
            else:
                scene.cycles.device = "CPU"
        except Exception as exc:
            print(f"[CYCLES] CUDA init fallback to CPU: {exc}")
            scene.cycles.device = "CPU"

    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = args.adaptive_threshold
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
    scene.view_settings.exposure = args.exposure

    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92


def render_with_fallback(scene):
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError as exc:
        err = str(exc).lower()
        if ("memory" in err or "cuda" in err or "out of" in err) and scene.cycles.device == "GPU":
            print(f"[CYCLES] GPU VRAM limit hit ({exc}) — falling back cleanly to CPU...")
            scene.cycles.device = "CPU"
            bpy.ops.render.render(write_still=True)
        else:
            raise


def main():
    args = parse_args()
    if not os.path.exists(args.glb):
        print(f"[ERR] Missing GLB: {args.glb}")
        sys.exit(1)

    os.makedirs(os.path.dirname(HERO_OUT), exist_ok=True)
    os.makedirs(os.path.dirname(PANO_OUT), exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    print(f"[IMPORT] Loading exact full villa from {args.glb} ...")
    bpy.ops.import_scene.gltf(filepath=args.glb)

    remove_fake_neighbor_boxes()
    place_real_neighbor_villas()
    scatter_estate_treeline()
    tune_materials()
    add_surround_ground()
    setup_world(scene, args.hdri_rot)
    configure_render(scene, args)

    meta_cam = None
    if os.path.exists(args.meta):
        with open(args.meta, "r", encoding="utf-8") as f:
            meta_cam = json.load(f).get("camera")

    cam_data = bpy.data.cameras.new("ExteriorCam")
    cam_obj = bpy.data.objects.new("ExteriorCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    print(
        f"[SCENE] Loaded {len(bpy.data.objects)} objects, "
        f"{len(bpy.data.materials)} materials, {len(bpy.data.images)} images"
    )

    if args.mode in ("hero", "both"):
        w, h = [int(x) for x in args.hero_res.lower().split("x")]
        pos_t = meta_cam["pos"] if meta_cam else [17.4, 6.4, 20.6]
        tgt_t = meta_cam["target"] if meta_cam else [-0.6, 2.75, -0.6]
        fov_deg = meta_cam["fov"] if meta_cam else 44.0

        pos = three_to_blender(pos_t)
        tgt = three_to_blender(tgt_t)
        cam_data.type = "PERSP"
        cam_data.sensor_fit = "VERTICAL"
        cam_data.angle = math.radians(fov_deg)
        cam_data.clip_start = 0.1
        cam_data.clip_end = 500.0
        cam_obj.location = pos
        cam_obj.rotation_euler = (tgt - pos).to_track_quat("-Z", "Y").to_euler()

        scene.cycles.samples = args.samples
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        scene.render.filepath = HERO_OUT
        print(f"[HERO] Rendering {HERO_OUT} ({w}x{h} @ {args.samples} spp, fov={fov_deg:.1f}deg)...")
        render_with_fallback(scene)
        print(f"[HERO OK] {HERO_OUT}")

    if args.mode in ("pano", "both"):
        pw, ph = [int(x) for x in args.pano_res.lower().split("x")]
        # Courtyard hero standing spot right by the pool edge looking across deck, loungers, driveway, Jeep & full villa
        # Three.js (6.2, 1.70, 9.2) -> Blender (6.2, -9.2, 1.70)
        pano_pos = three_to_blender((6.2, 1.70, 9.2))
        cam_data.type = "PANO"
        cam_data.panorama_type = "EQUIRECTANGULAR"
        cam_data.clip_start = 0.1
        cam_data.clip_end = 500.0
        cam_obj.location = pano_pos
        # Face roughly NW toward the villa front center (-0.4, 2.8, -2.0)
        to_villa = three_to_blender((-0.4, 1.72, -2.0)) - pano_pos
        yaw = math.atan2(-to_villa.x, to_villa.y)
        cam_obj.rotation_euler = (math.pi * 0.5, 0.0, yaw)

        scene.cycles.samples = args.pano_samples
        scene.render.resolution_x = pw
        scene.render.resolution_y = ph
        if args.pano_out.lower().endswith(".png"):
            scene.render.image_settings.file_format = "PNG"
            scene.render.image_settings.color_mode = "RGB"
            scene.render.image_settings.compression = 15
        scene.render.filepath = args.pano_out
        print(f"[PANO] Rendering {args.pano_out} ({pw}x{ph} @ {args.pano_samples} spp, tex_limit={args.tex_limit})...")
        render_with_fallback(scene)
        print(f"[PANO OK] {args.pano_out}")

    print("[DONE] Exterior photoreal renders complete.")


if __name__ == "__main__":
    main()
