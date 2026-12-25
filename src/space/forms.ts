/**
 * The shapes in the 3D space, as lists of small marks. No drawing happens here.
 * Every shape is about 1.2 in radius. A "hot" mark is red: the thing that we were looking for.
 */
export type Mark = [x: number, y: number, z: number, hot?: boolean];

const TURN = Math.PI * 2;
/** The angle between two seeds in a sunflower. It spreads marks evenly. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Chance that is the same every time, so that a shape never changes between two visits. */
function createChance(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const times = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));

/** Marks spread evenly over a ball. */
const ball = (count: number, radius: number): Mark[] =>
  times(count, (i) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const wide = Math.sqrt(1 - y * y);
    return [Math.cos(i * GOLDEN) * wide * radius, y * radius, Math.sin(i * GOLDEN) * wide * radius];
  });

/** A flat grid of marks, for sheets and screens. */
const sheet = (columns: number, rows: number, width: number, height: number): [number, number][] =>
  times(columns * rows, (i) => [
    (((i % columns) + 0.5) / columns - 0.5) * width,
    ((Math.floor(i / columns) + 0.5) / rows - 0.5) * height,
  ]);

const moveBy = (marks: Mark[], dx: number, dy: number, dz: number): Mark[] =>
  marks.map(([x, y, z, hot]) => [x + dx, y + dy, z + dz, hot]);

const line = (count: number, from: Mark, to: Mark, hot = false): Mark[] =>
  times(count, (i) => {
    const share = i / Math.max(1, count - 1);
    return [
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share,
      from[2] + (to[2] - from[2]) * share,
      hot,
    ];
  });

/** Head, neck and shoulders. "look" is 1 or -1: the way the nose points. */
function person(count: number, size: number, look: number, hot = false): Mark[] {
  const head = ball(Math.round(count * 0.45), 1).map(([x, y, z]): Mark => {
    const isFront = x * look > 0.3;
    const nose = isFront ? 0.13 * Math.exp(-((y + 0.12) ** 2 * 22 + z ** 2 * 30)) : 0;
    const chin = isFront ? 0.05 * Math.exp(-((y + 0.8) ** 2 * 14 + z ** 2 * 8)) : 0;
    // A head is narrower at the jaw than at the top.
    const jaw = y < 0 ? 1 + y * 0.28 : 1;
    return [(x * 0.33 * jaw + (nose + chin) * look) * size, (y * 0.42 + 0.5) * size, z * 0.29 * jaw * size, hot];
  });
  const neck = times(Math.round(count * 0.1), (i): Mark => {
    const angle = i * GOLDEN;
    return [
      (Math.cos(angle) * 0.14 - 0.04 * look) * size,
      (0.16 - (i / (count * 0.1)) * 0.24) * size,
      Math.sin(angle) * 0.14 * size,
      hot,
    ];
  });
  // From the neck the shoulders fall in a soft curve.
  const shoulders = times(Math.round(count * 0.5), (i): Mark => {
    const share = Math.sqrt((i + 0.5) / (count * 0.5));
    const angle = i * GOLDEN;
    const fall = share < 0.72 ? 0.2 * (share / 0.72) ** 2.2 : 0.2 + ((share - 0.72) / 0.28) * 0.62;
    const wide = Math.min(1, 0.14 + (share / 0.72) * 0.86);
    return [(Math.cos(angle) * 0.34 * wide - 0.05 * look) * size, (-0.07 - fall) * size, Math.sin(angle) * 0.72 * wide * size, hot];
  });
  return [...head, ...neck, ...shoulders];
}

const makers = {
  /** Eggsplain: a shell of light, and something precious that stays inside. */
  egg: () => [
    ...ball(3600, 1).map(([x, y, z]): Mark => {
      const wide = 0.92 * (1 - 0.2 * y);
      return [x * wide, y * 1.24, z * wide];
    }),
    ...ball(420, 0.3).map(([x, y, z]): Mark => [x, y - 0.12, z, true]),
  ],

  /** Substorm: a storm seen from above, with a calm eye. */
  storm: () => {
    const chance = createChance(7);
    const arms = times(4800, (i): Mark => {
      const far = 0.3 + 1.2 * chance() ** 0.75;
      const arm = (i % 4) * (TURN / 4);
      const spread = (chance() - 0.5) * (0.95 - far * 0.3);
      const angle = arm + Math.log(far * 5) * 1.75 + spread;
      const up = 0.62 * Math.exp(-far * 1.9) + (chance() - 0.5) * 0.24 * (1.6 - far);
      return [Math.cos(angle) * far, up - 0.12, Math.sin(angle) * far];
    });
    return [...arms, ...moveBy(ball(260, 0.13), 0, 0.2, 0).map(([x, y, z]): Mark => [x, y, z, true])];
  },

  /** Face2face: two people, and the words between them. */
  faces: () => [
    ...moveBy(person(2600, 1.25, 1), -0.82, 0, 0),
    ...moveBy(person(2600, 1.25, -1), 0.82, 0, 0),
    ...times(3, (row) =>
      times(26, (i): Mark => {
        const share = i / 25;
        return [(share - 0.5) * 0.5, 0.5 + (row - 1) * 0.12 + 0.05 * Math.sin(share * Math.PI) * (row - 1), 0, true];
      }),
    ).flat(),
  ],

  /** Ad spaces on a curved wall. One fits. */
  panels: () =>
    times(12, (i) => {
      const column = (i % 4) - 1.5;
      const row = Math.floor(i / 4) - 1;
      const isHot = i === 6;
      const angle = column * 0.46;
      return sheet(17, 13, 0.56, 0.48).map(([x, y]): Mark => {
        const isEdge = Math.abs(x) > 0.25 || Math.abs(y) > 0.21;
        const radius = 1.45 - (isHot ? 0.22 : 0) - (isEdge ? 0 : 0.03);
        const at = angle + x / 1.45;
        return [Math.sin(at) * radius, row * 0.62 + y, Math.cos(at) * radius - 1.05, isHot];
      });
    }).flat(),

  /** A band that goes around and comes back, like the ribbon on the front page. */
  loop: () =>
    times(260 * 11, (i): Mark => {
      const around = (Math.floor(i / 11) / 260) * TURN;
      const across = ((i % 11) / 10 - 0.5) * 0.62;
      const radius = 0.95 + across * Math.cos(around * 1.5);
      return [
        radius * Math.cos(around),
        radius * Math.sin(around),
        across * Math.sin(around * 1.5) * 1.3,
        around > 0.5 && around < 0.86,
      ];
    }),

  /** Round parts on their way through a check. One has a scratch. */
  parts: () =>
    times(15, (i) => {
      const x = ((i % 5) - 2) * 0.52;
      const z = (Math.floor(i / 5) - 1) * 0.54;
      const isBad = i === 7;
      return times(210, (j): Mark => {
        const layer = j % 3;
        const far = 0.22 * Math.sqrt(((j / 3) % 70) / 70 + 0.06);
        const angle = Math.floor(j / 3) * GOLDEN;
        const [dx, dz] = [Math.cos(angle) * far, Math.sin(angle) * far];
        if (far < 0.09) return [x + Math.cos(angle) * 0.09, layer * 0.07, z + Math.sin(angle) * 0.09, false];
        return [x + dx, layer * 0.07 + (isBad ? 0.34 : 0), z + dz, isBad && Math.abs(dx - dz * 0.7) < 0.06];
      });
    })
      .flat()
      .concat(sheet(70, 3, 2.7, 1.62).map(([x, z]): Mark => [x, -0.09, z])),

  /** A few pages of text. The red words are the sensitive ones. */
  page: () => {
    const chance = createChance(21);
    return times(3, (layer) =>
      times(17, (row) => {
        const marks: Mark[] = [];
        let column = 0;
        const end = row % 6 === 5 ? 24 : 46;
        while (column < end) {
          const length = 3 + Math.floor(chance() * 7);
          const isHot = layer === 0 && row > 1 && chance() < 0.13;
          for (let i = column; i < Math.min(end, column + length); i++) {
            for (const half of [0, 1]) {
              marks.push([(i / 46 - 0.5) * 1.55, 1.05 - row * 0.13 - half * 0.035, -layer * 0.28 + (isHot ? 0.1 : 0), isHot]);
            }
          }
          column += length + 2;
        }
        return marks;
      }).flat(),
    ).flat();
  },

  /** People on one side, jobs on the other. One pair fits. */
  match: () => {
    const chance = createChance(5);
    const side = (x: number) =>
      times(16, (): Mark => {
        const [angle, far] = [chance() * TURN, Math.sqrt(chance()) * 0.95];
        return [x + (chance() - 0.5) * 0.4, Math.cos(angle) * far, Math.sin(angle) * far];
      });
    const [people, jobs] = [side(-0.95), side(0.95)];
    return [
      ...people.flatMap(([x, y, z], i) => ball(70, 0.1).map((m): Mark => [m[0] + x, m[1] + y, m[2] + z, i === 3])),
      ...jobs.flatMap(([x, y, z], i) =>
        times(70, (j): Mark => [x + ((j % 5) / 4 - 0.5) * 0.17, y + (Math.floor((j % 25) / 5) / 4 - 0.5) * 0.17, z + (Math.floor(j / 25) / 2 - 0.5) * 0.17, i === 8]),
      ),
      ...people.flatMap((from, i) => [1, 5].flatMap((step) => line(22, from, jobs[(i * step + step) % 16]))),
      ...line(90, people[3], jobs[8], true),
    ];
  },

  /** A database: round layers, and one row that lights up. */
  database: () =>
    times(5, (layer) => {
      const y = (layer - 2) * 0.46;
      const rim = times(3, (ring) =>
        times(150, (i): Mark => [Math.cos((i / 150) * TURN) * 0.92, y + ring * 0.12, Math.sin((i / 150) * TURN) * 0.92, layer === 3 && i > 16 && i < 58]),
      ).flat();
      const top = times(230, (i): Mark => {
        const far = 0.88 * Math.sqrt(i / 230);
        return [Math.cos(i * GOLDEN) * far, y + 0.25, Math.sin(i * GOLDEN) * far];
      });
      return [...rim, ...top];
    }).flat(),

  /** The layers of a model. Only a few connections are trained. */
  layers: () => {
    const sizes = [4, 6, 6, 3];
    const nodes = sizes.map((count, layer) =>
      times(count, (i): Mark => {
        const angle = (i / count) * TURN + layer * 0.5;
        return [(layer - 1.5) * 0.78, Math.cos(angle) * 0.72, Math.sin(angle) * 0.72];
      }),
    );
    return [
      ...nodes.flat().flatMap(([x, y, z]) => moveBy(ball(80, 0.12), x, y, z)),
      ...nodes.slice(0, -1).flatMap((from, layer) =>
        from.flatMap((a, i) =>
          nodes[layer + 1].flatMap((b, j) => line(24, a, b, (i * 5 + j * 3 + layer) % 11 === 0)),
        ),
      ),
    ];
  },

  /** A voice that goes around. The loud moment is red. */
  voice: () =>
    times(180, (i) => {
      const angle = (i / 180) * TURN;
      const isLoud = Math.abs(i - 48) < 7;
      const high =
        0.07 + 0.24 * Math.abs(Math.sin(i * 0.31) * Math.sin(i * 0.073)) + (isLoud ? 0.5 * Math.exp(-((i - 48) ** 2) / 18) : 0);
      return times(15, (j): Mark => {
        const y = (j / 14 - 0.5) * 2 * high;
        return [Math.cos(angle) * 1.12, y * 1.5, Math.sin(angle) * 1.12, isLoud];
      });
    }).flat(),

  /** Exactly 1,000 marks in a rising spiral. */
  sales: () =>
    times(1000, (i): Mark => {
      const share = i / 999;
      const angle = share * TURN * 9;
      const radius = 1.15 - share * 0.85;
      return [Math.cos(angle) * radius, share * 2.1 - 1, Math.sin(angle) * radius, i === 999];
    }),

  /** 119 bars, one for each day. */
  days: () =>
    times(119, (i) => {
      const angle = (i / 119) * TURN * 2;
      const radius = 0.55 + (i / 118) * 0.65;
      const high = 0.3 + (i / 118) * 0.75;
      return times(14, (j): Mark => [
        Math.cos(angle) * radius,
        (j / 13) * high - 0.55,
        Math.sin(angle) * radius,
        i === 118,
      ]);
    }).flat(),

  /** A small team in a half circle, and the coach in front. */
  team: () => [
    ...times(5, (i) => {
      const angle = Math.PI * (0.12 + (i / 4) * 0.76);
      return moveBy(person(620, 0.62, i < 2 ? -1 : 1), Math.cos(angle) * 1.15, 0.05, -Math.sin(angle) * 0.75 + 0.1);
    }).flat(),
    ...moveBy(person(720, 0.7, 1, true), 0, 0, 0.62),
  ],
} satisfies Record<string, () => Mark[]>;

export type FormName = keyof typeof makers;
export const formNames = Object.keys(makers) as FormName[];
export const createForm = (name: FormName): Mark[] => makers[name]();

/** How a shape leans towards us, so that we see its best side. */
export const leans: Partial<Record<FormName, number>> = { storm: 0.72, parts: 0.55, database: 0.28, voice: 0.3, days: 0.35, sales: 0.12, team: 0.12 };
