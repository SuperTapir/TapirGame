# Kenney Prototype Kit

Author: Kenney. License: CC0 (original `License.txt` retained).
Official: https://kenney.nl/assets/prototype-kit (Prototype Kit 1.0, 2024-08-28)

Unchanged GLBs from `Models/GLB format/`: `number-0` … `number-9`, `indicator-round-c`, `indicator-special-arrow`, sharing the original `Textures/colormap.png` (SHA-256 `0d4947d34ff32acf4a359c7f22ca784e057e7e72f622170a9a77b6fc88fdb70e`).

Usage (`src/prototype-markers.ts`):
- Fish pickups show a floating "+points" made of the 3D digits (the plus sign is two runtime boxes in the kit's green).
- The HUD score tally is rendered with the same digits, attached to the camera beside the trophy icon; changed digits bump on each gain.
- The results screen reuses the tally at a larger size, counting from zero to the settled score, with a brief flame build-up and landing pulse. The animated value never changes rewards or records; reduced motion shows the final score immediately.
- `indicator-round-c` replaces the old particle ring under the player; `indicator-special-arrow` bobs above the cat during the first seconds of each run.

Runtime rendering keeps the original textures, with emissive fill for readability. Markers use cloned meshes so their rendering groups are independent; the HUD tally renders after the GUI backdrop and is excluded from the scenery prepass. Reduced motion disables the bob, rotation and score bounce.
