"""The shape of a head and shoulders, as a distance: below 0 is inside. It looks along the z axis.

The chin is at y = -1.1 and the top of the head at y = 1.2. Only one half is described, and the other
half is its mirror. Nobody was the model for it.
"""

import numpy as np


def near(a, b, soft):
    """The nearest of two shapes, and they melt together where they meet."""
    h = np.maximum(soft - np.abs(a - b), 0) / soft
    return np.minimum(a, b) - h * h * h * soft / 6


def cut(a, b, soft):
    return -near(-a, b, soft)


def ball(p, at, size, turn=0.0):
    """An egg. "turn" leans it forward, in radians."""
    x, y, z = p[0] - at[0], p[1] - at[1], p[2] - at[2]
    if turn:
        c, s = np.cos(turn), np.sin(turn)
        y, z = c * y + s * z, c * z - s * y
    a, b, c = size
    k0 = np.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2)
    k1 = np.sqrt((x / a**2) ** 2 + (y / b**2) ** 2 + (z / c**2) ** 2)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def stick(p, a, b, thick, thin=None):
    a, b = np.array(a, float), np.array(b, float)
    way = b - a
    t = sum((p[i] - a[i]) * way[i] for i in range(3)) / (way @ way)
    t = np.clip(t, 0, 1)
    far = np.sqrt(sum((p[i] - a[i] - way[i] * t) ** 2 for i in range(3)))
    return far - (thick + ((thin if thin is not None else thick) - thick) * t)


def person(p, is_woman=False):
    p = (np.abs(p[0]), p[1], p[2])
    x, y, z = p
    w = 1 if is_woman else 0
    # The skull and the face.
    d = ball(p, (0, 0.40, -0.14), (0.74, 0.78, 0.93))
    d = near(d, ball(p, (0, -0.12, 0.22), (0.62 - 0.03 * w, 0.80, 0.61)), 0.3)
    d = near(d, ball(p, (0, 0.42, 0.42), (0.52, 0.42, 0.40)), 0.25)
    # The jaw, from the ear to the chin.
    d = near(d, stick(p, (0.50 - 0.03 * w, -0.42, -0.02), (0.17, -0.90 + 0.03 * w, 0.56), 0.15 - 0.02 * w, 0.13 - 0.01 * w), 0.26)
    d = near(d, ball(p, (0, -0.93 + 0.03 * w, 0.66 - 0.02 * w), (0.19 - 0.03 * w, 0.14, 0.15)), 0.14)
    # Where the teeth are, and the cheeks.
    d = near(d, ball(p, (0, -0.53, 0.545), (0.34, 0.36, 0.315)), 0.2)
    d = near(d, ball(p, (0.27, -0.42, 0.36), (0.26, 0.38, 0.34)), 0.2)
    d = near(d, ball(p, (0.40, -0.12, 0.47), (0.18, 0.13, 0.20)), 0.2)
    # The brow, and the hollows of the eyes.
    d = near(d, stick(p, (0.13, 0.20, 0.77), (0.45, 0.20, 0.60), 0.085 - 0.03 * w, 0.06), 0.14)
    d = cut(d, ball(p, (0.27, 0.04, 0.93), (0.19, 0.12, 0.19)), 0.13)
    # The eye, with the lids almost closed.
    eye = ball(p, (0.285, 0.035, 0.625), (0.15, 0.135, 0.15))
    d = near(d, eye, 0.045)
    lid = np.sqrt((y - 0.012 + 0.25 * (x - 0.285) ** 2) ** 2 + np.maximum(0, np.abs(x - 0.285) - 0.12) ** 2)
    d = d + 0.016 * np.exp(-((lid / 0.011) ** 2)) * (z > 0.6)
    d = d - 0.012 * np.exp(-(((y - 0.045 + 0.25 * (x - 0.285) ** 2) / 0.018) ** 2)) * np.exp(-(((x - 0.285) / 0.11) ** 4)) * (z > 0.6)
    # The nose: the bridge, the tip and the wings.
    d = near(d, stick(p, (0, 0.16, 0.79), (0, -0.20, 0.955 - 0.02 * w), 0.055, 0.075), 0.15)
    d = near(d, ball(p, (0, -0.225 + 0.02 * w, 0.98 - 0.02 * w), (0.082, 0.076, 0.09)), 0.1)
    d = near(d, ball(p, (0.088, -0.255, 0.885), (0.052, 0.058, 0.09)), 0.075)
    d = cut(d, ball(p, (0.05, -0.318, 0.93), (0.026, 0.030, 0.045)), 0.03)
    # The small valley under the nose, and the lips.
    d = d + 0.014 * np.exp(-((x / 0.035) ** 2) - ((y + 0.40) / 0.06) ** 2) * (z > 0.7)
    full = 1 + 0.25 * w
    d = near(d, ball(p, (0.070, -0.500, 0.828), (0.140, 0.046 * full, 0.070)), 0.07)
    d = near(d, ball(p, (0, -0.595, 0.822), (0.165, 0.056 * full, 0.070)), 0.07)
    mouth = np.abs(y + 0.543 + 0.10 * x * x - 0.012 * np.exp(-((x / 0.05) ** 2)))
    d = d + 0.028 * np.exp(-((mouth / 0.013) ** 2)) * np.exp(-((x / 0.215) ** 8)) * (z > 0.6)
    d = d + 0.022 * np.exp(-((x / 0.16) ** 2) - ((y + 0.735) / 0.045) ** 2) * (z > 0.6)
    # The ear.
    ear = ball(p, (0.735, 0.0, -0.10), (0.055, 0.215, 0.135), -0.18)
    ear = cut(ear, ball(p, (0.80, 0.02, -0.08), (0.045, 0.145, 0.078), -0.18), 0.03)
    ear = near(ear, stick(p, (0.755, 0.10, -0.12), (0.755, -0.07, -0.13), 0.022), 0.03)
    ear = near(ear, ball(p, (0.725, -0.03, 0.02), (0.035, 0.05, 0.03)), 0.03)
    d = near(d, ear, 0.05)
    # The neck is short, so everything below the head moves up.
    p = (x, y - 0.42 * np.clip((-0.85 - y) / 0.75, 0, 1), z)
    # The neck, with the muscles that turn the head, and the shoulders.
    slim = 0.05 * w
    neck = stick(p, (0, -0.35, -0.22), (0, -1.75, -0.42), 0.44 - slim, 0.45 - slim)
    neck = near(neck, stick(p, (0.46, -0.45, -0.22), (0.10, -1.66, 0.00), 0.07 - slim / 2, 0.05), 0.24)
    if not is_woman:
        neck = near(neck, ball(p, (0, -1.22, 0.02), (0.07, 0.11, 0.09)), 0.1)
    d = near(d, neck, 0.16)
    wide = 1.0 - 0.13 * w
    body = stick(p, (0, -1.98, -0.38), (1.18 * wide, -2.18, -0.42), 0.36, 0.34 - 0.03 * w)
    body = near(body, ball(p, (0, -2.45, -0.30), (1.05 * wide, 0.75, 0.55)), 0.3)
    body = near(body, stick(p, (0.25, -1.25, -0.52), (0.95 * wide, -1.93, -0.46), 0.22 - slim, 0.18), 0.35)
    # The collarbones, and the hollow between them.
    body = near(body, stick(p, (0.10, -1.79, 0.08), (0.95 * wide, -1.78, -0.26), 0.03, 0.025), 0.2)
    body = cut(body, ball(p, (0, -1.70, 0.12), (0.09, 0.10, 0.09)), 0.12)
    d = near(d, body, 0.2)
    return hair(p, d, w)


def hair(p, d, w):
    x, y, z = p
    if w:
        # Combed back into a knot.
        cap = ball(p, (0, 0.44, -0.18), (0.80, 0.83, 0.96))
        front = z - (0.62 + 0.15 * (y - 0.75)) + 1.1 * np.maximum(0, 0.62 - y) ** 1.1 + 0.20 * x * x
        cap = -near(-cap, -(front * 0.62), 0.05)
        under = 0.62 * (-y - 0.42 + 0.55 * np.maximum(0, -z - 0.2))
        cap = -near(-cap, -under, 0.08)
        # Every hair runs to the knot.
        way = np.arctan2(x, y - 0.50 + 0.12 * z) * 23 + 1.2 * np.sin(z * 3 + 1)
        cap = cap + 0.010 * np.sin(way) + 0.005 * np.sin(way * 2.3 + 1)
        knot = ball(p, (0, 0.62, -1.20), (0.34, 0.33, 0.29))
        a = np.arctan2(y - 0.62, x) * 3 + np.sqrt((y - 0.62) ** 2 + x**2) * 26
        knot = knot + 0.014 * np.sin(a)
        cap = near(cap, knot, 0.06)
        ribbon = np.sqrt((np.sqrt((x) ** 2 + (y - 0.60) ** 2) - 0.23) ** 2 + (z + 0.985) ** 2) - 0.04
        return near(near(d, cap, 0.03), ribbon, 0.02)
    # Short on the sides, longer on the top.
    cap = ball(p, (0, 0.47, -0.17), (0.775, 0.83, 0.97))
    top = ball(p, (0, 0.86, 0.02), (0.60, 0.46, 0.80), -0.08)
    cap = near(cap, top, 0.18)
    front = z - (0.70 + 0.10 * (y - 0.8)) + 1.6 * np.maximum(0, 0.60 - y) ** 1.2 + 0.22 * x * x
    cap = -near(-cap, -(front * 0.55), 0.06)
    under = 0.62 * (-y - 0.40 + 0.5 * np.maximum(0, -z - 0.2))
    cap = -near(-cap, -under, 0.08)
    lift = np.clip((y - 0.45) / 0.5, 0, 1)
    way = np.arctan2(x, y - 0.15 + 0.15 * z) * 21 + 1.8 * np.sin(z * 3.2 + x * 2) + 0.7 * np.sin(z * 8 + 1)
    cap = cap + (0.004 + 0.016 * lift) * np.sin(way) + (0.003 + 0.007 * lift) * np.sin(way * 2.1 + z * 6)
    return near(d, cap, 0.03)
