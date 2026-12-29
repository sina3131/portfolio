"""Turns the shapes in shape.py into public/space/people.bin, for the 3D of Face2face.

pip install numpy
python tools/people/make-people.py

For each of the two people: the number of points and of corners (Uint32), then for every point its place
(Int16, 1 is 10000), then its way out and how open to the light it is (4 x Int8), then the corners
(Uint16, three for each flat piece). Only the half where x is 0 or more is saved.
"""

from pathlib import Path

import numpy as np

from shape import person

OUT = Path(__file__).parents[2] / "public" / "space" / "people.bin"


def axis(start, end, fine):
    """Places along one line. They are close together inside "fine", and further apart outside."""
    (low, high), small, large = fine
    places = [start]
    while places[-1] < end:
        out = max(low - places[-1], places[-1] - high, 0)
        places.append(places[-1] + small + (large - small) * min(1, out / 0.35))
    return np.array(places)


def distance(points, is_woman):
    return person((points[..., 0], points[..., 1], points[..., 2]), is_woman)


def ways_out(points, is_woman, step=0.003):
    way = np.stack([distance(points + step * e, is_woman) - distance(points - step * e, is_woman) for e in np.eye(3)], -1)
    return way / np.linalg.norm(way, axis=-1, keepdims=True)


def make(is_woman):
    axes = [
        axis(-0.013, 1.7, ((0, 0.40), 0.026, 0.062)),
        axis(-2.3, 1.45, ((-0.95, 0.25), 0.026, 0.056)),
        axis(-1.65, 1.25, ((0.66, 1.2), 0.027, 0.062)),
    ]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    far = distance(grid, is_woman)
    inside = far < 0
    # Every little box that the surface goes through gets one point, in the middle of where it goes through.
    size = np.array(far.shape) - 1
    total, count = np.zeros((*size, 3)), np.zeros(size)
    quads = []
    for d in range(3):
        a = np.moveaxis(far, d, 0)
        g = np.moveaxis(grid, d, 0)
        crosses = np.moveaxis(inside, d, 0)[:-1] != np.moveaxis(inside, d, 0)[1:]
        i, j, k = np.nonzero(crosses)
        share = (a[i, j, k] / (a[i, j, k] - a[i + 1, j, k]))[:, None]
        place = g[i, j, k] * (1 - share) + g[i + 1, j, k] * share
        others = [e for e in range(3) if e != d]
        boxes = []
        for dj, dk in ((0, 0), (1, 0), (1, 1), (0, 1)):
            box = np.empty((len(i), 3), int)
            box[:, d], box[:, others[0]], box[:, others[1]] = i, j - dj, k - dk
            ok = ((box >= 0) & (box < size)).all(1)
            np.add.at(total, tuple(box[ok].T), place[ok])
            np.add.at(count, tuple(box[ok].T), 1)
            boxes.append(np.where(ok, np.ravel_multi_index(np.clip(box, 0, size - 1).T, size), -1))
        quad = np.stack(boxes, 1)
        turned = np.moveaxis(inside, d, 0)[i, j, k] ^ (d == 1)
        quad[~turned] = quad[~turned][:, ::-1]
        # The first row of points is left of the middle, and belongs to the other half.
        low = np.stack([i, j, k])
        x_at = {0: None, 1: low[1], 2: low[1]}[d]
        quads.append(quad[(quad >= 0).all(1) & (True if x_at is None else x_at > 0)])
    used = count > 0
    name = np.full(used.size, -1)
    name[used.ravel()] = np.arange(used.sum())
    points = total[used] / count[used][:, None]
    middle = np.nonzero(used)[0] == 0
    for _ in range(3):
        points -= 0.8 * distance(points, is_woman)[:, None] * ways_out(points, is_woman)
        points[middle, 0] = 0
    quads = name[np.concatenate(quads)]
    corners = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    ways = ways_out(points, is_woman, 0.006)
    # Hollows get less light: we walk out from the surface, and see if it is still close.
    open_ = np.ones(len(points))
    for step in (0.04, 0.1, 0.2, 0.36):
        open_ -= 0.32 * np.clip(1 - distance(points + ways * step, is_woman) / step, 0, 1)
    assert len(points) < 65536
    flat = np.concatenate([np.clip(ways, -1, 1), np.clip(open_, 0, 1)[:, None]], 1)
    print(len(points), "points,", len(corners), "pieces")
    return (
        np.array([len(points), corners.size], "<u4").tobytes()
        + np.round(points * 10000).astype("<i2").tobytes() + b"\0" * (len(points) * 6 % 4)
        + np.round(flat * 127).astype("i1").tobytes()
        + corners.astype("<u2").tobytes() + b"\0" * (corners.size * 2 % 4)
    )


OUT.write_bytes(make(False) + make(True))
print(OUT.stat().st_size // 1024, "kB")
