"""Build src/content/previews/georgia-counties.json from U.S. Census Bureau sources only.

Inputs (see docs/decisions/012-work-previews.md for how to fetch them):
  ga-b19013.dat   ACS 2024 5-year summary file, table B19013, header + Georgia county rows
  ga-b28002.dat   ACS 2024 5-year summary file, table B28002, header + Georgia county rows
  ga-counties.geojson   TIGERweb Generalized_ACS2024 State_County layer 11 (Counties 500K),
                        where STATE='13', outSR=4326

Usage: python3 -I scripts/build-georgia-preview.py <inputs dir> <out.json> [simplify px]
Standard library only.
"""
import csv
import json
import math
import sys

src, out = sys.argv[1], sys.argv[2]
EPS = float(sys.argv[3]) if len(sys.argv) > 3 else 1.1
W = 300.0  # viewBox width


def table(name):
    with open(f"{src}/{name}") as f:
        return {r["GEO_ID"][-5:]: r for r in csv.DictReader(f, delimiter="|")}


inc, bb = table("ga-b19013.dat"), table("ga-b28002.dat")
geo = json.load(open(f"{src}/ga-counties.geojson"))
features = sorted(geo["features"], key=lambda f: f["properties"]["GEOID"])


def rings(g):
    """Outer rings only; holes are invisible at this size."""
    if g["type"] == "Polygon":
        return [g["coordinates"][0]]
    return [p[0] for p in g["coordinates"]]


pts = [p for f in features for r in rings(f["geometry"]) for p in r]
minx, maxx = min(p[0] for p in pts), max(p[0] for p in pts)
miny, maxy = min(p[1] for p in pts), max(p[1] for p in pts)
k = math.cos(math.radians((miny + maxy) / 2))  # equirectangular, scaled at mid-latitude
s = W / ((maxx - minx) * k)
H = (maxy - miny) * s


def proj(p):
    return ((p[0] - minx) * k * s, (maxy - p[1]) * s)


def dp(line, eps):
    """Douglas-Peucker on an open polyline."""
    if len(line) < 3:
        return line
    (x1, y1), (x2, y2) = line[0], line[-1]
    dx, dy = x2 - x1, y2 - y1
    length = math.hypot(dx, dy) or 1e-9
    dmax, idx = 0.0, 0
    for i in range(1, len(line) - 1):
        d = abs(dy * line[i][0] - dx * line[i][1] + x2 * y1 - y2 * x1) / length
        if d > dmax:
            dmax, idx = d, i
    if dmax > eps:
        return dp(line[: idx + 1], eps)[:-1] + dp(line[idx:], eps)
    return [line[0], line[-1]]


counties = []
for f in features:
    gid = f["properties"]["GEOID"]
    d = ""
    for r in rings(f["geometry"]):
        ring = [proj(p) for p in r]
        # A closed ring starts and ends on the same point: split it at its farthest point first.
        far = max(range(len(ring)), key=lambda i: math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]))
        simple = dp(ring[: far + 1], EPS)[:-1] + dp(ring[far:], EPS)
        if len(simple) < 4:
            continue
        d += "M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in simple) + "Z"
    households = int(bb[gid]["B28002_E001"])
    counties.append({
        "geoid": gid,
        "name": f["properties"]["NAME"],
        "d": d,
        "income": int(inc[gid]["B19013_E001"]),
        "broadband": round(100 * int(bb[gid]["B28002_E004"]) / households, 1),
    })

assert len(counties) == 159 and all(c["d"] for c in counties), "expected 159 drawn counties"
income = [c["income"] for c in counties]
broadband = [c["broadband"] for c in counties]
doc = {
    "source": "U.S. Census Bureau. Values: American Community Survey 2020–2024 5-year estimates, county level: "
    "table B19013 (median household income) and table B28002 (broadband of any type ÷ all households), "
    "from the Bureau's 2024 5-year summary files. Outlines: TIGERweb Generalized_ACS2024 counties (500K), "
    "simplified for this preview. Built by scripts/build-georgia-preview.py.",
    "count": len(counties),
    "viewBox": f"0 0 {W:.0f} {math.ceil(H)}",
    "indicators": {
        "income": {"label": "Median household income", "min": min(income), "max": max(income),
                   "minText": f"${min(income):,}", "maxText": f"${max(income):,}"},
        "broadband": {"label": "Households with broadband", "min": min(broadband), "max": max(broadband),
                      "minText": f"{min(broadband)}%", "maxText": f"{max(broadband)}%"},
    },
    "counties": counties,
}
with open(out, "w") as f:
    json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
print(len(counties), "counties,", len(json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode()), "bytes, viewBox", doc["viewBox"])
