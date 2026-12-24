import { pensFor } from "./pens";
import type { Paint } from "./word-cells";

export const whiteboardWords =
  "Should this be AI? Does it have to be the same every time? Who can check it? " +
  "What happens when it is wrong? It is a formula. Someone has to delete one. " +
  "Is this a problem or a habit? Not here. ";

/** Scene 2: three problems on a whiteboard. */
export const paintWhiteboard: Paint = (brush, width) => {
  const { ink, erase, box, line, desk, coffee } = pensFor(brush);

  // The board on its wall
  ink(0.9);
  box(-420, 110, 800, 540);
  erase(() => box(-402, 128, 764, 504));
  ink(0.09);
  box(-402, 128, 764, 504);

  // Three notes, each with its own kind of problem
  const note = (x: number, darkness: number, sign: string) => {
    erase(() => box(x - 8, 212, 216, 256));
    ink(darkness);
    box(x, 220, 200, 240);
    erase(() => {
      brush.font = "bold 200px Arial, sans-serif";
      brush.textAlign = "center";
      brush.fillText(sign, x + 100, 412);
    });
  };
  note(-370, 0.95, "?");
  note(-120, 0.72, "=");
  note(130, 0.95, "≠");

  // Something was written under each of them
  ink(0.55);
  line(12, [-370, 520], [-190, 520]);
  line(12, [-370, 560], [-240, 560]);
  line(12, [-120, 520], [60, 520]);
  line(12, [130, 520], [310, 520]);
  line(12, [130, 560], [270, 560]);

  // The shelf with a pen
  ink(1);
  box(-300, 650, 560, 22);
  box(-60, 632, 110, 18);

  desk(width);
  coffee(254, true);
};
