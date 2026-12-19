"""Create the installation zip from a fixed list of runtime files."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
meta = json.loads((root / 'plugin.json').read_text(encoding='utf-8'))
name = meta['name']
files = ['plugin.json', 'backend/main.lua', 'backend/transport.lua', '.millennium/Dist/index.js', '.millennium/Dist/webkit.js',
         'README.md', 'README.fr.md', 'THIRD_PARTY_NOTICES.txt']
dest = Path.cwd() / ('steamdb-price-millennium-' + meta['version'] + '.zip')
with ZipFile(dest, 'w', compression=ZIP_DEFLATED) as archive:
    for filename in files:
        archive.write(root / filename, name + '/' + filename)
with ZipFile(dest) as archive:
    assert archive.testzip() is None
    assert archive.namelist() == [name + '/' + filename for filename in files]
    for filename in files:
        assert archive.read(name + '/' + filename) == (root / filename).read_bytes()
print(dest)
