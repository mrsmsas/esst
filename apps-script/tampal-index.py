#!/usr/bin/env python3
"""Tampal pembetulan v2.1 ke Index.html sedia ada (logo base64 tidak disentuh).
Guna:  python3 tampal-index.py Index.html   ->  menghasilkan Index.baru.html
"""
import sys, pathlib
here = pathlib.Path(__file__).parent
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'Index.html')
h = src.read_text(encoding='utf-8')
if 'v2.1 (pembetulan)' in h:
    sys.exit('Index.html ini sudah ditampal v2.1.')
enjin = (here / 'surat-engine.js').read_text(encoding='utf-8')
css = (here / 'surat-tambahan.css').read_text(encoding='utf-8')
a = h.find('<script>'); b = h.find('</script>', a)
if a < 0 or b < 0 or 'window.SURAT' not in h[a:b]:
    sys.exit('Blok <script> enjin surat (window.SURAT) tidak dijumpai.')
h = h[:a] + '<script>\n' + enjin + '\n' + h[b:]
c = h.find('</style>')
if c < 0: sys.exit('</style> tidak dijumpai.')
h = h[:c] + css + '\n' + h[c:]
out = src.with_name('Index.baru.html'); out.write_text(h, encoding='utf-8')
print('Siap ->', out, f'({len(h):,} aksara)')
