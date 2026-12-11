# Builds Free Star Trader's ship and station models from simple shapes and exports one
# .glb per model.
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background ^
#       --factory-startup --python freestartrader/scripts/models/build_models.py
#
# Models are in metres with Z up and the nose along +X, exported with Z up (not glTF's
# usual Y up): the backend places them on a zone's flight plane, whose normal is Z, and
# turns them about Z by the ship's heading.
#
# Writes freestartrader/assets/models/<id>.glb and source/startrader_models.blend.
# These are original placeholder designs (MIT).

import math
import os

import bpy

GAME_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(GAME_ROOT, "assets", "models")
SOURCE_DIR = os.path.join(OUT_DIR, "source")


def material(name, color, metallic=0.0, roughness=0.6, emission=None):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 3.0
    return mat


def finish(obj, mat, collection, bevel=0.0, smooth=False):
    obj.data.materials.append(mat)
    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    for c in obj.users_collection:
        c.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def box(col, mat, size, location, rotation=(0, 0, 0), bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, mat, col, bevel=bevel)


def cylinder(col, mat, radius, depth, location, rotation=(0, 0, 0), vertices=32, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    return finish(bpy.context.active_object, mat, col, bevel=0.02, smooth=smooth)


def cone(col, mat, radius, depth, location, rotation):
    bpy.ops.mesh.primitive_cone_add(
        vertices=32, radius1=radius, radius2=0.0, depth=depth, location=location, rotation=rotation
    )
    return finish(bpy.context.active_object, mat, col, smooth=True)


def torus(col, mat, major, minor, location):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=64, minor_segments=16, major_radius=major, minor_radius=minor,
        location=location,
    )
    return finish(bpy.context.active_object, mat, col, smooth=True)


def palette():
    return {
        "hull": material("Hull", (0.78, 0.8, 0.83), metallic=0.3, roughness=0.45),
        "dark": material("Dark panel", (0.12, 0.13, 0.15), metallic=0.5, roughness=0.5),
        "accent": material("Accent teal", (0.1, 0.62, 0.62), roughness=0.4),
        "glass": material("Canopy", (0.05, 0.12, 0.2), metallic=0.6, roughness=0.15),
        "engine": material("Engine glow", (0.3, 0.6, 1.0), emission=(0.35, 0.65, 1.0)),
        "panel": material("Solar cell", (0.05, 0.09, 0.22), metallic=0.3, roughness=0.25),
    }


# Nose along +X, Z up. About 18 m long.
def build_courier(col, m):
    box(col, m["hull"], (10.0, 4.0, 2.2), (0.0, 0.0, 0.0), bevel=0.4)
    cone(col, m["hull"], 2.0, 5.0, (7.4, 0.0, 0.0), (0, math.radians(90), 0))
    box(col, m["glass"], (2.6, 1.6, 0.6), (4.2, 0.0, 1.25), bevel=0.25)
    box(col, m["accent"], (6.0, 4.1, 0.3), (-0.5, 0.0, 0.6), bevel=0.05)
    # Wings with a slight sweep.
    for side in (-1, 1):
        box(col, m["dark"], (5.0, 4.5, 0.35), (-2.0, side * 4.0, -0.4),
            rotation=(0, 0, math.radians(side * -18)), bevel=0.1)
        cylinder(col, m["dark"], 0.9, 3.0, (-5.8, side * 1.4, 0.0), rotation=(0, math.radians(90), 0))
        cylinder(col, m["engine"], 0.7, 0.3, (-7.35, side * 1.4, 0.0), rotation=(0, math.radians(90), 0))
    # Cargo pod underneath.
    box(col, m["dark"], (6.0, 2.6, 1.4), (-1.0, 0.0, -1.6), bevel=0.2)


# A wheel station about 120 m across, spinning about Z, with a docking hub.
def build_station(col, m):
    torus(col, m["hull"], 55.0, 6.0, (0, 0, 0))
    cylinder(col, m["hull"], 10.0, 30.0, (0, 0, 0))
    cylinder(col, m["dark"], 12.0, 4.0, (0, 0, 0))
    cylinder(col, m["accent"], 6.0, 4.0, (0, 0, 17.0))
    for i in range(4):
        angle = i * math.pi / 2
        spoke = (math.cos(angle) * 30.0, math.sin(angle) * 30.0, 0.0)
        cylinder(col, m["dark"], 1.8, 48.0, spoke, rotation=(0, math.radians(90), angle), smooth=False)
    # Solar panels above and below the hub.
    for z in (-26.0, 26.0):
        box(col, m["panel"], (80.0, 14.0, 0.5), (0, 0, z), bevel=0.0)
        cylinder(col, m["dark"], 1.2, 12.0, (0, 0, z * 0.77))


MODELS = {
    "courier": build_courier,
    "station": build_station,
}


def export(collection, path):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in collection.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=False,
    )


def main():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = palette()
    for index, (model_id, build) in enumerate(MODELS.items()):
        col = bpy.data.collections.new(model_id)
        bpy.context.scene.collection.children.link(col)
        build(col, m)
        export(col, os.path.join(OUT_DIR, f"{model_id}.glb"))
        for obj in col.objects:
            obj.location.y += index * 200.0
        print(f"Exported {model_id}")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SOURCE_DIR, "startrader_models.blend"))


main()
