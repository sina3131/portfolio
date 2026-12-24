import { pensFor } from "./pens";
import type { Paint } from "./word-cells";

export const serverRoomWords =
  "Where does it run? We promised they would never leave the company. The building, not the country. " +
  "Who looks after it? The documents stay here. Who can read this? What does the contract say? ";

/** Scene 3: a server inside thick walls, and a cloud outside. */
export const paintServerRoom: Paint = (brush, width) => {
  const { ink, oval, erase, box, line, desk } = pensFor(brush);

  // The cloud outside
  ink(0.2);
  box(-width / 2, 100, width, 760);
  erase(() => {
    oval(250, 190, 90, 70);
    oval(340, 160, 100, 90);
    oval(430, 200, 90, 66);
  });

  // The walls
  ink(1);
  box(-400, 250, 640, 610);
  box(-430, 225, 700, 50);
  erase(() => box(-352, 296, 544, 560));
  ink(0.07);
  box(-352, 296, 544, 560);

  // The server
  erase(() => box(-222, 350, 284, 506));
  ink(0.92);
  box(-210, 362, 260, 490);
  for (let row = 0; row < 6; row++) {
    const y = 388 + row * 74;
    erase(() => box(-188, y, 216, 48));
    ink(0.4);
    box(-188, y, 216, 48);
    ink(1);
    box(-172, y + 18, 110, 12);
    oval(-6, y + 24, 11);
  }

  // Its cable, which ends at the wall
  ink(0.9);
  line(12, [50, 780], [130, 780], [130, 610], [192, 610]);

  desk(width);
};
