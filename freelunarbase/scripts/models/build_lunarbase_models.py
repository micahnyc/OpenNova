# Builds the lunar base module models from simple shapes and exports one .glb per module.
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background ^
#       --factory-startup --python freelunarbase/scripts/models/build_lunarbase_models.py
#
# Models are in metres, Z up, origin at the centre of the footprint on the ground. The
# glTF exporter turns Blender's Z up into glTF's Y up, which is the surface normal for
# OpenSpace's GlobeRotation, so the models stand upright on a globe.
#
# Writes freelunarbase/assets/models/<id>.glb and source/lunarbase_modules.blend, which can
# be opened and refined by hand. These are original placeholder designs (MIT).

import math
import os

import bpy

# The game folder (freelunarbase/), two levels up from this script.
GAME_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(GAME_ROOT, "assets", "models")
SOURCE_DIR = os.path.join(OUT_DIR, "source")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metallic=0.0, roughness=0.6):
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


def box(collection, mat, size, location, rotation=(0, 0, 0), bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, mat, collection, bevel=bevel)


def cylinder(collection, mat, radius, depth, location, rotation=(0, 0, 0), vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    return finish(bpy.context.active_object, mat, collection, bevel=0.03, smooth=True)


def dome(collection, mat, radius, height, location):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=48, ring_count=24, radius=radius, location=location
    )
    obj = bpy.context.active_object
    obj.scale = (1.0, 1.0, height / radius)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, mat, collection, smooth=True)


def palette():
    return {
        "white": material("Hull white", (0.82, 0.83, 0.85), roughness=0.5),
        "grey": material("Structure grey", (0.42, 0.44, 0.47), metallic=0.4, roughness=0.5),
        "dark": material("Footing dark", (0.16, 0.16, 0.17), roughness=0.8),
        "accent": material("Accent orange", (0.93, 0.45, 0.12), roughness=0.45),
        "panel": material("Solar cell", (0.05, 0.09, 0.22), metallic=0.3, roughness=0.25),
        "tank": material("Tank silver", (0.7, 0.72, 0.75), metallic=0.8, roughness=0.3),
    }


def build_habitat(col, m):
    cylinder(col, m["dark"], 4.4, 0.5, (0, 0, 0.25))
    cylinder(col, m["white"], 4.0, 4.0, (0, 0, 2.5))
    cylinder(col, m["accent"], 4.06, 0.4, (0, 0, 3.7))
    dome(col, m["white"], 4.0, 2.2, (0, 0, 4.5))
    # Airlock on the side.
    box(col, m["white"], (2.6, 2.4, 2.8), (4.8, 0, 1.9))
    box(col, m["accent"], (0.1, 1.4, 2.0), (6.12, 0, 1.6), bevel=0.02)


def build_solar_array(col, m):
    cylinder(col, m["dark"], 1.2, 0.3, (0, 0, 0.15))
    cylinder(col, m["grey"], 0.2, 3.2, (0, 0, 1.9))
    tilt = (math.radians(25), 0, 0)
    box(col, m["grey"], (12.3, 5.3, 0.12), (0, 0, 3.6), rotation=tilt, bevel=0.03)
    box(col, m["panel"], (12.0, 5.0, 0.1), (0, 0.02, 3.67), rotation=tilt, bevel=0.0)


def build_oxygen_plant(col, m):
    box(col, m["grey"], (9.0, 6.0, 3.0), (0, 0, 1.5), bevel=0.15)
    box(col, m["white"], (3.2, 3.2, 1.6), (-2.4, 0, 3.8), bevel=0.1)
    for y in (-1.5, 1.5):
        cylinder(col, m["tank"], 1.25, 4.0, (2.2, y, 5.0))
        dome(col, m["tank"], 1.25, 0.7, (2.2, y, 7.0))
        cylinder(col, m["accent"], 1.3, 0.35, (2.2, y, 5.6))
    # Pipe between the tanks and the processing unit.
    cylinder(col, m["grey"], 0.22, 4.4, (0.0, 0.0, 4.2), rotation=(0, math.radians(90), 0))


MODELS = {
    "habitat": build_habitat,
    "solar-array": build_solar_array,
    "oxygen-plant": build_oxygen_plant,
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
        export_yup=True,
    )


def main():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    reset_scene()
    m = palette()
    for index, (model_id, build) in enumerate(MODELS.items()):
        col = bpy.data.collections.new(model_id)
        bpy.context.scene.collection.children.link(col)
        build(col, m)
        export(col, os.path.join(OUT_DIR, f"{model_id}.glb"))
        # Spread the models out in the saved .blend so each can be seen; exports above
        # are already done with the origin at the footprint centre.
        for obj in col.objects:
            obj.location.x += index * 25.0
        print(f"Exported {model_id}")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SOURCE_DIR, "lunarbase_modules.blend"))


main()
