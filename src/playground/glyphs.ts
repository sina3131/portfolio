const digits = 10;
const shades = 12;

/**
 * Draws every digit in every shade once, on a hidden canvas. Copying a small picture is much
 * quicker than writing a letter, and we need thousands of them for each frame.
 */
export function createGlyphs(font: string, dark: string, bright: string, sharpness: number) {
  const cell = Math.round(12 * sharpness);
  const sheet = document.createElement("canvas");
  sheet.width = cell * digits;
  sheet.height = cell * shades;
  const brush = sheet.getContext("2d")!;
  brush.font = `600 ${cell * 1.05}px ${font}`;
  brush.textAlign = "center";
  brush.textBaseline = "middle";
  for (let shade = 0; shade < shades; shade++) {
    const share = shade / (shades - 1);
    brush.fillStyle = share > 0.72 ? bright : dark;
    brush.globalAlpha = 0.14 + 0.86 * share;
    for (let digit = 0; digit < digits; digit++) {
      brush.fillText(String(digit), (digit + 0.5) * cell, (shade + 0.54) * cell);
    }
  }

  /** Light runs from 0 to 1. The digit says the same thing as the light. */
  return function stamp(
    target: CanvasRenderingContext2D,
    light: number,
    x: number,
    y: number,
    size: number,
  ) {
    const digit = Math.min(digits - 1, Math.floor(light * digits));
    const shade = Math.round(light * (shades - 1));
    target.drawImage(sheet, digit * cell, shade * cell, cell, cell, x - size / 2, y - size / 2, size, size);
  };
}
