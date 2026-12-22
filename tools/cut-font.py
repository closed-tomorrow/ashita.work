"""Cut the page's typeface down to the characters it uses.

    uv run --with fonttools --with brotli python tools/cut-font.py ZhuqueFangsong-Regular.ttf

Run it again whenever the words in public/index.html change.
"""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

public = Path(__file__).resolve().parent.parent / "public"
text = (public / "index.html").read_text(encoding="utf-8")
chars = "".join(sorted(set(text) | set(map(chr, range(32, 127))) | set("“”‘’—…·「」《》，。？！、\u3000")))
font = TTFont(sys.argv[1])
cmap = font.getBestCmap()
print("missing:", "".join(c for c in chars if ord(c) > 32 and ord(c) not in cmap) or "none")
options = subset.Options()
options.flavor = "woff2"
options.layout_features = ["*"]
cutter = subset.Subsetter(options)
cutter.populate(text=chars)
cutter.subset(font)
font.flavor = "woff2"
font.save(public / "book.woff2")
