import type { Paint } from "./word-cells";

export const karinsQuestions =
  "Karin, do you know this one? How long can a pallet wait at the terminal? " +
  "Which price list is right? Karin, is this still true? Who signed this contract? " +
  "Can we store it until Monday? Ask Karin. Two folders, two answers. " +
  "Is it three days or five? Where is the new version? ";

/** Karin at her desk, with the harbour in the window and three folders behind her. */
export const paintKarin: Paint = (brush, width) => {
  const ink = (darkness: number) => {
    brush.fillStyle = brush.strokeStyle = `rgb(0 0 0 / ${darkness})`;
  };
  const oval = (x: number, y: number, radiusX: number, radiusY: number) => {
    brush.beginPath();
    brush.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    brush.fill();
  };
  const erase = (shape: () => void) => {
    brush.globalCompositeOperation = "destination-out";
    ink(1);
    shape();
    brush.globalCompositeOperation = "source-over";
  };

  // Window, crane and containers
  ink(0.16);
  brush.fillRect(-330, 110, 760, 500);
  ink(0.42);
  brush.fillRect(120, 200, 16, 330);
  brush.fillRect(250, 200, 16, 330);
  brush.fillRect(60, 190, 340, 16);
  brush.fillRect(180, 150, 12, 44);
  brush.fillRect(60, 530, 330, 80);
  ink(0.5);
  brush.fillRect(150, 470, 110, 60);
  ink(0.34);
  brush.fillRect(270, 470, 120, 60);
  erase(() => brush.fillRect(40, 110, 14, 500));

  // Three folders
  ink(0.6);
  brush.fillRect(-318, 500, 60, 200);
  ink(0.4);
  brush.fillRect(-250, 480, 60, 220);
  ink(0.72);
  brush.fillRect(-182, 510, 54, 190);
  erase(() => [-302, -234, -168].forEach((x) => brush.fillRect(x, 540, 28, 46)));

  // An empty edge around Karin, so that she stands out
  erase(() => {
    oval(-10, 800, 262, 292);
    brush.fillRect(-64, 420, 108, 150);
    oval(-10, 350, 150, 172);
  });

  // Body, neck and face
  ink(0.72);
  brush.beginPath();
  brush.moveTo(-250, 1000);
  brush.bezierCurveTo(-250, 660, -160, 570, -60, 548);
  brush.lineTo(40, 548);
  brush.bezierCurveTo(150, 575, 230, 670, 236, 1000);
  brush.fill();
  ink(0.3);
  brush.beginPath();
  brush.moveTo(-54, 440);
  brush.lineTo(40, 440);
  brush.lineTo(46, 556);
  brush.quadraticCurveTo(-8, 610, -62, 556);
  brush.fill();
  ink(0.12);
  oval(-14, 352, 104, 132);

  // Hair
  ink(0.97);
  brush.beginPath();
  brush.moveTo(-126, 380);
  brush.bezierCurveTo(-150, 180, -60, 176, 0, 180);
  brush.bezierCurveTo(130, 186, 134, 330, 106, 430);
  brush.bezierCurveTo(92, 340, 60, 290, -20, 276);
  brush.bezierCurveTo(-80, 300, -112, 320, -126, 380);
  brush.fill();
  oval(52, 168, 58, 50);

  // Eyebrows, eyes, nose and mouth
  ink(0.85);
  brush.fillRect(-76, 338, 44, 10);
  brush.fillRect(8, 338, 44, 10);
  oval(-54, 364, 9, 9);
  oval(30, 364, 9, 9);
  ink(0.6);
  brush.fillRect(-42, 432, 54, 9);
  ink(0.35);
  brush.fillRect(-20, 366, 9, 42);

  // Headset
  ink(1);
  brush.lineWidth = 15;
  brush.beginPath();
  brush.arc(-12, 340, 136, Math.PI * 1.03, Math.PI * 1.97);
  brush.stroke();
  oval(-134, 372, 26, 42);
  oval(110, 372, 26, 42);
  brush.lineWidth = 9;
  brush.beginPath();
  brush.moveTo(-130, 400);
  brush.quadraticCurveTo(-120, 482, -50, 470);
  brush.stroke();
  oval(-46, 468, 17, 11);

  // Desk
  brush.fillRect(-width / 2, 850, width, 160);

  // Coffee, still warm
  erase(() => brush.fillRect(248, 742, 100, 112));
  ink(0.85);
  brush.fillRect(254, 750, 82, 100);
  brush.lineWidth = 13;
  brush.beginPath();
  brush.arc(340, 796, 25, -1.4, 1.4);
  brush.stroke();
  ink(0.2);
  oval(280, 690, 9, 34);
  oval(306, 660, 9, 36);

  // Screen
  erase(() => brush.fillRect(-440, 690, 214, 164));
  ink(0.95);
  brush.fillRect(-430, 700, 194, 128);
  brush.fillRect(-350, 828, 34, 24);
  erase(() => brush.fillRect(-418, 712, 170, 104));
  ink(0.22);
  brush.fillRect(-418, 712, 170, 104);
};
