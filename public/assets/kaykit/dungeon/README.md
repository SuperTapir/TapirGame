# KayKit Dungeon Remastered 1.0 — stone paving

Author: Kay Lousberg. License: CC0 (original LICENSE.txt retained).
Source: https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0
Pinned revision: b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07

Original GLB bytes retained, renamed from `.gltf.glb` to `.glb` for the shared asset loader. Original atlas is embedded in each GLB; no additional texture downloads or generated geometry. Runtime places four scaled tiles per 7×10 m segment. Walking surface is aligned using the original .05 m surface; authored loose rocks remain decorative shallow relief.

- `floor_tile_large.glb`: 28,100 bytes, SHA-256 `5b6bbbc683f6729d094732056f157a928435de97ec3cf94c341c7465907fe17b`. [Original](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/addons/kaykit_dungeon_remastered/Assets/gltf/floor_tile_large.gltf.glb).
- `floor_tile_large_rocks.glb`: 38,384 bytes, SHA-256 `fb06b1e9ca7a5d14f6757119490c4b3c077a30e31ef580da6925b6657f14c14d`. [Original](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/addons/kaykit_dungeon_remastered/Assets/gltf/floor_tile_large_rocks.gltf.glb).

Heaven paving: original `floor_tile_small.glb`, 20,740 bytes, SHA-256 `645f02c82d1fa15e3e1daa7892b70c8a9d44f44d0e520d76ae6afd08633c5b34`. [Original](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/addons/kaykit_dungeon_remastered/Assets/gltf/floor_tile_small.gltf.glb). Nine tiles per 7×10 m segment. Original embedded atlas retained; runtime PBR albedo multiplier (1.8, 1.75, 1.6) and roughness .85 give this separately loaded asset a pale warm finish without changing temple materials.

Hell paving: original `floor_tile_small_broken_A.glb`, 22,132 bytes, SHA-256 `d1acc3407f941623b3b01ec9a1751c36a5ca82bb14721fc8f28e5559317edad4`. [Original](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/addons/kaykit_dungeon_remastered/Assets/gltf/floor_tile_small_broken_A.gltf.glb). Runtime uses original embedded atlas with albedo multiplier (.65, .58, .55), roughness 1, and rotated placement. Nine tiles per segment, no gameplay holes or changed collision bounds.

Hell paving: original `floor_tile_small_broken_B.glb`, 21,608 bytes, SHA-256 `0ef8ee472371df027f7035726f913335f3d82df531004329f3c8bce77fcce1d5`. [Original](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/addons/kaykit_dungeon_remastered/Assets/gltf/floor_tile_small_broken_B.gltf.glb). Runtime uses original embedded atlas with albedo multiplier (.65, .58, .55), roughness 1, and rotated placement. Nine tiles per segment, no gameplay holes or changed collision bounds.
