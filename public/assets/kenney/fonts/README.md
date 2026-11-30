# KenPixel Square

Kenney's [Fonts pack](https://kenney.nl/assets/kenney-fonts) is CC0. The source is `kenpixel_square.ttf` from [Kenney’s published archive](https://opengameart.org/sites/default/files/ken_fonts.zip). Its license is included here.

`kenpixel-square-hud.ttf` contains the original digit, Latin and symbol outlines used by the game. Subsetting also rebuilds the legacy character map so browsers can load it.

```sh
pyftsubset kenpixel_square.ttf --unicodes='U+0020-007E,U+00B7,U+00D7' --output-file=kenpixel-square-hud.ttf
```
