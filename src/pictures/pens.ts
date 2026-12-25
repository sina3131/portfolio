/** Small helpers that every painting uses. */
export function pensFor(brush: CanvasRenderingContext2D) {
  /** 0 is empty and 1 is black. */
  const ink = (darkness: number) => {
    brush.fillStyle = brush.strokeStyle = `rgb(0 0 0 / ${darkness})`;
  };

  const oval = (x: number, y: number, radiusX: number, radiusY = radiusX) => {
    brush.beginPath();
    brush.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    brush.fill();
  };

  const line = (width: number, ...points: [x: number, y: number][]) => {
    brush.lineWidth = width;
    brush.beginPath();
    points.forEach(([x, y]) => brush.lineTo(x, y));
    brush.stroke();
  };

  const arc = (width: number, x: number, y: number, radius: number, from = 0, to = 2) => {
    brush.lineWidth = width;
    brush.beginPath();
    brush.arc(x, y, radius, from * Math.PI, to * Math.PI);
    brush.stroke();
  };

  /** Everything painted inside becomes an empty hole. */
  const erase = (shape: () => void) => {
    brush.globalCompositeOperation = "destination-out";
    ink(1);
    shape();
    brush.globalCompositeOperation = "source-over";
  };

  const desk = (width: number) => {
    ink(1);
    brush.fillRect(-width / 2, 850, width, 160);
  };

  /** A cup on the desk. Steam means that the coffee is still warm. */
  const coffee = (x: number, isWarm: boolean) => {
    erase(() => brush.fillRect(x - 6, 742, 100, 112));
    ink(0.85);
    brush.fillRect(x, 750, 82, 100);
    arc(13, x + 86, 796, 25, -0.45, 0.45);
    if (!isWarm) return;
    ink(0.2);
    oval(x + 26, 690, 9, 34);
    oval(x + 52, 660, 9, 36);
  };

  return { ink, oval, line, arc, erase, desk, coffee, box: brush.fillRect.bind(brush) };
}
