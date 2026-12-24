import { pensFor } from "./pens";
import type { Paint } from "./word-cells";

export const magnifierWords =
  "How long can we leave our stuff with you before it costs money? Contract N-204. " +
  "Three days or five? Saturdays and Sundays are not counted. Go on, then. Half an answer. The other half. Huh. ";

/** Scene 4: a pile of documents under a magnifying glass. */
export const paintMagnifier: Paint = (brush, width) => {
  const { ink, oval, arc, erase, box, line, desk } = pensFor(brush);

  const page = (x: number, y: number, darkness: number) => {
    erase(() => box(x - 10, y - 10, 400, 560));
    ink(darkness);
    box(x, y, 380, 560);
    ink(0.62);
    box(x + 40, y + 50, 180, 24);
    for (let row = 0; row < 9; row++) box(x + 40, y + 110 + row * 46, row % 3 === 2 ? 190 : 300, 13);
  };
  page(-380, 130, 0.34);
  page(-240, 200, 0.26);
  page(-100, 290, 0.16);

  // The glass, and what it finds
  erase(() => oval(60, 420, 216));
  ink(0.06);
  oval(60, 420, 190);
  ink(0.95);
  box(-70, 350, 230, 34);
  box(-70, 460, 170, 34);
  ink(0.4);
  box(-90, 405, 290, 26);
  ink(1);
  arc(36, 60, 420, 196);
  line(62, [205, 565], [370, 745]);

  desk(width);
};
