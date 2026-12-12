# Converts one model folder in the shared asset folder to a single .glb, the one format
# the games use. Run it through common/scripts/convert-models.mjs (npm run convert-models),
# which finds Blender; directly it is:
#
#   blender --background --factory-startup --python common/scripts/models/convert_to_glb.py
#       -- <model folder> [--z-up] [--max-texture 2048]
#
# A model folder holds the model as downloaded, in any folder below it (FBX, OBJ, glTF,
# GLB, DAE, STL, PLY or .blend), and usually an "info" folder with its licence. The
# result goes to <model folder>/converted/<folder name>.glb, with its textures inside.
#
# Textures the model file doesn't connect itself are picked up from image files next to
# it, by the end of their name: _normal, _emit/_emission, _metallic_roughness (glTF's
# packing: roughness in green, metal in blue), or _metallic and _roughness separately.
# Any other single image is taken as the colour. Textures larger than --max-texture
# pixels are scaled down to keep the file small; 0 keeps them as they are.
#
# --jpeg stores the textures as JPEG, much smaller than PNG, for big models. Keyframe
# animation (parts that move, turn or scale) is kept; OpenSpace plays it with
# EnableAnimation. Skeletal animation isn't something OpenSpace can play.
#
# Models come out with Y up, as glTF expects. --z-up writes Z up instead, which is what
# Free Star Trader's ships and stations use. --turn <degrees> turns the model about
# Blender's up axis (Z) first, anticlockwise seen from above: 180 makes a nose that
# points along -X point along +X.

import argparse
import math
import os
import sys

import bpy
import mathutils
import numpy

ModelExtensions = [".fbx", ".gltf", ".glb", ".obj", ".dae", ".blend", ".stl", ".ply"]
ImageExtensions = [".png", ".jpg", ".jpeg", ".tga", ".tif", ".tiff", ".bmp", ".webp"]
# Image name endings, longest first so "_metallic_roughness" wins over "_roughness".
TextureRoles = [
    ("_metallic_roughness", "metallic_roughness"),
    ("_metallicroughness", "metallic_roughness"),
    ("_roughness", "roughness"),
    ("_metallic", "metallic"),
    ("_metalness", "metallic"),
    ("_normal", "normal"),
    ("_emission", "emission"),
    ("_emissive", "emission"),
    ("_emit", "emission"),
    ("_basecolor", "color"),
    ("_base_color", "color"),
    ("_albedo", "color"),
    ("_diffuse", "color"),
    ("_albedo", "color"),
    ("_color", "color"),
]


def norm(name):
    """A name compared loosely: "01 - Default" and "01_-_Default" both give "01_default"."""
    return "_".join(filter(None, "".join(c if c.isalnum() else " " for c in name.lower()).split()))


def textures_by_material(folder, materials):
    """
    Image files named after a material and a role, such as pist_albedo.jpg for the
    material "pist", anywhere in the model folder: {material name: {role: path}}.
    """
    keys = {norm(m.name): m.name for m in materials}
    found = {}
    for root, dirs, names in os.walk(folder):
        dirs[:] = [d for d in dirs if d.lower() != "converted"]
        for name in sorted(names):
            stem, ext = os.path.splitext(name)
            if ext.lower() not in ImageExtensions:
                continue
            n = norm(stem)
            for ending, role in TextureRoles:
                suffix = norm(ending)
                if n.endswith("_" + suffix) and n[: -len(suffix) - 1] in keys:
                    found.setdefault(keys[n[: -len(suffix) - 1]], {}).setdefault(role, os.path.join(root, name))
                    break
    return found


def fail(message):
    print(f"ERROR: {message}")
    sys.exit(1)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(prog="convert_to_glb.py")
    parser.add_argument("folder")
    parser.add_argument("--z-up", action="store_true")
    parser.add_argument("--max-texture", type=int, default=2048)
    parser.add_argument("--turn", type=float, default=0.0)
    parser.add_argument("--jpeg", action="store_true")
    return parser.parse_args(argv)


def find_source(folder):
    """The one model file in the folder, ignoring converted/."""
    found = []
    for root, dirs, files in os.walk(folder):
        dirs[:] = [d for d in dirs if d.lower() not in ("converted", "info")]
        for name in files:
            ext = os.path.splitext(name)[1].lower()
            if ext in ModelExtensions:
                found.append(os.path.join(root, name))
    if not found:
        fail(f"No model file ({', '.join(ModelExtensions)}) in {folder}")
    # Prefer the richest format when a download has several of the same model.
    found.sort(key=lambda f: ModelExtensions.index(os.path.splitext(f)[1].lower()))
    best = [f for f in found if os.path.splitext(f)[1].lower() == os.path.splitext(found[0])[1].lower()]
    if len(best) > 1:
        fail("More than one model file; keep one per folder:\n  " + "\n  ".join(best))
    return found[0]


def import_model(path):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".fbx":
        try:
            bpy.ops.import_scene.fbx(filepath=path)
        except RuntimeError as e:
            # Text (ASCII) FBX files need Blender's newer importer (4.5 and later).
            if "ASCII" not in str(e) or not hasattr(bpy.ops.wm, "fbx_import"):
                raise
            print("  Text FBX: using Blender's newer FBX importer")
            bpy.ops.wm.fbx_import(filepath=path)
    elif ext in (".gltf", ".glb"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=path)
    elif ext == ".dae":
        bpy.ops.wm.collada_import(filepath=path)
    elif ext == ".stl":
        bpy.ops.wm.stl_import(filepath=path)
    elif ext == ".ply":
        bpy.ops.wm.ply_import(filepath=path)
    elif ext == ".blend":
        bpy.ops.wm.open_mainfile(filepath=path)


def relink_missing_images(folder):
    """
    Points textures the model file names, but that aren't where it says (a path on the
    artist's computer, say), at the file of that name anywhere in the model folder.
    """
    files = {}
    for root, dirs, names in os.walk(folder):
        dirs[:] = [d for d in dirs if d.lower() != "converted"]
        for name in names:
            files.setdefault(name.lower(), os.path.join(root, name))
    found = missing = 0
    for image in bpy.data.images:
        if image.source != "FILE" or image.packed_file or image.has_data:
            continue
        match = files.get(os.path.basename(bpy.path.abspath(image.filepath)).lower())
        if match:
            image.filepath = match
            image.reload()
            found += 1
        else:
            missing += 1
    if found or missing:
        print(f"  Found {found} textures in the model folder" + (f"; {missing} missing" if missing else ""))


def side_textures(model_path):
    """Image files next to the model, by role."""
    folder = os.path.dirname(model_path)
    roles, unnamed = {}, []
    for name in sorted(os.listdir(folder)):
        stem, ext = os.path.splitext(name)
        if ext.lower() not in ImageExtensions:
            continue
        path = os.path.join(folder, name)
        for ending, role in TextureRoles:
            if stem.lower().endswith(ending):
                roles.setdefault(role, path)
                break
        else:
            unnamed.append(path)
    if "color" not in roles and len(unnamed) == 1:
        roles["color"] = unnamed[0]
    return roles


def image_node(tree, path, color):
    node = tree.nodes.new("ShaderNodeTexImage")
    node.image = bpy.data.images.load(path, check_existing=True)
    if not color:
        node.image.colorspace_settings.name = "Non-Color"
    return node


def add_side_textures(material, roles):
    """Connects textures from files to the sockets the model file left empty."""
    tree = material.node_tree
    bsdf = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        return []
    added = []
    links = tree.links
    if "color" in roles and not bsdf.inputs["Base Color"].is_linked:
        links.new(image_node(tree, roles["color"], True).outputs["Color"], bsdf.inputs["Base Color"])
        added.append("colour")
    if "normal" in roles and not bsdf.inputs["Normal"].is_linked:
        normal_map = tree.nodes.new("ShaderNodeNormalMap")
        links.new(image_node(tree, roles["normal"], False).outputs["Color"], normal_map.inputs["Color"])
        links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
        added.append("normal")
    if "emission" in roles and not bsdf.inputs["Emission Color"].is_linked:
        links.new(image_node(tree, roles["emission"], True).outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 1.0
        added.append("glow")
    metal_free = not bsdf.inputs["Metallic"].is_linked
    rough_free = not bsdf.inputs["Roughness"].is_linked
    if "metallic_roughness" in roles and metal_free and rough_free:
        # glTF's packing; the exporter recognises this arrangement and keeps it as is.
        split = tree.nodes.new("ShaderNodeSeparateColor")
        links.new(image_node(tree, roles["metallic_roughness"], False).outputs["Color"], split.inputs["Color"])
        links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
        links.new(split.outputs["Blue"], bsdf.inputs["Metallic"])
        added.append("metal and roughness")
    else:
        if "metallic" in roles and metal_free:
            links.new(image_node(tree, roles["metallic"], False).outputs["Color"], bsdf.inputs["Metallic"])
            added.append("metal")
        if "roughness" in roles and rough_free:
            links.new(image_node(tree, roles["roughness"], False).outputs["Color"], bsdf.inputs["Roughness"])
            added.append("roughness")
    return added


def drop_unused_alpha(material):
    """
    Unlinks an alpha that is (nearly) opaque everywhere, so the model isn't drawn as
    see-through. Baked textures often have a few see-through pixels along their seams.
    """
    tree = material.node_tree
    for link in list(tree.links):
        if link.to_socket.name != "Alpha" or link.to_node.type != "BSDF_PRINCIPLED":
            continue
        image = getattr(link.from_node, "image", None)
        if image is None or image.channels < 4 or not image.has_data:
            continue
        pixels = numpy.empty(len(image.pixels), dtype=numpy.float32)
        image.pixels.foreach_get(pixels)
        if (pixels[3::4] < 0.99).mean() < 0.01:
            tree.links.remove(link)
            print(f"  Made {material.name} opaque: its texture is solid almost everywhere")


def turn(degrees):
    """
    Turns the whole model about Z by putting it under a turned parent, which leaves any
    animation of its parts (keyed in their own parents' frames) working.
    """
    if not degrees:
        return
    tops = [o for o in bpy.data.objects if o.parent is None]
    pivot = bpy.data.objects.new("Turn", None)
    bpy.context.scene.collection.objects.link(pivot)
    pivot.rotation_euler[2] = math.radians(degrees)
    bpy.context.view_layer.update()
    for obj in tops:
        world = obj.matrix_world.copy()
        obj.parent = pivot
        obj.matrix_parent_inverse = mathutils.Matrix.Identity(4)
        obj.matrix_world = pivot.matrix_world @ world
    print(f"  Turned {degrees:g} degrees about Z")


def shrink_textures(limit):
    if limit <= 0:
        return
    for image in bpy.data.images:
        w, h = image.size
        if image.has_data and max(w, h) > limit:
            scale = limit / max(w, h)
            image.scale(max(1, round(w * scale)), max(1, round(h * scale)))
            print(f"  Texture {image.name}: {w}x{h} -> {image.size[0]}x{image.size[1]}")


def main():
    args = parse_args()
    folder = os.path.abspath(args.folder)
    if not os.path.isdir(folder):
        fail(f"Not a folder: {folder}")
    source = find_source(folder)
    print(f"Converting {source}")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    import_model(source)
    relink_missing_images(folder)

    roles = side_textures(source)
    materials = [m for m in bpy.data.materials if m.node_tree and m.users]
    named = textures_by_material(folder, materials)
    for material in materials:
        # Unnamed textures next to the file only make sense for a model with one material.
        found = named.get(material.name) or (roles if len(materials) == 1 else {})
        added = add_side_textures(material, found)
        if added:
            print(f"  {material.name}: added {', '.join(added)} textures from files")
        drop_unused_alpha(material)
    shrink_textures(args.max_texture)
    turn(args.turn)

    out_dir = os.path.join(folder, "converted")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, os.path.basename(folder.rstrip("\\/")) + ".glb")
    animated = [a.name for a in bpy.data.actions]
    if animated:
        print(f"  Keeping animation: {', '.join(animated)} (OpenSpace plays keyframe animation only)")
    if any(o.type == "ARMATURE" for o in bpy.data.objects):
        print("  Warning: the model has a skeleton; OpenSpace can't play skeletal animation")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_apply=True,
        export_yup=not args.z_up,
        export_animations=True,
        export_image_format="JPEG" if args.jpeg else "AUTO",
    )

    # The whole model's extent along each axis, as written (before --z-up's swap).
    corners = [o.matrix_world @ mathutils.Vector(c)
               for o in bpy.data.objects if o.type == "MESH" for c in o.bound_box]
    size = [max((c[i] for c in corners), default=0) - min((c[i] for c in corners), default=0)
            for i in range(3)]
    print(f"Wrote {out} ({os.path.getsize(out) / 1e6:.1f} MB)")
    print(f"  Size in Blender (X, Y, Z): {size[0]:.2f} x {size[1]:.2f} x {size[2]:.2f} m")


main()
