"""Supplement the simulator's subset with Chinese glyphs used by this game.
Usage: python3 scripts/subset-wish-font.py /path/to/zh-cn.ttf
Requires fonttools and brotli. Source/provenance: public/assets/wish/SOURCES.md.
"""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
font = TTFont(sys.argv[1])
existing = TTFont(root / 'public/assets/wish/ui/optimized_zh_web.woff2').getBestCmap()
# Keep ASCII in the supplemental face too, so an explicit font preload always loads it.
needed = set(range(32, 127))
for source in (root / 'src').glob('*.ts'):
    needed.update(ord(c) for c in source.read_text() if 0x3000 <= ord(c) <= 0x9fff and ord(c) not in existing)
missing = needed - font.getBestCmap().keys()
if missing:
    raise ValueError('Source font missing: ' + ''.join(map(chr, sorted(missing))))
options = subset.Options()
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=needed)
subsetter.subset(font)
font.flavor = 'woff2'
target = root / 'public/assets/wish/ui/genshin-extra.woff2'
font.save(target)
print(f'{len(needed)} glyphs, {target.stat().st_size} bytes')
