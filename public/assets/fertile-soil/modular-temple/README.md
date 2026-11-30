# Modular Temple Pack — cloud temple scenery

Author: Keith at Fertile Soil Productions. License: CC0 1.0 Universal.
Source: https://fertile-soil-productions.itch.io/temple-modular-collection

Downloaded the free `modular_temple_collection.zip` from the author on 2026-11-09.
`source.zip` retains the original OBJ pieces used here and their original shared MTL.
The pack has no textures: its sandstone, trim and teal colors come from the MTL.

`temple-pavilion.glb`, `temple-colonnade.glb` and `temple-terrace.glb` are arrangements
of those authored modules at their original scale, converted to glTF. They are
local arrangements, not demo scenes supplied by the author. No primitive geometry
or replacement palette is introduced. Geometry is grouped by original material
for fewer draw calls, and the floor underside is anchored at y=0.

Rebuild with `scripts/build-modular-temple.py` and the original archive; install
`trimesh`, `numpy` and `pillow` in a separate Python environment first.
Runtime uses a uniform scale, preserving the modules' relative proportions.

Cloud contact: the buildings now rest on inverted, scaled `stone_largeC` rocks
from the existing CC0 Kenney Nature Kit, with `stone_tallC` underneath. The
original Quaternius cloud meshes overlap the rock underside and opposite edges.
Two shared-material planes per island use the existing Kenney `smoke_03.png`
texture for subtle edge mist. No animated fog or additional asset downloads are
required. The stone shelf slightly intersects the floor to avoid a visible gap.
