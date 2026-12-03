#!/bin/sh
# Cuts two fonts down to the characters the site draws with them. Run from the repository
# root after changing either source file; needs fonttools and brotli (pip install fonttools brotli).
# Every other face is served whole.
set -e
cd public/fonts

# The wordmark is the only text set in Et Book Bold, so the served file holds just its
# letters: 45 KB down to 3 KB, on every page.
pyftsubset "Et Book Bold Line Figures.woff" --text="sixeleven" \
  --layout-features='*' --legacy-kern --notdef-outline --name-IDs='*' \
  --flavor=woff2 --output-file=ETBook-Bold-Wordmark.woff2

# R Mono is only ever asked for Misc Symbols and Dingbats (the unicode-range in
# lib/fonts.ts), so the served file holds just those: 500 KB down to 35 KB.
pyftsubset RMono-Regular.woff2 --unicodes="U+2600-27BF" \
  --layout-features='*' --notdef-outline --name-IDs='*' \
  --flavor=woff2 --output-file=RMono-Symbols.woff2
