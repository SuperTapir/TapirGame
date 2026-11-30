# Skyboxes — Kenney

Source: https://kenney.nl/assets/skyboxes
Author-published mirror: https://opengameart.org/content/skyboxes-1
Archive: https://opengameart.org/sites/default/files/kenney_skyboxes.zip
Downloaded 2026-10-30. Version 1.0, CC0 (original License.txt retained).

Four original, unmodified panoramic PNGs: morning, day, night, alien.
The original space texture is not included because no current biome needs it.
Runtime integration: src/sky.ts blends these original panoramas on an inward-facing sphere. Forest/temple use morning, city uses night, heaven uses day, hell uses alien. Loading is included in World.ready; five-biome development rendering and transition/lifecycle checks passed on 2026-10-30. Production packaging remains pending.
