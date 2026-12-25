export type Spot = { x: number; y: number; z: number };

/** Where the companies are. The newest is first, and closest to us. A tall screen gets a tall line. */
export function placeCompanies(isTall: boolean): Spot[] {
  return isTall
    ? [
        { x: 1.1, y: 4.1, z: 1.6 },
        { x: -1.2, y: 0, z: 0.2 },
        { x: 1.1, y: -4.1, z: -1.4 },
      ]
    : [
        { x: 6.4, y: 0.7, z: 2.2 },
        { x: 0.1, y: -0.35, z: 0 },
        { x: -6.5, y: 0.55, z: -2.4 },
      ];
}

/** Where the projects are, around the middle of their company. */
export function placeProjects(count: number, isTall: boolean): Spot[] {
  return Array.from({ length: count }, (_, i) => {
    // On a tall screen they stand below each other, left and right, so that no name covers another.
    if (isTall) {
      const side = i % 2 ? 1 : -1;
      return { x: side * 1.12, y: (0.5 - (i + 0.5) / count) * Math.min(7.9, count * 2.4), z: side * 0.5 };
    }
    const angle = (i / count) * Math.PI * 2;
    const radius = count > 3 ? 4.9 : 3.5;
    const y = (i % 2 ? -1 : 1) * (count > 3 ? 0.6 : 0.35);
    return { x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius };
  });
}

/** The angle from which no project hides behind another one. */
export const bestTurn = (count: number, isTall: boolean) => (isTall ? 0 : count === 2 ? -1.15 : count === 3 ? -0.9 : 0.27);
