"""Build the CloudBase Event function zip; deploy its index.main entry on Node.js 20+."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path, help='destination .zip file')
args = parser.parse_args()
if args.output.suffix.lower() != '.zip':
    parser.error('output must be a .zip file')

here = Path(__file__).resolve().parent
with ZipFile(args.output, 'w', compression=ZIP_DEFLATED) as archive:
    archive.write(here / 'index.js', 'index.js')
    archive.write(here.parents[1] / 'pages' / '_worker.js', 'worker.mjs')
