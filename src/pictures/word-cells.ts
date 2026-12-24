/** Paints a picture in black. The picture is 1000 units high and x = 0 is its middle. */
export type Paint = (brush: CanvasRenderingContext2D, width: number) => void;

/** One place in the picture: where it is, how dark it is, and its letter. */
export type Cell = {
  x: number;
  y: number;
  darkness: number;
  letter: string;
  /** A fixed random number from 0 to 1, so that edges look uneven but never flicker. */
  noise: number;
};

export type Grid = { columns: number; rows: number; cellWidth: number; cellHeight: number };

/** Small pictures get small letters, so that the face stays recognisable. */
export function gridFor(width: number, height: number): Grid {
  const small = height < 450;
  const cellWidth = small ? 4.5 : 7;
  const cellHeight = small ? 7.5 : 11.5;
  return {
    columns: Math.ceil(width / cellWidth),
    rows: Math.ceil(height / cellHeight),
    cellWidth,
    cellHeight,
  };
}

/** Turns pixels into letters. Each pixel uses four numbers, and the fourth says how covered it is. */
export function toCells(pixels: Uint8ClampedArray, grid: Grid, text: string): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let column = 0; column < grid.columns; column++) {
      const darkness = pixels[(row * grid.columns + column) * 4 + 3] / 255;
      if (darkness < 0.03) continue; // An empty place gets no letter.
      const wave = Math.sin(row * 127.1 + column * 311.7) * 43758.5453;
      cells.push({
        x: column * grid.cellWidth,
        y: row * grid.cellHeight,
        darkness,
        // Every row starts a little further into the text, so that the rows differ.
        letter: text[(row * 37 + column) % text.length],
        noise: wave - Math.floor(wave),
      });
    }
  }
  return cells;
}
