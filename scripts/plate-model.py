"""Export numerical geometry from the Cao et al. GPlates model (pygplates 1.1, Shapely 2.1)."""
import base64
import gzip
import json
from pathlib import Path
import sys

import pygplates as gp
from shapely import LineString

# Cao et al. (2024), https://zenodo.org/records/13628813 (CC BY 4.0).
# Pass the unpacked 1.8Ga_model_GSF directory. No model data is fetched at runtime.
folder = Path(sys.argv[1])
rotation = gp.RotationModel([str(f) for f in sorted(folder.glob("*_rotfile.rot"))])
topology = gp.TopologicalModel([str(f) for f in sorted(folder.glob("*.gpml"))], rotation)
continents = gp.FeatureCollection(str(folder / "shapes_continents.gpmlz"))
coasts = gp.FeatureCollection(str(folder / "shapes_coasts.gpmlz"))
wrapper = gp.DateLineWrapper()


def path(points, closed):
    # Units of 1/5 degree. Subdivide great circles before splitting at the dateline.
    raw = [(p.get_longitude(), p.get_latitude()) for p in points]
    if len(raw) < (3 if closed else 2):
        return []
    if closed:
        raw.append(raw[0])
    line = LineString(raw).simplify(.24, preserve_topology=False)
    if closed and (len(line.coords) < 4 or line.length < 1.6):
        return []
    result = []
    for lon, lat in line.coords:
        pt = [round(5*(180+lon)), round(5*(90-lat))]
        if pt != result[-2:]:
            result.extend(pt)
    if closed:
        result = result[:-2]
    return result if len(result) >= (6 if closed else 4) else []


def polygons(collection, age):
    reconstructed = []
    gp.reconstruct(collection, rotation, reconstructed, age)
    shapes = []
    for item in reconstructed:
        for poly in wrapper.wrap(item.get_reconstructed_geometry(), 1.5):
            ring = path(poly.get_exterior_points(), True)
            if ring:
                shapes.append(ring)
    return shapes


def frame(age):
    boundaries = [[], [], []]
    snapshot = topology.topological_snapshot(age)
    for section in snapshot.get_resolved_topological_sections():
        kind = str(section.get_feature().get_feature_type()).split(':')[-1]
        group = 0 if kind == 'SubductionZone' else 1 if kind in ('MidOceanRidge', 'ContinentalRift') else 2
        for segment in section.get_shared_sub_segments():
            for line in wrapper.wrap(segment.get_resolved_geometry(), 1.5):
                edge = path(line.get_points(), False)
                if edge:
                    boundaries[group].append(edge)
    layers = [polygons(continents, age), polygons(coasts, age), *boundaries]
    if not all(layers):
        raise ValueError(f'Empty layer at {age} Ma')
    data = json.dumps(layers, separators=(',', ':')).encode('ascii')
    return base64.b64encode(gzip.compress(data, compresslevel=6, mtime=0)).decode('ascii')


frames = []
for age in range(0, 1801, 10):
    frames.append(frame(age))
    if age % 100 == 0:
        print(age, len(frames[-1]), flush=True)
Path(__file__).resolve().parents[1].joinpath('src/data/plates.json').write_text(
    '[\n' + ',\n'.join(json.dumps(f) for f in frames) + '\n]\n', encoding='ascii', newline='\n'
)
