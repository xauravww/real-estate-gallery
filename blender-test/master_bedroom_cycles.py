"""
Yasar Villa — Full Photoreal Blender Cycles Master Bedroom
Uses ONLY existing repo assets (ZERO extra downloads):
  - public/textures/*.jpg (scanned Poly Haven CC0 1K PBR sets)
  - blender-test/models_decoded/*.glb (decoded Sketchfab CC-BY/CC0 GLBs)

Follows PHOTOREALISM_RULES.md & normie coder Cycles guide:
  - Real GLBs everywhere possible (bed, rug, nightstands, lamps, books, candle,
    alarm clock, wardrobe props, hanging shirts, AC, ceiling linear lamp, reading
    chair, side table, floor lamp, monstera, balcony potted palms & planters)
  - Strict logical placement & flush contacts (< 1.5 mm gap)
  - §7 Randomness: 1-3 mm wavy plaster walls, 34 individually varied walnut slats,
    misaligned wardrobe/console drawers, random shirt tints & yaw
  - §8 Natural Light: ONLY physical Nishita sun & sky pouring through real south
    window opening + ultra-subtle architectural cove/shelf accent strips
  - Renders hero still (1600x900) + 360° equirectangular pano (3072x1536)

Run:
  ~/.local/bin/blender --background --python blender-test/master_bedroom_cycles.py
"""

import math
import os
import random
import bpy
from mathutils import Vector

try:
    from PIL import Image, ImageDraw, ImageFilter
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
TEX_DIR = os.path.join(REPO_ROOT, "public", "textures")
MOD_DIR = (
    os.path.join(SCRIPT_DIR, "models_decoded")
    if os.path.isdir(os.path.join(SCRIPT_DIR, "models_decoded"))
    else os.path.join(REPO_ROOT, "public", "models")
)
OUT_DIR = os.path.join(SCRIPT_DIR, "renders")
os.makedirs(OUT_DIR, exist_ok=True)

random.seed(7)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def generate_artwork_png(path, w=1024, h=1280):
    """Uses pre-generated PNG if present, otherwise creates one via PIL (zero downloads)."""
    if os.path.exists(path):
        return path
    if not HAS_PIL:
        return None
    img = Image.new("RGB", (w, h), (235, 227, 214))
    draw = ImageDraw.Draw(img)

    # Subtle layered warm mineral background bands
    for y in range(h):
        t = y / h
        r = int(235 - 10 * t + math.sin(t * 9.0) * 3)
        g = int(227 - 12 * t + math.sin(t * 7.0) * 3)
        b = int(214 - 14 * t + math.sin(t * 5.0) * 2)
        draw.line([(0, y), (w, y)], fill=(r, g, b))

    # Muted sage-olive upper organic arch
    draw.pieslice([int(w * 0.14), int(h * 0.12), int(w * 0.88), int(h * 0.72)], 180, 360, fill=(138, 146, 132))
    draw.rectangle([int(w * 0.14), int(h * 0.42), int(w * 0.88), int(h * 0.56)], fill=(138, 146, 132))

    # Soft warm sand wash block overlapping bottom-left
    draw.rounded_rectangle([int(w * 0.12), int(h * 0.49), int(w * 0.62), int(h * 0.88)], radius=24, fill=(214, 198, 178))

    # Rich muted terracotta half-circle / dome
    draw.pieslice([int(w * 0.28), int(h * 0.34), int(w * 0.90), int(h * 0.86)], 0, 180, fill=(176, 108, 82))
    draw.rounded_rectangle([int(w * 0.38), int(h * 0.20), int(w * 0.74), int(h * 0.62)], radius=180, fill=(182, 114, 88))

    # Minimalist charcoal architectural contour arcs
    draw.arc([int(w * 0.18), int(h * 0.16), int(w * 0.84), int(h * 0.84)], 205, 345, fill=(44, 41, 38), width=7)
    draw.arc([int(w * 0.26), int(h * 0.30), int(w * 0.86), int(h * 0.88)], 15, 165, fill=(52, 48, 44), width=5)
    draw.line([(int(w * 0.14), int(h * 0.62)), (int(w * 0.86), int(h * 0.62))], fill=(58, 52, 46), width=3)

    # Slight organic brush softness then fine woven linen canvas grain
    img = img.filter(ImageFilter.GaussianBlur(radius=1.1))
    px = img.load()
    rng = random.Random(42)
    for y in range(h):
        weave_y = 3 if (y % 4 == 0) else (-2 if (y % 4 == 2) else 0)
        for x in range(w):
            weave_x = 3 if (x % 4 == 0) else (-2 if (x % 4 == 2) else 0)
            n = rng.randint(-6, 6) + weave_x + weave_y
            r, g, b = px[x, y]
            px[x, y] = (
                max(0, min(255, r + n)),
                max(0, min(255, g + n)),
                max(0, min(255, b + n)),
            )

    img.save(path, "PNG")
    return path


def make_pbr_mat(
    name,
    color_file=None,
    normal_file=None,
    rough_file=None,
    base_color=(0.8, 0.78, 0.74, 1.0),
    uv_scale=(1.0, 1.0),
    uv_offset=(0.0, 0.0),
    roughness=0.85,
    metallic=0.0,
    normal_strength=0.8,
    tint=None,
    tex_dir=TEX_DIR,
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
    mapping.inputs["Location"].default_value = (uv_offset[0], uv_offset[1], 0.0)
    nt.links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])

    def load_img(fname, non_color=False):
        path = fname if os.path.isabs(fname) else os.path.join(tex_dir, fname)
        if not os.path.exists(path):
            return None
        img = bpy.data.images.load(path, check_existing=True)
        img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        nt.links.new(mapping.outputs["Vector"], node.inputs["Vector"])
        return node

    col_node = load_img(color_file, non_color=False) if color_file else None
    if col_node:
        if tint is not None:
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs["B"].default_value = (tint[0], tint[1], tint[2], 1.0)
            nt.links.new(col_node.outputs["Color"], mix.inputs["A"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(col_node.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = base_color

    rgh_node = load_img(rough_file, non_color=True) if rough_file else None
    if rgh_node:
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = max(0.05, roughness - 0.16)
        mr.inputs["To Max"].default_value = min(1.0, roughness + 0.14)
        nt.links.new(rgh_node.outputs["Color"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

    nor_node = load_img(normal_file, non_color=True) if normal_file else None
    if nor_node:
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(nor_node.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_emissive_mat(name, color=(1.0, 0.76, 0.46, 1.0), strength=3.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Emission Color"].default_value = color
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def make_sheer_curtain_mat(name, color=(0.94, 0.91, 0.85, 1.0), opacity=0.46, translucency=0.42):
    """Translucent woven linen sheer that catches & diffuses golden-hour sun softly."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = 0.93
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 0.35

    translucent = nt.nodes.new("ShaderNodeBsdfTranslucent")
    translucent.inputs["Color"].default_value = color

    transparent = nt.nodes.new("ShaderNodeBsdfTransparent")
    transparent.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)

    mix_fabric = nt.nodes.new("ShaderNodeMixShader")
    mix_fabric.inputs["Fac"].default_value = translucency
    nt.links.new(bsdf.outputs["BSDF"], mix_fabric.inputs[1])
    nt.links.new(translucent.outputs["BSDF"], mix_fabric.inputs[2])

    mix_alpha = nt.nodes.new("ShaderNodeMixShader")
    mix_alpha.inputs["Fac"].default_value = opacity
    nt.links.new(transparent.outputs["BSDF"], mix_alpha.inputs[1])
    nt.links.new(mix_fabric.outputs["Shader"], mix_alpha.inputs[2])
    nt.links.new(mix_alpha.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_balustrade_glass_mat(name="BalustradeGlass"):
    """Low-iron architectural railing glass (clean Cycles reflections, no dark shadows)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    transparent = nt.nodes.new("ShaderNodeBsdfTransparent")
    transparent.inputs["Color"].default_value = (0.93, 0.97, 0.96, 1.0)
    glossy = nt.nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Color"].default_value = (0.96, 0.99, 1.0, 1.0)
    glossy.inputs["Roughness"].default_value = 0.03
    fresnel = nt.nodes.new("ShaderNodeLayerWeight")
    fresnel.inputs["Blend"].default_value = 0.14

    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fresnel.outputs["Facing"], mix.inputs["Fac"])
    nt.links.new(transparent.outputs["BSDF"], mix.inputs[1])
    nt.links.new(glossy.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_linen_drape_mat(name="LinenDrape", color=(0.76, 0.71, 0.63, 1.0)):
    """Matte woven oatmeal linen drape with faint sun glow translucency."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = 0.94
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 0.5

    translucent = nt.nodes.new("ShaderNodeBsdfTranslucent")
    translucent.inputs["Color"].default_value = (
        min(1.0, color[0] * 1.05),
        min(1.0, color[1] * 1.02),
        min(1.0, color[2] * 0.96),
        1.0,
    )

    # Subtle woven vertical/horizontal micro-bump
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 180.0
    noise.inputs["Detail"].default_value = 4.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = 0.16
    nt.links.new(bsdf.outputs["BSDF"], mix.inputs[1])
    nt.links.new(translucent.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def add_box(name, size, loc, mat, rot=(0.0, 0.0, 0.0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return obj


def add_cylinder(name, radius, depth, loc, mat, rot=(0.0, 0.0, 0.0), vertices=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def add_wavy_wall(name, width, height, loc, rot_euler, mat, subdiv_x=24, amp=0.0022):
    """Creates a room wall plane with 1-3mm organic hand-troweled plaster waviness (§7)."""
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=rot_euler)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, height, 1.0)
    bpy.ops.object.transform_apply(scale=True)

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.subdivide(number_cuts=subdiv_x)
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh = obj.data
    for v in mesh.vertices:
        wave = (
            math.sin(v.co.x * 1.9 + v.co.y * 0.7) * amp
            + math.cos(v.co.x * 4.3 - v.co.y * 2.8) * (amp * 0.55)
            + math.sin(v.co.x * 8.1 + v.co.y * 6.4) * (amp * 0.25)
        )
        v.co.z += wave
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def add_pleated_curtain(name, x0, x1, y_center, z0, z1, mat, folds=9, depth=0.075, segs_x=72, segs_z=14):
    """Builds a realistic S-wave pleated floor-to-ceiling curtain panel with soft hem flare."""
    verts = []
    faces = []
    width = x1 - x0
    height = z1 - z0
    for iz in range(segs_z + 1):
        vz = iz / segs_z
        z = z0 + vz * height
        # Subtle relaxation/flare toward bottom hem
        flare = 1.0 + 0.14 * (1.0 - vz) ** 1.6
        sway = 0.008 * math.sin(vz * math.pi * 1.3 + x0 * 0.7) * (1.0 - vz)
        for ix in range(segs_x + 1):
            vx = ix / segs_x
            x = x0 + vx * width
            phase = vx * folds * 2.0 * math.pi
            y_wave = math.sin(phase) * (depth * 0.5) * flare
            y_wave += math.sin(phase * 2.0 + 0.6) * (depth * 0.06)
            verts.append((x, y_center + y_wave + sway, z))

    row = segs_x + 1
    for iz in range(segs_z):
        for ix in range(segs_x):
            a = iz * row + ix
            b = a + 1
            c = a + row + 1
            d = a + row
            faces.append((a, b, c, d))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_glass_spigot(name, x, y, z_deck, brass_mat, rubber_mat):
    """Architectural clamping glass spigot with baseplate, 4 anchor bolts & EPDM gaskets."""
    add_box(f"{name}_base", (0.10, 0.10, 0.010), (x, y, z_deck + 0.005), brass_mat, bevel=0.002)
    for bx in (-0.036, 0.036):
        for by in (-0.036, 0.036):
            add_cylinder(f"{name}_bolt", 0.005, 0.009, (x + bx, y + by, z_deck + 0.012), brass_mat, vertices=12)
    # Front and back clamping jaws flanking glass thickness
    add_box(f"{name}_jaw_f", (0.056, 0.018, 0.155), (x, y - 0.018, z_deck + 0.088), brass_mat, bevel=0.002)
    add_box(f"{name}_jaw_b", (0.056, 0.018, 0.155), (x, y + 0.018, z_deck + 0.088), brass_mat, bevel=0.002)
    # EPDM dark rubber clamping gaskets
    add_box(f"{name}_pad_f", (0.052, 0.004, 0.11), (x, y - 0.008, z_deck + 0.105), rubber_mat)
    add_box(f"{name}_pad_b", (0.052, 0.004, 0.11), (x, y + 0.008, z_deck + 0.105), rubber_mat)


def add_framed_artwork(name, wall_x, cy, cz, w, h, img_path, frame_mat, mat_fallback):
    """Walnut shadow-box frame + crisp gallery canvas artwork facing -X into the room."""
    frame_t = 0.022
    frame_d = 0.042
    # Shadow-box perimeter bars
    add_box(f"{name}_top", (frame_d, w + frame_t * 2, frame_t), (wall_x - frame_d * 0.5, cy, cz + h * 0.5 + frame_t * 0.5), frame_mat, bevel=0.002)
    add_box(f"{name}_bot", (frame_d, w + frame_t * 2, frame_t), (wall_x - frame_d * 0.5, cy, cz - h * 0.5 - frame_t * 0.5), frame_mat, bevel=0.002)
    add_box(f"{name}_l", (frame_d, frame_t, h), (wall_x - frame_d * 0.5, cy - w * 0.5 - frame_t * 0.5, cz), frame_mat, bevel=0.002)
    add_box(f"{name}_r", (frame_d, frame_t, h), (wall_x - frame_d * 0.5, cy + w * 0.5 + frame_t * 0.5, cz), frame_mat, bevel=0.002)
    add_box(f"{name}_back", (0.014, w, h), (wall_x - 0.007, cy, cz), frame_mat)

    if img_path and os.path.exists(img_path):
        art_mat = bpy.data.materials.new(f"{name}_CanvasMat")
        art_mat.use_nodes = True
        nt = art_mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = 0.92
        bsdf.inputs["Specular IOR Level"].default_value = 0.12
        img = bpy.data.images.load(img_path, check_existing=True)
        img.colorspace_settings.name = "sRGB"
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    else:
        art_mat = mat_fallback

    # Face -X directly using explicit quad with exact UVs (zero rotation ambiguity!)
    cx = wall_x - 0.028
    hw = (w - 0.014) * 0.5
    hh = (h - 0.014) * 0.5
    mesh = bpy.data.meshes.new(f"{name}_canvas_mesh")
    verts = [
        (cx, cy - hw, cz - hh),
        (cx, cy + hw, cz - hh),
        (cx, cy + hw, cz + hh),
        (cx, cy - hw, cz + hh),
    ]
    mesh.from_pydata(verts, [], [(0, 3, 2, 1)])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uvs_by_vert = {
        0: (1.0, 0.0),
        1: (0.0, 0.0),
        2: (0.0, 1.0),
        3: (1.0, 1.0),
    }
    for loop in mesh.loops:
        uv_layer.data[loop.index].uv = uvs_by_vert[loop.vertex_index]
    mesh.update()
    canvas = bpy.data.objects.new(f"{name}_canvas", mesh)
    bpy.context.collection.objects.link(canvas)
    canvas.data.materials.append(art_mat)
    return canvas


def add_linear_pendant(name, cx, cy, z_ceil, length, bronze_mat, brass_mat, diffuser_mat):
    """Sleek minimal architectural linear LED pendant bar (replaces oversized GLB plate)."""
    drop = 0.24
    bar_z = z_ceil - drop
    # Small recessed ceiling canopy + twin ultra-slim matte-bronze suspension cables
    add_box(f"{name}_canopy", (0.28, 0.048, 0.014), (cx, cy, z_ceil - 0.007), bronze_mat, bevel=0.002)
    for dx in (-length * 0.36, length * 0.36):
        add_cylinder(f"{name}_wire_{dx:.2f}", 0.0025, drop - 0.01, (cx + dx, cy, z_ceil - drop * 0.5), bronze_mat, vertices=10)
        add_cylinder(f"{name}_cap_{dx:.2f}", 0.009, 0.016, (cx + dx, cy, z_ceil - 0.008), brass_mat, vertices=12)
    # Slim extruded anodized bronze linear channel + brushed-brass end caps + soft warm diffuser
    add_box(f"{name}_body", (length, 0.036, 0.040), (cx, cy, bar_z), bronze_mat, bevel=0.003)
    for dx in (-length * 0.5, length * 0.5):
        add_box(f"{name}_end_{dx:.2f}", (0.008, 0.038, 0.042), (cx + dx, cy, bar_z), brass_mat, bevel=0.001)
    add_box(f"{name}_diff", (length - 0.02, 0.024, 0.006), (cx, cy, bar_z - 0.020), diffuser_mat)


def world_bbox(objs):
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    bpy.context.view_layer.update()
    for o in objs:
        if o.type != "MESH" or o.hide_render:
            continue
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            mins.x = min(mins.x, wc.x)
            mins.y = min(mins.y, wc.y)
            mins.z = min(mins.z, wc.z)
            maxs.x = max(maxs.x, wc.x)
            maxs.y = max(maxs.y, wc.y)
            maxs.z = max(maxs.z, wc.z)
    return mins, maxs


def import_glb(
    fname,
    target_size,
    fit_axis="x",
    loc=(0, 0, 0),
    rot_z=0.0,
    align_top=False,
    align_min_x=None,
    align_max_x=None,
    hide_materials=None,
    strip_base_color_tint=None,
    force_roughness=None,
    emissive_boost=None,
    label=None,
    auto_long_axis_x=False,
):
    """Imports a decoded GLB, normalizes scale, aligns cleanly to floor/ceiling/wall."""
    path = os.path.join(MOD_DIR, fname)
    if not os.path.exists(path):
        print(f"[SKIP] missing {path}")
        return None
    before = set(bpy.data.objects)
    try:
        bpy.ops.import_scene.gltf(filepath=path)
    except Exception as exc:
        print(f"[ERR] failed to import {fname}: {exc}")
        return None
    imported = [o for o in bpy.data.objects if o not in before]
    if not imported:
        return None

    tag = label or os.path.splitext(fname)[0]
    parent = bpy.data.objects.new(f"root_{tag}", None)
    bpy.context.collection.objects.link(parent)
    for o in imported:
        if o.parent is None:
            o.parent = parent

    # Hide unwanted helper/ground materials first so bbox is accurate
    hide_set = {m.lower() for m in (hide_materials or [])}
    for o in imported:
        if o.type != "MESH" or not o.data.materials:
            continue
        if hide_set and all((m and m.name.lower() in hide_set) for m in o.data.materials):
            o.hide_render = True
            o.hide_viewport = True

    parent.rotation_euler = (0.0, 0.0, rot_z)
    bpy.context.view_layer.update()

    mn, mx = world_bbox(imported)
    size = mx - mn

    if auto_long_axis_x and size.y > size.x:
        parent.rotation_euler = (0.0, 0.0, rot_z + math.pi * 0.5)
        bpy.context.view_layer.update()
        mn, mx = world_bbox(imported)
        size = mx - mn

    axis_idx = {"x": 0, "y": 1, "z": 2}[fit_axis]
    raw_dim = max(0.001, size[axis_idx])
    s = target_size / raw_dim
    parent.scale = (s, s, s)
    bpy.context.view_layer.update()

    mn2, mx2 = world_bbox(imported)
    center = (mn2 + mx2) * 0.5

    if align_min_x is not None:
        dx = align_min_x - mn2.x
    elif align_max_x is not None:
        dx = align_max_x - mx2.x
    else:
        dx = loc[0] - center.x

    dy = loc[1] - center.y
    dz = (loc[2] - mx2.z) if align_top else (loc[2] - mn2.z)
    parent.location = (dx, dy, dz)
    bpy.context.view_layer.update()

    mn3, mx3 = world_bbox(imported)

    # Material tuning for physically authentic Cycles shading
    for o in imported:
        if o.type != "MESH" or not o.data.materials:
            continue
        # Copy material slot if overriding per-instance tint (e.g. hanging shirts!)
        if strip_base_color_tint is not None:
            for idx, mat in enumerate(o.data.materials):
                if not mat:
                    continue
                new_mat = mat.copy()
                new_mat.name = f"{tag}_{idx}_cloth"
                nt = new_mat.node_tree
                bsdf = nt.nodes.get("Principled BSDF")
                if bsdf:
                    # Unlink any logo baseColor image texture!
                    if bsdf.inputs["Base Color"].is_linked:
                        for lk in list(bsdf.inputs["Base Color"].links):
                            nt.links.remove(lk)
                    bsdf.inputs["Base Color"].default_value = (
                        strip_base_color_tint[0],
                        strip_base_color_tint[1],
                        strip_base_color_tint[2],
                        1.0,
                    )
                    bsdf.inputs["Roughness"].default_value = force_roughness or 0.94
                    bsdf.inputs["Metallic"].default_value = 0.0
                    if "Sheen Weight" in bsdf.inputs:
                        bsdf.inputs["Sheen Weight"].default_value = 0.45
                o.data.materials[idx] = new_mat
            continue

        for mat in o.data.materials:
            if not mat or not mat.use_nodes:
                continue
            nt = mat.node_tree
            bsdf = nt.nodes.get("Principled BSDF")
            if not bsdf:
                continue
            low = f"{o.name} {mat.name}".lower()
            if force_roughness is not None:
                if not bsdf.inputs["Roughness"].is_linked:
                    bsdf.inputs["Roughness"].default_value = force_roughness
            elif any(k in low for k in ("fabric", "cloth", "linen", "duvet", "pillow", "sheet", "rug", "book", "upholst")):
                if not bsdf.inputs["Roughness"].is_linked:
                    bsdf.inputs["Roughness"].default_value = max(0.88, bsdf.inputs["Roughness"].default_value)
            if emissive_boost is not None and any(k in low for k in ("shade", "lamp", "light", "bulb", "diffuser", "glow")):
                bsdf.inputs["Emission Color"].default_value = (1.0, 0.78, 0.50, 1.0)
                bsdf.inputs["Emission Strength"].default_value = emissive_boost

    dims = mx3 - mn3
    print(f"[OK] {tag}: size=({dims.x:.2f},{dims.y:.2f},{dims.z:.2f}) x=[{mn3.x:.2f},{mx3.x:.2f}] y=[{mn3.y:.2f},{mx3.y:.2f}] z=[{mn3.z:.2f},{mx3.z:.2f}]")
    return {"parent": parent, "min": mn3, "max": mx3, "top_z": mx3.z}


def build_wardrobe(walnut_tones, walnut_carcass, bronze_mat, brass_mat, smoked_glass, plaster_inner, shelf_led):
    """Bespoke 4-bay floor-to-ceiling Italian walnut wardrobe along West wall (x=-3.68..-3.06, y=2.04..4.68)."""
    wx_back = -3.66
    wx_front = -3.06
    wd = wx_front - wx_back  # 0.60 m
    wx_mid = (wx_back + wx_front) * 0.5
    y0, y1 = 2.04, 4.68
    h_bot = 0.075
    h_top = 2.86
    t = 0.022

    # Matte-bronze recessed plinth toe-kick & shadow-gap ceiling bulkhead
    add_box("Wardrobe_Plinth", (wd - 0.05, y1 - y0, h_bot), (wx_mid - 0.025, (y0 + y1) * 0.5, h_bot * 0.5), bronze_mat)
    add_box("Wardrobe_Bulkhead", (wd + 0.02, y1 - y0 + 0.04, 3.04 - h_top), (wx_mid + 0.01, (y0 + y1) * 0.5, (3.04 + h_top) * 0.5), walnut_carcass, bevel=0.002)

    # Outer carcass: top, bottom, back, vertical bay dividers
    add_box("Wardrobe_Bottom", (wd, y1 - y0, t), (wx_mid, (y0 + y1) * 0.5, h_bot + t * 0.5), walnut_carcass)
    add_box("Wardrobe_Top", (wd, y1 - y0, t), (wx_mid, (y0 + y1) * 0.5, h_top - t * 0.5), walnut_carcass)
    add_box("Wardrobe_Back", (0.018, y1 - y0, h_top - h_bot), (wx_back + 0.009, (y0 + y1) * 0.5, (h_top + h_bot) * 0.5), plaster_inner)

    div_ys = [y0 + t * 0.5, 2.66, 3.38, 4.02, y1 - t * 0.5]
    for i, dy in enumerate(div_ys):
        add_box(f"Wardrobe_Div_{i}", (wd, t, h_top - h_bot), (wx_mid, dy, (h_top + h_bot) * 0.5), walnut_carcass, bevel=0.001)

    # ---- Bay 1: Open Styling Shelves (y = 2.06..2.65) ----
    b1_yc = (2.062 + 2.649) * 0.5
    b1_w = 2.649 - 2.062
    shelf_zs = [0.50, 0.96, 1.42, 1.88, 2.34]
    for i, sz in enumerate(shelf_zs):
        add_box(f"W_Shelf_{i}", (wd - 0.015, b1_w, 0.024), (wx_mid - 0.005, b1_yc, sz), walnut_tones[i % len(walnut_tones)], bevel=0.002)
        if i >= 1:
            add_box(f"W_ShelfLED_{i}", (0.012, b1_w - 0.06, 0.006), (wx_front - 0.08, b1_yc, sz - 0.014), shelf_led)

    # Real GLB props inside Bay 1 shelves (grounded cleanly inside bay divider clearance!)
    import_glb("wicker_crate.glb", 0.33, "x", loc=(wx_mid + 0.04, b1_yc - 0.03, h_bot + t), rot_z=math.pi * 0.5 + 0.05, label="w_crate_0")
    import_glb("wicker_crate.glb", 0.33, "x", loc=(wx_mid + 0.05, b1_yc + 0.04, 0.512), rot_z=math.pi * 0.5 - 0.04, label="w_crate_1")
    import_glb("folded_clothes.glb", 0.255, "x", loc=(wx_mid + 0.05, b1_yc - 0.135, 0.972), rot_z=math.pi * 0.5 + 0.05, label="w_fold_0")
    import_glb("folded_clothes.glb", 0.245, "x", loc=(wx_mid + 0.04, b1_yc + 0.135, 0.972), rot_z=math.pi * 0.5 - 0.06, label="w_fold_1")
    import_glb("designer_handbag.glb", 0.32, "z", loc=(wx_mid + 0.07, b1_yc, 1.432), rot_z=math.pi * 0.5 - 0.34, label="w_bag")
    import_glb("ceramic_vase.glb", 0.26, "z", loc=(wx_mid + 0.06, b1_yc + 0.02, 1.892), rot_z=0.35, strip_base_color_tint=(0.82, 0.78, 0.72), force_roughness=0.72, label="w_vase")
    import_glb("folded_clothes.glb", 0.28, "x", loc=(wx_mid + 0.03, b1_yc, 2.352), rot_z=math.pi * 0.5 + 0.02, label="w_fold_2")

    # ---- Bay 2: Hanging Rail + 3 Drawers + Recessed Smoked Glass Frame (y = 2.67..3.37) ----
    b2_yc = (2.671 + 3.369) * 0.5
    b2_w = 3.369 - 2.671
    # Bottom 3 slightly misaligned walnut drawers (§7)
    d_zs = [0.097, 0.342, 0.587]
    for i, dz in enumerate(d_zs):
        jiggle_x = random.uniform(-0.002, 0.0025)
        jiggle_y = random.uniform(-0.001, 0.001)
        dh = 0.236
        add_box(f"W_Drawer_{i}", (0.024, b2_w - 0.008, dh), (wx_front - 0.012 + jiggle_x, b2_yc + jiggle_y, dz + dh * 0.5), walnut_tones[(i + 1) % len(walnut_tones)], bevel=0.002)
        add_box(f"W_DrawerPull_{i}", (0.016, 0.16, 0.012), (wx_front + 0.008 + jiggle_x, b2_yc + jiggle_y, dz + dh - 0.045), brass_mat, bevel=0.002)

    # Drawer counter top shelf + upper shelf + brushed brass hanging rod
    add_box("W_B2_Deck", (wd - 0.01, b2_w, 0.024), (wx_mid, b2_yc, 0.842), walnut_carcass, bevel=0.002)
    add_box("W_B2_UpperShelf", (wd - 0.015, b2_w, 0.024), (wx_mid, b2_yc, 2.38), walnut_carcass, bevel=0.002)
    add_box("W_B2_LED", (0.012, b2_w - 0.06, 0.006), (wx_front - 0.10, b2_yc, 2.365), shelf_led)
    add_cylinder("W_HangRod", 0.013, b2_w - 0.01, (wx_mid + 0.04, b2_yc, 2.26), brass_mat, rot=(math.pi * 0.5, 0.0, 0.0))

    # 5 real GLB hanging shirts (logo texture STRIPPED -> muted matte cotton tints!)
    shirt_tints = [
        (0.82, 0.80, 0.76),  # off-white linen
        (0.68, 0.62, 0.55),  # warm taupe
        (0.45, 0.50, 0.44),  # muted sage
        (0.30, 0.36, 0.42),  # slate blue
        (0.20, 0.21, 0.22),  # soft charcoal
    ]
    for i, st in enumerate(shirt_tints):
        sy = 2.76 + i * 0.128 + random.uniform(-0.008, 0.008)
        sx = wx_mid + 0.04 + random.uniform(-0.010, 0.010)
        # Thin brass hanger hook & triangular shoulders tying shirt cleanly onto closet rod
        add_cylinder(f"W_Hook_{i}", 0.003, 0.095, (sx, sy, 2.225), brass_mat, vertices=10)
        add_box(f"W_HangerBar_{i}", (0.28, 0.007, 0.008), (sx, sy, 2.178), walnut_carcass, rot=(0.0, 0.0, random.uniform(-0.05, 0.05)))
        import_glb(
            "hanging_shirt.glb",
            target_size=0.56,
            fit_axis="x",
            loc=(sx, sy, 2.185),
            rot_z=random.uniform(-0.08, 0.08),
            align_top=True,
            strip_base_color_tint=st,
            force_roughness=0.94,
            label=f"w_shirt_{i}",
        )
    # Upper shelf storage crate in Bay 2
    import_glb("wicker_crate.glb", 0.36, "x", loc=(wx_mid + 0.04, b2_yc, 2.392), rot_z=math.pi * 0.5, label="w_crate_top")

    # ---- Bays 3 & 4: Twin Full-Height Walnut Doors + Smoked Mirror Strip + Tall Brass Pulls ----
    door_specs = [
        ("W_Door_3", 3.392, 4.008, walnut_tones[0], 0.0018, True),
        ("W_Door_4", 4.032, 4.656, walnut_tones[3], -0.0014, False),
    ]
    for dname, dy0, dy1, dmat, x_off, has_mirror in door_specs:
        dw = dy1 - dy0
        dyc = (dy0 + dy1) * 0.5
        dh = h_top - h_bot - 0.016
        dzc = (h_top + h_bot) * 0.5
        add_box(dname, (0.024, dw, dh), (wx_front + 0.010 + x_off, dyc, dzc), dmat, bevel=0.002)
        if has_mirror:
            add_box("W_Door3_Mirror", (0.006, 0.145, dh - 0.18), (wx_front + 0.024 + x_off, dy0 + 0.095, dzc), smoked_glass, bevel=0.001)
            pull_y = dy1 - 0.055
        else:
            pull_y = dy0 + 0.055
        # Tall slender brushed-brass bar pull flush on door stile
        add_cylinder(f"{dname}_pull", 0.007, 0.88, (wx_front + 0.044 + x_off, pull_y, 1.24), brass_mat)
        add_box(f"{dname}_st_t", (0.026, 0.014, 0.014), (wx_front + 0.032 + x_off, pull_y, 1.62), brass_mat)
        add_box(f"{dname}_st_b", (0.026, 0.014, 0.014), (wx_front + 0.032 + x_off, pull_y, 0.86), brass_mat)


def build_east_wall_details(walnut_tones, walnut_carcass, travertine_mat, bronze_mat, brass_mat, mirror_mat, halo_led, art_path, plaster_alt):
    """East wall: 3-drawer walnut/travertine console, backlit bronze mirror, minimalist framed artwork."""
    ex = 3.68

    # ---- Sleek 3-Drawer Floating/Steel-Leg Console (y=2.18..3.68, z=0..0.78) ----
    cy0, cy1 = 2.18, 3.68
    cw = cy1 - cy0
    cyc = (cy0 + cy1) * 0.5
    cd = 0.44
    cx = ex - cd * 0.5 - 0.015

    # Matte-bronze architectural steel base frame
    for ly in (cy0 + 0.05, cy1 - 0.05):
        for lx in (cx - cd * 0.5 + 0.035, cx + cd * 0.5 - 0.035):
            add_box(f"ConLeg_{lx:.2f}_{ly:.2f}", (0.022, 0.022, 0.40), (lx, ly, 0.20), bronze_mat)
        add_box(f"ConCross_{ly:.2f}", (cd - 0.07, 0.020, 0.020), (cx, ly, 0.14), bronze_mat)
    add_box("ConStretcher", (0.020, cw - 0.10, 0.020), (cx + cd * 0.5 - 0.035, cyc, 0.14), bronze_mat)

    # Walnut carcass & 3 slightly misaligned drawers facing -X
    add_box("ConCarcass", (cd, cw, 0.34), (cx, cyc, 0.57), walnut_carcass, bevel=0.002)
    dw = (cw - 0.04) / 3.0
    for i in range(3):
        dy = cy0 + 0.02 + dw * (i + 0.5)
        jx = random.uniform(-0.0018, 0.0018)
        add_box(f"ConDrawer_{i}", (0.022, dw - 0.006, 0.295), (cx - cd * 0.5 - 0.008 + jx, dy, 0.57), walnut_tones[i % len(walnut_tones)], bevel=0.002)
        add_box(f"ConPull_{i}", (0.014, 0.13, 0.011), (cx - cd * 0.5 - 0.025 + jx, dy, 0.655), brass_mat, bevel=0.002)

    # Honed travertine marble top slab (z=0.74..0.785)
    add_box("ConTop", (cd + 0.02, cw + 0.02, 0.044), (cx - 0.005, cyc, 0.762), travertine_mat, bevel=0.004)

    # Console styling props (real GLBs, muted stoneware ceramic vase tint!)
    import_glb("ceramic_vase.glb", 0.30, "z", loc=(cx + 0.02, cy0 + 0.28, 0.784), rot_z=0.6, strip_base_color_tint=(0.80, 0.76, 0.70), force_roughness=0.72, label="con_vase")
    import_glb("bedside_books.glb", 0.28, "x", loc=(cx - 0.02, cyc + 0.14, 0.784), rot_z=1.35, label="con_books")
    import_glb("scented_candle.glb", 0.12, "z", loc=(cx + 0.03, cy1 - 0.28, 0.784), rot_z=0.2, label="con_candle")

    # ---- Backlit Bronze-Framed Mirror above Console (y=2.45..3.41, z=0.96..2.38) ----
    mw, mh = 0.96, 1.42
    mzc = 1.67
    add_box("Mirror_Halo", (0.018, mw + 0.02, mh + 0.02), (ex - 0.012, cyc, mzc), halo_led)
    add_box("Mirror_Frame", (0.034, mw + 0.04, mh + 0.04), (ex - 0.028, cyc, mzc), bronze_mat, bevel=0.003)
    add_box("Mirror_Glass", (0.008, mw, mh), (ex - 0.046, cyc, mzc), mirror_mat)

    # ---- Gallery Framed Minimalist Abstract Artwork (y=0.90..1.80, z=1.08..2.26) ----
    add_framed_artwork("EastArtwork", ex - 0.004, 1.35, 1.67, 0.92, 1.16, art_path, walnut_carcass, plaster_alt)

    # Subtle vertical architectural brass divider seam + baseboard double outlet
    add_box("EastTrimSeam", (0.014, 0.012, 2.86), (ex - 0.006, 2.00, 1.52), brass_mat)
    add_box("EastOutlet", (0.009, 0.115, 0.072), (ex - 0.005, 2.93, 0.30), bronze_mat, bevel=0.002)
    add_box("EastOutlet_Trim", (0.011, 0.095, 0.052), (ex - 0.005, 2.93, 0.30), brass_mat)


def build_west_doorway(walnut_carcass, bronze_mat, brass_mat, bath_wall_mat, bath_floor_mat, plaster_alt):
    """West wall doorway opening (y=0.85..1.85, z=0..2.18) with travertine vestibule & open walnut door."""
    wx = -3.68
    dy0, dy1 = 0.85, 1.85
    dh = 2.18

    # En-suite vestibule alcove behind doorway so interior shows warm stone depth!
    add_box("BathVest_Floor", (1.45, 1.65, 0.08), (wx - 0.72, 1.35, -0.04), bath_floor_mat)
    add_box("BathVest_Ceil", (1.45, 1.65, 0.08), (wx - 0.72, 1.35, 3.08), plaster_alt)
    add_box("BathVest_Back", (0.08, 1.65, 3.08), (wx - 1.44, 1.35, 1.54), bath_wall_mat)
    add_box("BathVest_N", (1.45, 0.08, 3.08), (wx - 0.72, 2.15, 1.54), bath_wall_mat)
    add_box("BathVest_S", (1.45, 0.08, 3.08), (wx - 0.72, 0.55, 1.54), bath_wall_mat)

    # Flush matte-bronze casing / architrave
    add_box("DoorJamb_S", (0.16, 0.055, dh + 0.04), (wx - 0.04, dy0 - 0.025, (dh + 0.04) * 0.5), bronze_mat, bevel=0.002)
    add_box("DoorJamb_N", (0.16, 0.055, dh + 0.04), (wx - 0.04, dy1 + 0.025, (dh + 0.04) * 0.5), bronze_mat, bevel=0.002)
    add_box("DoorHead", (0.16, dy1 - dy0 + 0.11, 0.06), (wx - 0.04, (dy0 + dy1) * 0.5, dh + 0.025), bronze_mat, bevel=0.002)

    # Hinged walnut door leaf swung ~38° inward into vestibule with L-return brass lever handles
    hinge_pivot = bpy.data.objects.new("BathDoorPivot", None)
    bpy.context.collection.objects.link(hinge_pivot)
    hinge_pivot.location = (wx - 0.03, dy1 - 0.01, 0.0)
    hinge_pivot.rotation_euler = (0.0, 0.0, math.radians(-38.0))

    door_w = dy1 - dy0 - 0.02
    leaf = add_box("BathDoorLeaf", (0.046, door_w, dh - 0.015), (0.0, -door_w * 0.5, (dh - 0.015) * 0.5 + 0.008), walnut_carcass, bevel=0.002)
    leaf.parent = hinge_pivot

    for side in (-1, 1):
        rose = add_cylinder(f"DoorRose_{side}", 0.027, 0.008, (side * 0.027, -door_w + 0.095, 1.02), brass_mat, rot=(0.0, math.pi * 0.5, 0.0))
        rose.parent = hinge_pivot
        neck = add_cylinder(f"DoorNeck_{side}", 0.009, 0.042, (side * 0.046, -door_w + 0.095, 1.02), brass_mat, rot=(0.0, math.pi * 0.5, 0.0))
        neck.parent = hinge_pivot
        lever = add_box(f"DoorLever_{side}", (0.014, 0.125, 0.019), (side * 0.068, -door_w + 0.150, 1.02), brass_mat, bevel=0.003)
        lever.parent = hinge_pivot

    for hz in (0.34, 1.10, 1.88):
        hpin = add_cylinder(f"DoorHinge_{hz}", 0.009, 0.095, (wx - 0.005, dy1 - 0.005, hz), brass_mat, vertices=16)
        _ = hpin

    # Flush rocker light switch on latch side (y=0.70, z=1.06)
    add_box("LightSwitch_Plate", (0.010, 0.088, 0.088), (wx + 0.007, 0.70, 1.06), bronze_mat, bevel=0.002)
    add_box("LightSwitch_Rocker1", (0.012, 0.026, 0.046), (wx + 0.009, 0.684, 1.06), brass_mat, bevel=0.001)
    add_box("LightSwitch_Rocker2", (0.012, 0.026, 0.046), (wx + 0.009, 0.716, 1.06), brass_mat, bevel=0.001)


def build_exterior_balcony_and_horizon(deck_mat, bronze_mat, brass_mat, rubber_mat, rail_glass, plaster_ext, lawn_mat, hedge_mat, wall_ext):
    """Exterior balcony deck, clamping glass balustrade, overhang, distant horizon ground & foliage."""
    # Balcony wood deck extending cleanly past both window flanks (y=-2.42..0.02)
    add_box("BalconyDeck", (14.0, 2.48, 0.16), (0.0, -1.20, -0.092), deck_mat)
    add_box("BalconyFascia", (14.04, 0.08, 0.24), (0.0, -2.42, -0.08), bronze_mat)
    # Side wing privacy walls
    add_box("BalconyWing_W", (0.28, 2.60, 3.22), (-6.85, -1.16, 1.50), plaster_ext)
    add_box("BalconyWing_E", (0.28, 2.60, 3.22), (6.85, -1.16, 1.50), plaster_ext)
    # Architectural soffit ceiling overhang projecting south above sliding doors
    add_box("BalconyOverhang", (14.0, 1.75, 0.26), (0.0, -0.86, 3.17), plaster_ext)
    add_box("BalconyOverhangFascia", (14.04, 0.06, 0.28), (0.0, -1.73, 3.17), bronze_mat)

    # Frameless glass balustrade + clamping brass spigots w/ EPDM rubber gaskets
    ry = -2.32
    add_box("BalconyGlass", (13.4, 0.014, 1.06), (0.0, ry, 0.58), rail_glass)
    add_box("BalconyCapRail", (13.5, 0.044, 0.036), (0.0, ry, 1.12), bronze_mat, bevel=0.004)
    for sx in (-5.6, -3.4, -1.2, 1.2, 3.4, 5.6):
        add_glass_spigot(f"Spigot_{sx}", sx, ry, -0.012, brass_mat, rubber_mat)

    # Real GLB balcony plants (NEVER double-potted, scaled inside balustrade clearance!)
    import_glb("potted_palm.glb", 1.50, "z", loc=(-3.28, -1.62, -0.012), rot_z=0.42, label="balc_palm_w")
    import_glb("potted_palm.glb", 1.44, "z", loc=(3.32, -1.64, -0.012), rot_z=-1.15, label="balc_palm_e")
    import_glb("planter_black.glb", 0.62, "x", loc=(-1.78, -1.78, -0.012), rot_z=0.02, label="balc_planter_w")
    import_glb("planter_black.glb", 0.62, "x", loc=(1.86, -1.78, -0.012), rot_z=-0.03, label="balc_planter_e")

    # Vast ground plane (fixes black void below horizon in 360° pano!)
    bpy.ops.mesh.primitive_plane_add(size=600.0, location=(0.0, -40.0, -3.85))
    ground = bpy.context.active_object
    ground.name = "HorizonGround"
    ground.data.materials.append(lawn_mat)

    # Distant garden compound wall + minimal neighboring architectural villa silhouettes (clean, calm horizon!)
    add_box("CompoundWall", (110.0, 0.40, 2.2), (0.0, -28.0, -2.75), wall_ext)
    villa_specs = [
        (-28.0, -46.0, 14.0, 11.0, 5.2),
        (-6.0, -56.0, 16.0, 12.0, 4.6),
        (19.0, -49.0, 15.0, 11.0, 5.6),
        (42.0, -54.0, 14.0, 10.0, 4.9),
    ]
    for idx, (vx, vy, vw, vd, vh) in enumerate(villa_specs):
        add_box(f"NeighborVilla_{idx}", (vw, vd, vh), (vx, vy, -3.85 + vh * 0.5), wall_ext)
        add_box(f"NeighborFascia_{idx}", (vw + 0.6, vd + 0.6, 0.28), (vx, vy, -3.85 + vh + 0.10), bronze_mat)
    # Low continuous manicured hedge strip along compound wall
    add_box("CompoundHedge", (108.0, 1.4, 1.35), (0.0, -27.0, -1.42), hedge_mat, bevel=0.25)


def build_scene():
    clear_scene()
    scene = bpy.context.scene

    # Generate high-taste gallery canvas artwork PNG
    art_path = generate_artwork_png(os.path.join(OUT_DIR, "artwork_canvas.png"))

    # ---- Materials (reusing scanned CC0 Poly Haven maps from public/textures/) ----
    oak_mat = make_pbr_mat(
        "OakFloor", "oak_floor_color.jpg", "oak_floor_normal.jpg", "oak_floor_roughness.jpg",
        uv_scale=(7.5, 5.2), roughness=0.48, normal_strength=0.82, tint=(0.94, 0.88, 0.80),
    )
    plaster_n = make_pbr_mat(
        "PlasterNorth", "bedroom_plaster_color.jpg", "bedroom_plaster_normal.jpg", "bedroom_plaster_roughness.jpg",
        uv_scale=(2.4, 1.3), uv_offset=(0.11, 0.23), roughness=0.94, normal_strength=1.15, tint=(0.94, 0.89, 0.83),
    )
    plaster_alt = make_pbr_mat(
        "PlasterAlt", "bedroom_plaster_color.jpg", "bedroom_plaster_normal.jpg", "bedroom_plaster_roughness.jpg",
        uv_scale=(1.7, 1.25), uv_offset=(0.57, 0.41), roughness=0.95, normal_strength=1.08, tint=(0.92, 0.87, 0.81),
    )
    plaster_inner = make_pbr_mat(
        "PlasterWardrobeBack", "bedroom_plaster_color.jpg", "bedroom_plaster_normal.jpg", "bedroom_plaster_roughness.jpg",
        uv_scale=(1.4, 1.4), roughness=0.95, normal_strength=0.65, tint=(0.76, 0.71, 0.65),
    )
    plaster_ext = make_pbr_mat(
        "PlasterExt", "bedroom_plaster_color.jpg", "bedroom_plaster_normal.jpg", "bedroom_plaster_roughness.jpg",
        uv_scale=(3.2, 1.5), roughness=0.95, normal_strength=0.8, tint=(0.95, 0.92, 0.87),
    )
    ceil_mat = make_pbr_mat(
        "CeilingPlaster", "ceiling_plaster_color.jpg", "ceiling_plaster_normal.jpg", "ceiling_plaster_roughness.jpg",
        uv_scale=(2.8, 2.0), roughness=0.95, normal_strength=0.68, tint=(0.96, 0.93, 0.89),
    )
    deck_mat = make_pbr_mat(
        "BalconyDeck", "balcony_deck_color.jpg", "balcony_deck_normal.jpg", "balcony_deck_roughness.jpg",
        uv_scale=(6.2, 1.6), roughness=0.58, normal_strength=0.92, tint=(0.92, 0.84, 0.76),
    )
    bath_wall_mat = make_pbr_mat(
        "BathWallVest", "bath_wall_color.jpg", "bath_wall_normal.jpg", "bath_wall_roughness.jpg",
        uv_scale=(1.6, 1.8), roughness=0.72, normal_strength=0.85,
    )
    bath_floor_mat = make_pbr_mat(
        "BathFloorVest", "bath_floor_color.jpg", "bath_floor_normal.jpg", "bath_floor_roughness.jpg",
        uv_scale=(1.5, 1.5), roughness=0.65, normal_strength=0.85,
    )
    walnut_tones = [
        make_pbr_mat(
            f"Walnut_{i}", "walnut_wood_color.jpg", "walnut_wood_normal.jpg", "walnut_wood_roughness.jpg",
            uv_scale=(0.8, 2.0), uv_offset=(i * 0.19, i * 0.13),
            roughness=0.49 + i * 0.025, normal_strength=0.88, tint=t,
        )
        for i, t in enumerate([
            (0.95, 0.78, 0.62),
            (0.84, 0.68, 0.53),
            (0.76, 0.60, 0.46),
            (0.90, 0.73, 0.57),
            (0.68, 0.53, 0.40),
        ])
    ]
    walnut_carcass = make_pbr_mat(
        "WalnutCarcass", "walnut_wood_color.jpg", "walnut_wood_normal.jpg", "walnut_wood_roughness.jpg",
        uv_scale=(1.2, 1.8), roughness=0.52, normal_strength=0.82, tint=(0.76, 0.60, 0.46),
    )
    travertine_mat = make_pbr_mat(
        "HonedTravertine", "bath_wall_color.jpg", "bath_wall_normal.jpg", "bath_wall_roughness.jpg",
        uv_scale=(1.2, 0.6), roughness=0.38, normal_strength=0.45, tint=(1.02, 0.98, 0.92),
    )
    felt_mat = make_pbr_mat("AcousticFelt", base_color=(0.055, 0.05, 0.045, 1.0), roughness=0.98)
    rubber_mat = make_pbr_mat("EPDMRubber", base_color=(0.03, 0.03, 0.032, 1.0), roughness=0.88)
    bronze_mat = make_pbr_mat("Bronze", base_color=(0.045, 0.047, 0.052, 1.0), roughness=0.36, metallic=0.9)
    brass_mat = make_pbr_mat("Brass", base_color=(0.76, 0.60, 0.36, 1.0), roughness=0.28, metallic=0.94)
    mirror_mat = make_pbr_mat("SilverMirror", base_color=(0.94, 0.93, 0.90, 1.0), roughness=0.015, metallic=1.0)
    smoked_glass = make_pbr_mat("SmokedMirror", base_color=(0.24, 0.22, 0.20, 1.0), roughness=0.04, metallic=0.95)
    rail_glass = make_balustrade_glass_mat()
    sheer_mat = make_sheer_curtain_mat("SheerVoile", color=(0.96, 0.93, 0.87, 1.0), opacity=0.44, translucency=0.48)
    drape_mat = make_linen_drape_mat("LinenDrape", color=(0.78, 0.72, 0.64, 1.0))

    cove_led = make_emissive_mat("HeadboardLED", (1.0, 0.74, 0.42, 1.0), strength=3.4)
    shelf_led = make_emissive_mat("ShelfLED", (1.0, 0.78, 0.48, 1.0), strength=2.4)
    halo_led = make_emissive_mat("MirrorHaloLED", (1.0, 0.76, 0.46, 1.0), strength=2.8)

    lawn_mat = make_pbr_mat("HorizonLawn", base_color=(0.14, 0.18, 0.10, 1.0), roughness=0.96)
    hedge_mat = make_pbr_mat("HorizonHedge", base_color=(0.10, 0.15, 0.08, 1.0), roughness=0.92)
    wall_ext = make_pbr_mat("CompoundWallMat", base_color=(0.64, 0.59, 0.52, 1.0), roughness=0.94)

    # ---- Architectural Shell (7.36 m x 5.00 m x 3.04 m) ----
    W, D, H = 7.36, 5.0, 3.04
    add_box("Floor", (W + 0.4, D + 0.4, 0.12), (0, D * 0.5, -0.06), oak_mat)
    add_box("Ceiling", (W + 0.4, D + 0.4, 0.12), (0, D * 0.5, H + 0.06), ceil_mat)

    # North wavy limewash wall
    add_wavy_wall("NorthWall", W, H, (0, D, H * 0.5), (math.pi * 0.5, 0, math.pi), plaster_n, amp=0.0024)
    # East wavy plaster wall
    add_wavy_wall("EastWall", D, H, (W * 0.5, D * 0.5, H * 0.5), (math.pi * 0.5, 0, math.pi * 0.5), plaster_alt, subdiv_x=20, amp=0.0018)
    # West wall split cleanly around bathroom doorway (y=0.85..1.85, z=0..2.18) with tight overlaps
    add_box("WestWall_S", (0.14, 0.92, H), (-W * 0.5 - 0.07, 0.40, H * 0.5), plaster_alt)
    add_box("WestWall_N", (0.14, 3.22, H), (-W * 0.5 - 0.07, 3.45, H * 0.5), plaster_alt)
    add_box("WestWall_Top", (0.14, 1.10, H - 2.16), (-W * 0.5 - 0.07, 1.35, 2.16 + (H - 2.16) * 0.5), plaster_alt)
    add_wavy_wall("WestWall_N_Skin", 3.15, H, (-W * 0.5 + 0.001, 3.425, H * 0.5), (math.pi * 0.5, 0, -math.pi * 0.5), plaster_alt, subdiv_x=14, amp=0.0015)

    # South wall with floor-to-ceiling sliding glass opening (x=-3.28..+3.28, z=0.06..2.86)
    add_box("SouthWall_L", (0.42, 0.24, H), (-W * 0.5 + 0.2, 0.0, H * 0.5), plaster_alt)
    add_box("SouthWall_R", (0.42, 0.24, H), (W * 0.5 - 0.2, 0.0, H * 0.5), plaster_alt)
    add_box("SouthWall_Top", (W, 0.24, 0.20), (0, 0.0, H - 0.10), plaster_alt)
    add_box("WinSill", (6.6, 0.16, 0.058), (0, 0.0, 0.029), bronze_mat)
    add_box("WinHead", (6.6, 0.16, 0.06), (0, 0.0, 2.83), bronze_mat)
    for mx in (-3.26, -1.63, 0.0, 1.63, 3.26):
        add_box(f"Mullion_{mx}", (0.052, 0.12, 2.80), (mx, 0.0, 1.43), bronze_mat)
    # Subtle brushed-brass sliding door pulls on center & right glass door stiles
    for px in (-1.59, 0.04, 1.67):
        add_box(f"SliderPull_{px}", (0.016, 0.024, 0.34), (px, 0.068, 1.06), brass_mat, bevel=0.002)

    # Flush matte-bronze baseboards (broken cleanly around West doorway & wardrobe)
    add_box("Base_N", (W, 0.024, 0.088), (0, D - 0.012, 0.044), bronze_mat)
    add_box("Base_E", (0.024, D, 0.088), (W * 0.5 - 0.012, D * 0.5, 0.044), bronze_mat)
    add_box("Base_W_S", (0.024, 0.85, 0.088), (-W * 0.5 + 0.012, 0.425, 0.044), bronze_mat)
    add_box("Base_W_N", (0.024, 0.32, 0.088), (-W * 0.5 + 0.012, 4.84, 0.044), bronze_mat)

    # ---- Double-Track Pleated Sheer Linen Curtains (South Window) ----
    add_box("CurtainTrack_Outer", (6.62, 0.028, 0.022), (0.0, 0.25, 3.029), bronze_mat)
    add_box("CurtainTrack_Sheer", (6.62, 0.022, 0.020), (0.0, 0.145, 3.030), bronze_mat)
    add_pleated_curtain("Drape_L", -3.28, -2.32, 0.25, 0.018, 3.018, drape_mat, folds=7, depth=0.082)
    add_pleated_curtain("Drape_R", 2.32, 3.28, 0.25, 0.018, 3.018, drape_mat, folds=7, depth=0.082)
    add_pleated_curtain("Sheer_L", -3.12, -1.86, 0.145, 0.018, 3.018, sheer_mat, folds=10, depth=0.056)
    add_pleated_curtain("Sheer_R", 1.86, 3.12, 0.145, 0.018, 3.018, sheer_mat, folds=10, depth=0.056)

    # ---- 34-Slat Backlit Fluted Walnut Headboard Wall (§7 per-slat randomness) ----
    slat_x0, slat_x1 = -2.25, 1.75
    add_box("HeadboardFelt", (slat_x1 - slat_x0, 0.022, H - 0.20), ((slat_x0 + slat_x1) * 0.5, D - 0.018, (H - 0.20) * 0.5 + 0.10), felt_mat)
    add_box("HeadboardLED_L", (0.014, 0.016, H - 0.36), (slat_x0 - 0.008, D - 0.020, H * 0.5), cove_led)
    add_box("HeadboardLED_R", (0.014, 0.016, H - 0.36), (slat_x1 + 0.008, D - 0.020, H * 0.5), cove_led)
    add_box("HeadboardLED_T", (slat_x1 - slat_x0 + 0.02, 0.016, 0.014), ((slat_x0 + slat_x1) * 0.5, D - 0.020, H - 0.105), cove_led)

    n_slats = 34
    for i in range(n_slats):
        t = i / (n_slats - 1)
        sx = slat_x0 + 0.05 + t * (slat_x1 - slat_x0 - 0.10)
        depth_var = random.uniform(-0.0022, 0.0022)
        width_var = random.uniform(-0.0014, 0.0014)
        tilt_var = math.radians(random.uniform(-0.17, 0.17))
        add_box(
            f"Slat_{i:02d}",
            (0.058 + width_var, 0.044 + depth_var, H - 0.22),
            (sx, D - 0.045 - depth_var * 0.5, (H - 0.22) * 0.5 + 0.10),
            walnut_tones[i % len(walnut_tones)],
            rot=(0.0, tilt_var, 0.0),
            bevel=0.003,
        )

    # ---- Architectural Ceiling Fixtures (Sleek Linear Pendant + 4 Subtle Pinhole Bezels) ----
    pendant_led = make_emissive_mat("PendantLED", (1.0, 0.80, 0.54, 1.0), strength=1.6)
    add_linear_pendant("LinearPendant", -0.25, 2.95, H, 1.88, bronze_mat, brass_mat, pendant_led)
    for dx, dy in ((-2.15, 1.25), (2.15, 1.25), (-2.15, 3.85), (2.15, 3.85)):
        add_cylinder(f"Downlight_{dx}_{dy}", 0.046, 0.012, (dx, dy, H - 0.004), bronze_mat)
        add_cylinder(f"DownlightIn_{dx}_{dy}", 0.032, 0.014, (dx, dy, H - 0.005), felt_mat)

    # ---- Bed Zone (Rug properly framed inside room!) ----
    bed_cx, bed_cy = -0.25, 3.68
    import_glb(
        "bedroom_rug.glb",
        target_size=4.05,
        fit_axis="x",
        loc=(bed_cx, 3.12, 0.002),
        rot_z=0.0,
        auto_long_axis_x=True,
        label="bedroom_rug",
    )
    import_glb("master_bed.glb", target_size=2.42, fit_axis="x", loc=(bed_cx, bed_cy, 0.020), rot_z=0.0, label="master_bed")

    ns_l = import_glb("nightstand.glb", target_size=0.56, fit_axis="x", loc=(bed_cx - 1.56, 4.58, 0.020), rot_z=math.pi, label="nightstand_l")
    ns_r = import_glb("nightstand.glb", target_size=0.56, fit_axis="x", loc=(bed_cx + 1.56, 4.58, 0.020), rot_z=math.pi, label="nightstand_r")
    if ns_l:
        top_z = ns_l["top_z"]
        import_glb("bedside_lamp.glb", target_size=0.38, fit_axis="z", loc=(bed_cx - 1.62, 4.62, top_z), rot_z=0.1, emissive_boost=0.85, label="lamp_l")
        import_glb("alarm_clock.glb", target_size=0.13, fit_axis="x", loc=(bed_cx - 1.44, 4.48, top_z), rot_z=-0.22, hide_materials=["ground"], label="clock")
    if ns_r:
        top_z = ns_r["top_z"]
        import_glb("bedside_lamp.glb", target_size=0.38, fit_axis="z", loc=(bed_cx + 1.62, 4.62, top_z), rot_z=-0.15, emissive_boost=0.85, label="lamp_r")
        import_glb("bedside_books.glb", target_size=0.24, fit_axis="x", loc=(bed_cx + 1.46, 4.50, top_z), rot_z=0.24, label="books_ns")
        import_glb("scented_candle.glb", target_size=0.11, fit_axis="z", loc=(bed_cx + 1.54, 4.44, top_z), rot_z=0.3, label="candle_ns")

    # ---- West Wall: Doorway, Split AC & 4-Bay Bespoke Wardrobe ----
    build_west_doorway(walnut_carcass, bronze_mat, brass_mat, bath_wall_mat, bath_floor_mat, plaster_alt)
    import_glb(
        "split_ac.glb",
        target_size=1.02,
        fit_axis="y",
        loc=(-3.67, 1.35, 2.48),
        rot_z=math.pi * 0.5,
        align_min_x=-3.678,
        label="split_ac",
    )
    build_wardrobe(walnut_tones, walnut_carcass, bronze_mat, brass_mat, smoked_glass, plaster_inner, shelf_led)

    # ---- East Wall: Console, Backlit Mirror & Gallery Artwork ----
    build_east_wall_details(walnut_tones, walnut_carcass, travertine_mat, bronze_mat, brass_mat, mirror_mat, halo_led, art_path, plaster_alt)

    # ---- Reading Vignette (SE) & Sunlit Corner Plant (SW, clear of doorway!) ----
    import_glb("plant_monstera.glb", target_size=0.98, fit_axis="z", loc=(-3.12, 0.56, 0.0), rot_z=0.62, label="monstera")
    import_glb("reading_chair.glb", target_size=0.88, fit_axis="z", loc=(2.32, 1.38, 0.0), rot_z=-2.28, label="reading_chair")
    st = import_glb("side_table.glb", target_size=0.45, fit_axis="x", loc=(2.94, 1.88, 0.0), rot_z=0.2, label="side_table")
    if st:
        import_glb("bedside_books.glb", target_size=0.23, fit_axis="x", loc=(2.94, 1.88, st["top_z"]), rot_z=-0.55, label="books_st")
    import_glb("floor_lamp.glb", target_size=1.58, fit_axis="z", loc=(3.12, 0.96, 0.0), rot_z=-2.55, emissive_boost=0.55, label="floor_lamp")

    # ---- Exterior Balcony Deck, Glass Balustrade, Plants & Distant Horizon ----
    build_exterior_balcony_and_horizon(deck_mat, bronze_mat, brass_mat, rubber_mat, rail_glass, plaster_ext, lawn_mat, hedge_mat, wall_ext)

    # ---- §8 Lighting: ONLY Physical Nishita Sky + Sun pouring through real south window ----
    world = bpy.data.worlds.new("GoldenHourWorld")
    scene.world = world
    world.use_nodes = True
    wnt = world.node_tree
    wnt.nodes.clear()
    wout = wnt.nodes.new("ShaderNodeOutputWorld")
    bg = wnt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.72
    sky = wnt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_disc = True
    sky.sun_elevation = math.radians(17.5)
    sky.sun_rotation = math.radians(212.0)
    sky.air_density = 1.2
    sky.dust_density = 2.4
    sky.ozone_density = 1.0
    wnt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    wnt.links.new(bg.outputs["Background"], wout.inputs["Surface"])

    # ---- Cycles Engine Setup (auto CUDA GPU -> CPU fallback, AgX, OIDN denoiser) ----
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    device_used = "CPU"
    try:
        prefs.compute_device_type = "CUDA"
        prefs.get_devices()
        cuda_devs = [d for d in prefs.devices if d.type == "CUDA"]
        if cuda_devs:
            for d in prefs.devices:
                d.use = d.type == "CUDA"
            scene.cycles.device = "GPU"
            device_used = f"GPU CUDA ({cuda_devs[0].name})"
        else:
            scene.cycles.device = "CPU"
    except Exception as exc:
        print(f"[INFO] CUDA unavailable, using CPU: {exc}")
        scene.cycles.device = "CPU"

    print(f"[CYCLES] Device: {device_used}")
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 10

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.14

    # ---- Hero Perspective Camera (framing bed, wardrobe, doorway, curtains & golden light) ----
    cam_data = bpy.data.cameras.new("HeroCam")
    cam_data.lens = 22.0
    cam_obj = bpy.data.objects.new("HeroCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (2.82, 0.88, 1.54)
    target = Vector((-0.82, 3.45, 1.18))
    direction = target - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    # Save reusable .blend file for inspecting interactively later
    blend_path = os.path.join(OUT_DIR, "master_bedroom_test.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[SAVED] {blend_path}")

    # 1. Hero still render (1600x900, 144 samples)
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 144
    scene.render.image_settings.file_format = "PNG"
    hero_out = os.path.join(OUT_DIR, "master_bedroom_cycles.png")
    scene.render.filepath = hero_out
    print(f"[RENDERING] {hero_out} (1600x900 @ 144 spp)...")
    bpy.ops.render.render(write_still=True)

    # 2. §10 360° Equirectangular Panorama (3072x1536, 96 samples)
    pano_data = bpy.data.cameras.new("PanoCam")
    pano_data.type = "PANO"
    pano_data.panorama_type = "EQUIRECTANGULAR"
    pano_obj = bpy.data.objects.new("PanoCam", pano_data)
    bpy.context.collection.objects.link(pano_obj)
    pano_obj.location = (-0.25, 1.72, 1.58)
    pano_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    scene.camera = pano_obj
    scene.render.resolution_x = 3072
    scene.render.resolution_y = 1536
    scene.cycles.samples = 96
    scene.cycles.adaptive_threshold = 0.025
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    pano_out = os.path.join(OUT_DIR, "master_bedroom_cycles_360.jpg")
    scene.render.filepath = pano_out
    print(f"[RENDERING] {pano_out} (3072x1536 @ 96 spp)...")
    bpy.ops.render.render(write_still=True)
    print("[DONE] All renders saved in:", OUT_DIR)


if __name__ == "__main__":
    build_scene()
