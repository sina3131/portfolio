import { pensFor } from "./pens";
import type { Paint } from "./word-cells";

export const emptyChairWords =
  "Karin is on holiday. The phone is at home. I don’t know, ask Karin in two weeks. " +
  "How long does a customer wait for a correct answer? That is the thing we wanted. See you on Monday. ";

/** Scene 6: Karin's chair without Karin. Her headset hangs on it, and a ship leaves the harbour. */
export const paintEmptyChair: Paint = (brush, width) => {
  const { ink, oval, arc, erase, box, desk, coffee } = pensFor(brush);

  // The same window, with a low sun and a ship on its way out
  ink(0.16);
  box(-380, 110, 810, 500);
  erase(() => oval(270, 330, 82));
  ink(0.42);
  box(-380, 500, 810, 110);
  ink(0.85);
  brush.beginPath();
  brush.moveTo(150, 455);
  brush.lineTo(415, 455);
  brush.lineTo(385, 515);
  brush.lineTo(180, 515);
  brush.fill();
  box(205, 405, 60, 50);
  box(272, 420, 55, 35);
  erase(() => box(60, 110, 14, 500));

  // The chair
  erase(() => {
    brush.beginPath();
    brush.roundRect(-262, 300, 404, 420, 80);
    brush.fill();
    box(-190, 700, 260, 160);
  });
  ink(0.76);
  brush.beginPath();
  brush.roundRect(-245, 318, 370, 390, 66);
  brush.fill();
  ink(1);
  box(-90, 708, 60, 150);
  box(-300, 640, 40, 210);
  box(140, 640, 40, 210);

  // The headset on the chair
  erase(() => {
    arc(44, -60, 420, 118, 1, 2);
    oval(-178, 440, 40, 58);
    oval(58, 440, 40, 58);
  });
  ink(1);
  arc(18, -60, 420, 118, 1, 2);
  oval(-178, 440, 27, 45);
  oval(58, 440, 27, 45);

  desk(width);
  coffee(254, false);
};
