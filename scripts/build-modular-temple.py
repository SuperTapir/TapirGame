"""Convert the CC0 Modular Temple OBJ kit into small, material-preserving scenery groups.

Usage: python scripts/build-modular-temple.py path/to/modular_temple_collection.zip
Requires trimesh, numpy and pillow. No runtime dependency is added to the game.
"""
from pathlib import Path
import hashlib
import io
import math
import sys
import tempfile
import zipfile
import numpy as np
import trimesh

OUT = Path(__file__).resolve().parents[1] / 'public/assets/fertile-soil/modular-temple'
ARCHIVE_SHA256 = '93abe0df8d11aa7d5d230817dbc9ab7aea543b1a27c5024389cb7bb90f8db85a'
archive = Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(archive).hexdigest() == ARCHIVE_SHA256, 'Unexpected source archive'
OUT.mkdir(parents=True, exist_ok=True)

with tempfile.TemporaryDirectory() as directory:
    with zipfile.ZipFile(io.BytesIO(archive)) as source:
        source.extractall(directory)
    root = Path(directory) / 'Modular Temple'
    sources = {}
    materials = {}
    parts = {}

    def add(name, x=0, y=0, z=0, angle=0):
        if name not in sources:
            sources[name] = trimesh.load(root / (name + '.obj'), force='scene', process=False)
        transform = trimesh.transformations.rotation_matrix(angle, [0, 1, 0])
        transform[:3, 3] = [x, y, z]
        for geometry in sources[name].geometry.values():
            mesh = geometry.copy()
            mesh.apply_transform(transform)
            material = geometry.visual.material
            materials[material.name] = material
            parts.setdefault(material.name, []).append(mesh)

    def floor(width, depth):
        for x in range(width):
            for z in range(depth):
                add('Floor_Normal_Square', x - (width - 1) / 2, 0, z - (depth - 1) / 2)

    def column(x, z):
        # The kit's pillar origin is offset by half a grid cell.
        add('Pillar_Large_Base', x + .5, 0, z - .5)
        add('Pillar_Large_Middle', x + .5, 1, z - .5)
        add('Pillar_Large_Top', x + .5, 2, z - .5)

    def save(name):
        scene = trimesh.Scene()
        for material_name, meshes in parts.items():
            mesh = trimesh.util.concatenate(meshes)
            material = materials[material_name].to_pbr()
            material.metallicFactor = 0
            mesh.visual = trimesh.visual.TextureVisuals(material=material)
            scene.add_geometry(mesh, geom_name=material_name, node_name=material_name)
        # Seat the authored floor underside on the cloud; preserve all relative geometry.
        scene.apply_translation([0, -scene.bounds[0, 1], 0])
        data = scene.export(file_type='glb')
        (OUT / (name + '.glb')).write_bytes(data)
        print(name, len(data), 'bytes', scene.bounds.round(3).tolist())
        assert np.isfinite(scene.bounds).all() and abs(scene.bounds[0, 1]) < 1e-6
        parts.clear()

    floor(4, 4)
    for i in range(4):
        add('Tower_Wall_Tall_Doorway', angle=i * math.pi / 2)
    add('Tower_Parapet_Braced_Crowned', y=2)
    save('temple-pavilion')

    floor(4, 6)
    for x in [-1.5, 1.5]:
        for z in [-2, 0, 2]:
            column(x, z)
        # Authored beam sections meet the pillar capitals at their original grid spacing.
        for z in [-1.5, -.5, .5, 1.5]:
            add('Pillar_Large_Beam_Top', x-.5, 2, z, math.pi / 2)
    for x in [-.5, .5]:
        add('Wall_Arch_Straight', x, 0, 2)
    save('temple-colonnade')

    floor(4, 4)
    for x in [-1.5, 1.5]:
        column(x, 1.5)
    for x in [-1, 0, 1]:
        add('Balcony_Railing_Straight', x, 0, 1.3)
    add('Prop_Flag_Sun', 0, 1.5, 1.3)
    add('Prop_Flag_Stand_Top', 0, 2.1, 1.3)
    add('Prop_Vase_2', -1, 0, -.7)
    add('Prop_Vase_3', 1, 0, -.7)
    save('temple-terrace')

    # Retain just the original editable pieces used by these groups and their shared MTL.
    with zipfile.ZipFile(OUT / 'source.zip', 'w', zipfile.ZIP_DEFLATED) as source:
        for name in sorted(sources):
            source.write(root / (name + '.obj'), name + '.obj')
        source.write(root / 'Materials_Modular_Temple.mtl', 'Materials_Modular_Temple.mtl')
