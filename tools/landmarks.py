#!/usr/bin/env python3
"""Tall buildings for the simulator's real places, from open map data: src/sail/landmarks/<place>.json.

  python3 tools/landmarks.py FOLDER [place ...]

FOLDER holds extracts of the Overture Maps buildings theme (https://overturemaps.org, release 2026-12-16.0; its buildings
are OpenStreetMap's, with footprints from Microsoft and others where OpenStreetMap has none): <place>.b.pq, the buildings,
and <place>.part.pq, building parts, each a GeoParquet file of the 26 km square round the place with the columns names,
height, num_floors, geometry (and min_height for parts). Needs pyarrow and shapely. The famous ones, the bridges and the
lighthouses are not made here: they are written out by hand in src/sail/landmarks/sets.js.

Each file: { "at": [lat, lon], "blocks": [[height, from, x, z, x, z, ...]] }: an outline in metres east and south of
`at`, carried up from `from` metres above the ground to `height`. Only what stands LEAST metres high or more, the tallest MOST of them.
"""
import json
import math
import sys
from pathlib import Path

import pyarrow.parquet as pq
import shapely

# name: [latitude, longitude] of the middle, as PLACES in src/sail/terrain.js has it
PLACES = {
    'virgin': (18.43, -64.62), 'newport': (41.47, -71.36), 'annapolis': (38.95, -76.43), 'sf': (37.83, -122.43), 'seattle': (47.63, -122.42),
    'travis': (30.405, -97.915), 'solent': (50.78, -1.29), 'palma': (39.53, 2.63), 'hvar': (43.15, 16.42), 'cape': (-33.88, 18.4),
    'sydney': (-33.85, 151.25), 'whit': (-20.26, 148.92), 'auckland': (-36.83, 174.82),
}
LEAST, MOST, FLOOR = 28, 900, 3.5      # metres; how many; metres to a floor where only floors are given
HALF = 13200


def main(folder, names):
    out = Path(__file__).resolve().parent.parent / 'src/sail/landmarks'
    for name in names or PLACES:
        la, lo = PLACES[name]
        kx, kz = math.cos(math.radians(la)) * 111320, 110540
        local = lambda g: shapely.transform(g, lambda c: [[(x - lo) * kx, (la - y) * kz] for x, y in c])
        tall = lambda r: r.get('height') or (r.get('num_floors') or 0) * FLOOR
        parts = []
        if (Path(folder) / f'{name}.part.pq').exists():
            parts = [(local(shapely.from_wkb(r['geometry'])), tall(r), r.get('min_height') or 0) for r in pq.read_table(f'{folder}/{name}.part.pq').to_pylist()]
        tree = shapely.STRtree([p[0] for p in parts]) if parts else None
        rows = []
        for r in pq.read_table(f'{folder}/{name}.b.pq').to_pylist():
            g = local(shapely.from_wkb(r['geometry']))
            mine = [parts[i] for i in tree.query(g)] if tree else []
            mine = [p for p in mine if p[0].representative_point().within(g.buffer(2))]
            if mine:      # a building drawn part by part: the parts say more than its outline
                continue
            rows.append((g, tall(r), 0))
        rows += parts
        blocks = []
        for g, h, y0 in rows:
            if h < LEAST or h > 900 or y0 >= h:
                continue
            for poly in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
                if poly.geom_type != 'Polygon' or poly.area < 50:
                    continue
                c = poly.centroid
                if max(abs(c.x), abs(c.y)) > HALF:
                    continue
                s = poly.simplify(1.8)
                if s.geom_type != 'Polygon' or len(s.exterior.coords) > 40:
                    s = poly.simplify(4)
                if s.geom_type != 'Polygon' or s.is_empty or len(s.exterior.coords) < 4 or len(s.exterior.coords) > 60:
                    s = poly.minimum_rotated_rectangle
                xy = [round(v) for p in list(s.exterior.coords)[:-1] for v in p]
                blocks.append([round(h), round(y0), *xy])
        blocks.sort(key=lambda b: -b[0])
        blocks = blocks[:MOST]
        if not blocks:
            print(f'{name}: nothing {LEAST} m high')
            continue
        (out / f'{name}.json').write_text(json.dumps({'at': [la, lo], 'blocks': blocks}, separators=(',', ':')) + '\n')
        print(f'{name}: {len(blocks)} blocks, the tallest {blocks[0][0]} m, the lowest {blocks[-1][0]} m')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2:])
