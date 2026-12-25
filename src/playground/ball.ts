/**
 * Draws a round, shiny ball once, on a hidden canvas. Copying it is quicker than making the
 * light and shadow again for every ball in every frame.
 */
export function createBall(light: string, middle: string, dark: string) {
  const size = 128;
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = size;
  const brush = sheet.getContext("2d")!;
  const shine = brush.createRadialGradient(size * 0.36, size * 0.3, 0, size * 0.46, size * 0.44, size * 0.56);
  shine.addColorStop(0, light);
  shine.addColorStop(0.42, middle);
  shine.addColorStop(1, dark);
  brush.fillStyle = shine;
  brush.beginPath();
  brush.arc(size / 2, size / 2, size / 2 - 1, 0, 7);
  brush.fill();

  return (target: CanvasRenderingContext2D, x: number, y: number, radius: number) =>
    target.drawImage(sheet, x - radius, y - radius, radius * 2, radius * 2);
}

/** A soft light without an edge, to put behind a ball. */
export function createGlowBall(colour: string) {
  const size = 96;
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = size;
  const brush = sheet.getContext("2d")!;
  const light = brush.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [place, strength] of [[0, "cc"], [0.25, "66"], [0.55, "1a"], [1, "00"]] as const) light.addColorStop(place, `${colour}${strength}`);
  brush.fillStyle = light;
  brush.fillRect(0, 0, size, size);

  return (target: CanvasRenderingContext2D, x: number, y: number, radius: number) =>
    target.drawImage(sheet, x - radius, y - radius, radius * 2, radius * 2);
}
