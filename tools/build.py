"""Package only the public, static site. No network or third-party modules."""
import hashlib
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
TARGET = DIST / 'site'
FILES = ['index.html', 'gpu-check.html', '404.html', 'robots.txt', 'sitemap.xml', 'site.webmanifest']
for folder in ('assets', 'portal', 'rail', 'ui'):
    for path in (ROOT / folder).iterdir():
        if path.suffix in {'.js', '.css', '.svg', '.woff2', '.webp', '.html'} or path.name in {'OFL.txt', 'THREE-LICENSE.txt', 'LFAI-MUSIC-LICENSE.txt', 'show.json'}:
            FILES.append(path.relative_to(ROOT).as_posix())

def build():
    DIST.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=DIST) as temp:
        stage = Path(temp) / 'site'
        archive = Path(temp) / 'mxcm-web.zip'
        with zipfile.ZipFile(archive, 'w') as bundle:
            for name in sorted(FILES):
                path = ROOT / name
                if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(ROOT):
                    raise ValueError(name)
                data = path.read_bytes()
                # GitHub Pages serves 404s under a repo prefix. The archive is served at /.
                if name == '404.html':
                    data = data.replace(b'/lfai-mxcm/', b'/')
                out = stage / name
                out.parent.mkdir(exist_ok=True, parents=True)
                out.write_bytes(data)
                info = zipfile.ZipInfo(name)
                info.external_attr = 0o100644 << 16
                bundle.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
        if TARGET.exists():
            if not (TARGET / 'gpu-check.html').is_file():
                raise ValueError('Unexpected dist/site contents')
            TARGET.rename(Path(temp) / 'previous')
        stage.rename(TARGET)
        archive.replace(DIST / archive.name)
    digest = hashlib.sha256((DIST / archive.name).read_bytes()).hexdigest()
    (DIST / 'SHA256SUMS').write_text(f'{digest}  {archive.name}\n')
    print(f'{len(FILES)} static files, {digest}  {archive.name}')

if __name__ == '__main__':
    build()
