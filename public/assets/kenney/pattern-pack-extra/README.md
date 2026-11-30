# Kenney Pattern Pack Extra

Source: https://kenney.nl/assets/pattern-pack-extra (official archive v1.1), CC0 — see `License.txt`.

- `pattern_016.png`: unchanged 256×256 tile from `PNG/Default/`.
- `pattern_016_ink.png` / `pattern_016_cream.png`: the same tile recoloured (black → opaque ink #29443d / cream #f4e9ce, white → transparent) so it can be tinted over the menus.

Used by `src/menu-pattern.ts`: a faint tiled backdrop on every `MenuPanel`, and a diagonal pattern curtain only when the whole menu opens or closes. Internal page changes, wish reveals/results and content refreshes do not restart it. Closing covers the menu in 180 ms, then fades out over 100 ms. Reduced motion keeps only the short fade.
