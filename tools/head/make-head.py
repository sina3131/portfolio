"""
Makes the 3D head for the page about Alisina from one photo.

1. A model finds 478 points on the face, with how near each of them is.
2. The points become a smooth surface, straightened so that the head looks forward.
3. The light of the photo studio is taken out of the colours, so that the page can light the face itself.

Only what the photo shows is used. The cloth hood, which src/about/head.ts makes, covers the rest.

    pip install mediapipe matplotlib scipy pillow
    python make-head.py
"""

from pathlib import Path

import mediapipe as mp
import numpy as np
from matplotlib.path import Path as Path2D
from PIL import Image, ImageDraw, ImageFilter
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter

ROOT = Path(__file__).resolve().parents[2]
PHOTO = ROOT / "src/pictures/alisina-at-desk.jpg"
OUT = ROOT / "public/about"

# The square with the head, and the smaller part that becomes the picture on the face. In pixels.
HEAD = (740, 20, 520)
LEFT, TOP, WIDE, TALL = 828, 52, 248, 356
# The net of points on the straightened head: where it starts, and the pixels between two points.
NET_LEFT, NET_TOP, COLUMNS, ROWS, STEP = -102, 172, 103, 151, 2
RIM = 96
# The distance between the ears of a grown-up, in metres. A photo alone can't tell how big something is.
FACE_WIDTH = 0.146

PAIRS = [(234, 454), (33, 263), (61, 291), (127, 356), (93, 323), (133, 362), (58, 288), (162, 389), (70, 300), (172, 397)]
# The outline of the face, from the top of the forehead and clockwise as we see it.
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
EYES = {
    468: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246],
    473: [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466],
}
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]]


def find_points(photo):
    x, y, size = HEAD
    closer = np.array(photo.crop((x, y, x + size, y + size)).resize((size * 2, size * 2), Image.LANCZOS))
    with mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True, min_detection_confidence=0.3) as finder:
        found = finder.process(closer).multi_face_landmarks[0].landmark
    # x to the right, y up, z towards the camera.
    return np.array([[p.x * size + x, -(p.y * size + y), -p.z * size] for p in found])


def straighten(points):
    """The turn and the middle of the head. Both halves of a face tell where its own right and up are."""
    across = sum((points[b] - points[a]) / np.linalg.norm(points[b] - points[a]) for a, b in PAIRS)
    across /= np.linalg.norm(across)
    up = points[10] - points[152]
    up -= across * (up @ across)
    up /= np.linalg.norm(up)
    return np.array([across, up, np.cross(across, up)]), points[[234, 454]].mean(0)


def area(outline, grow=0.0):
    """How much of every pixel of the picture is inside an outline, from 0 to 1."""
    sheet = Image.new("L", (WIDE * 4, TALL * 4), 0)
    ImageDraw.Draw(sheet).polygon([((x - LEFT) * 4, (-y - TOP) * 4) for x, y in np.asarray(outline)[:, :2]], fill=255)
    inside = np.array(sheet.resize((WIDE, TALL), Image.BOX), float) / 255
    if not grow:
        return inside
    far = distance_transform_edt(inside < 0.5) - distance_transform_edt(inside >= 0.5)
    return np.clip(grow - far + 0.5, 0, 1)


def head_depth(x, y):
    """How near the round top of a head with hair is, in pixels of the photo."""
    return -14 + 121 * np.sqrt(np.clip(1 - (x / 104) ** 2 - ((y - 44) / 142) ** 2, 0.02, 1))


def main():
    photo = Image.open(PHOTO).convert("RGB")
    points = find_points(photo)
    turn, middle = straighten(points)
    metres = FACE_WIDTH / np.linalg.norm(points[454] - points[234])
    to_head = lambda p: (p - middle) @ turn.T
    face = to_head(points)

    # ---- The edge of the hood. It follows the outline of the face, a little inside, and shows some of the hair. ----
    ring = face[OVAL].copy()
    angle = np.arctan2(ring[:, 0], ring[:, 1])
    ring[:, :2] *= (1 - 0.06 * np.abs(np.sin(angle)))[:, None]
    ring[:, 1] += 54 * np.clip(np.cos(angle), 0, 1) ** 1.3 + 3 * np.clip(-np.cos(angle), 0, 1) ** 2
    # Hair on both sides of the head lies further back than the skin that the finder knows.
    raised = np.clip((ring[:, 1] - 90) / 70, 0, 1)
    ring[:, 2] += raised * (head_depth(ring[:, 0], ring[:, 1]) - ring[:, 2])
    closed = np.vstack([ring, ring[:1]])
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(closed, axis=0), axis=1))]
    ring = np.stack([np.interp(np.linspace(0, along[-1], RIM, endpoint=False), along, closed[:, i]) for i in range(3)], 1)
    # The cloth is the same on both sides, also where the face is not.
    mirrored = np.roll(ring[::-1], 1, axis=0) * [-1, 1, 1]
    ring = np.stack([gaussian_filter((ring + mirrored)[:, i] / 2, 2.5, mode="wrap") for i in range(3)], 1)

    # ---- The surface ----
    # Above the forehead the finder has no points. There, the hair follows the round top of a head.
    x, y = [one.ravel() for one in np.meshgrid(np.linspace(-92, 92, 13), np.linspace(128, 178, 5))]
    is_there = (x / 104) ** 2 + ((y - 44) / 142) ** 2 < 0.96
    known = np.vstack([face[:468], np.column_stack([x, y, head_depth(x, y)])[is_there]])
    # The outline of the face turns away from the front, so its points are less sure than the others.
    freedom = np.full(len(known), 5.0)
    freedom[468:] = 60
    freedom[np.hypot(known[:, 0] / 99, (known[:, 1] - 5) / 125) > 0.86] = 150
    surface = RBFInterpolator(known[:, :2], known[:, 2], smoothing=freedom, kernel="thin_plate_spline")
    lies = surface(ring[:, :2])
    ring[:, 2] = gaussian_filter((lies + np.roll(lies[::-1], 1)) / 2, 6, mode="wrap")
    # The points lie on a net in front of the straightened head, so both cheeks get the same number of them.
    spots = np.stack(np.meshgrid(NET_LEFT + np.arange(COLUMNS) * STEP, NET_TOP - np.arange(ROWS) * STEP), -1).astype(float)
    depth = surface(spots.reshape(-1, 2)).reshape(ROWS, COLUMNS)
    # The finder makes eyes flat. A real eye is a wet ball, a little behind its lids.
    for lids in EYES.values():
        inside = gaussian_filter(Path2D(face[lids, :2]).contains_points(spots.reshape(-1, 2)).reshape(depth.shape).astype(float), 0.7)
        at = face[lids].mean(0)
        away = np.hypot(spots[..., 0] - at[0], spots[..., 1] - at[1])
        depth += inside * (-1.6 + 3.2 * np.sqrt(np.clip(1 - (away / 17) ** 2, 0, 1)))

    # Points outside the hood are left out. A few more stay, because the edge of the cloth lies on top of them.
    outline = Path2D(ring[:, :2] * (1 + 5 / np.linalg.norm(ring[:, :2], axis=1, keepdims=True)))
    wanted = outline.contains_points(spots.reshape(-1, 2)).reshape(depth.shape)
    flat_ring = ring @ turn + middle

    # ---- The colours, without the light of the studio ----
    pixels = np.array(photo.crop((LEFT, TOP, LEFT + WIDE, TOP + TALL)), float) / 255
    linear = np.where(pixels <= 0.04045, pixels / 12.92, ((pixels + 0.055) / 1.055) ** 2.4)
    across, down = np.meshgrid(np.arange(WIDE) + LEFT + 0.5, -(np.arange(TALL) + TOP + 0.5))
    from_the_photo = RBFInterpolator(points[:468, :2], points[:468, 2], smoothing=30, kernel="thin_plate_spline")
    height = gaussian_filter(from_the_photo(np.column_stack([across.ravel(), down.ravel()])).reshape(TALL, WIDE), 7)
    normal = np.dstack([-np.gradient(height, axis=1), np.gradient(height, axis=0), np.ones_like(height)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    x, y, z = np.moveaxis(normal, 2, 0)
    # Nine soft patterns are enough to describe any soft light on a round thing.
    light = np.dstack([np.ones_like(x), x, y, z, x * y, x * z, y * z, x * x - y * y, 3 * z * z - 1])
    skin = area(points[OVAL], -5)
    for lids in EYES.values():
        skin = np.minimum(skin, 1 - area(points[lids], 3))
    for outline in [LIPS, *BROWS]:
        skin = np.minimum(skin, 1 - area(points[outline], 3))
    brightness = linear @ [0.2126, 0.7152, 0.0722]
    use = (skin > 0.9) & (brightness > 0.05)
    for _ in range(6):
        fit, *_ = np.linalg.lstsq(light[use], brightness[use], rcond=None)
        left = brightness - light @ fit
        use = (skin > 0.9) & (np.abs(left) < 2 * left[use].std())
    shade = np.clip((light @ fit) / np.median(brightness[use]), 0.72, 1.3)
    # Only the skin was measured, so the light goes back to normal outside of it.
    share = gaussian_filter(area(points[OVAL], -6), 7)
    print("studio light, darkest and brightest:", shade[use].min().round(2), shade[use].max().round(2))
    colour = linear / (1 + (shade - 1) * share * 0.75)[..., None]

    # Behind the edge of the head is a white wall. Colours from the inside are spread over it.
    wall = binary_dilation((brightness > 0.66) & (area(points[OVAL], -9) < 0.5), iterations=3)
    solid = np.where(wall, 0, area(flat_ring, 8))
    nearest = distance_transform_edt(solid < 0.9, return_distances=False, return_indices=True)
    spread = gaussian_filter(colour[nearest[0], nearest[1]], (1.5, 1.5, 0))
    colour = np.where((solid > 0.9)[..., None], colour, spread)

    screen = np.where(colour <= 0.0031308, colour * 12.92, 1.055 * np.clip(colour, 0, None) ** (1 / 2.4) - 0.055)
    picture = Image.fromarray((np.clip(screen, 0, 1) * 255).round().astype("uint8"))
    big = picture.resize((WIDE * 4, TALL * 4), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 60, 1))
    big.save(OUT / "alisina.webp", quality=90, method=6)
    big.resize((WIDE * 2, TALL * 2), Image.LANCZOS).save(OUT / "alisina-small.webp", quality=88, method=6)

    # ---- One small file: where a point of the head is on the photo, the edge of the hood, and the depth ----
    # The first two lines of the turn, backwards: from the head to across and down on the picture, from 0 to 1.
    size = np.array([WIDE, -TALL])
    to_photo = np.column_stack([turn.T[:2] / size[:, None] / metres, (middle[:2] - [LEFT, -TOP]) / size])
    heights = np.where(wanted, np.clip(np.round(depth * 100), -32767, 32767), -32768)
    with open(OUT / "alisina.bin", "wb") as file:
        file.write(to_photo.astype("<f4").tobytes())
        file.write((ring * metres * 100000).round().astype("<i2").tobytes())
        file.write(heights.astype("<i2").tobytes())
    print("grid", heights.shape, "points", int(wanted.sum()), "metres per pixel", metres.round(7))
    print("ring", (ring * metres).round(3)[::12].tolist())


main()
