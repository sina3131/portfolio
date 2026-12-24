import { pensFor } from "./pens";
import type { Paint } from "./word-cells";

export const commentWords =
  "Great post! Thanks for sharing! So true! Well said! Couldn’t agree more! Truly inspiring! " +
  "Spot on! This resonates! Love this! Amazing! ";

export const askWords =
  "What do you work with now? What does a forward deployed engineer do? Could we work together? " +
  "Can AI run without sending our data away? Which technologies do you use? ";

function paintBubble(brush: CanvasRenderingContext2D, width: number) {
  const { ink, erase, desk } = pensFor(brush);

  // A lighter bubble behind it, because nobody comments alone
  ink(0.3);
  brush.beginPath();
  brush.roundRect(-60, 110, 460, 300, 60);
  brush.fill();

  erase(() => {
    brush.beginPath();
    brush.roundRect(-412, 198, 724, 454, 82);
    brush.fill();
  });
  ink(0.92);
  brush.beginPath();
  brush.roundRect(-395, 215, 690, 420, 70);
  brush.fill();
  brush.beginPath();
  brush.moveTo(-270, 620);
  brush.lineTo(-90, 620);
  brush.lineTo(-290, 780);
  brush.fill();

  desk(width);
}

/** LinkedIn Assist: a comment that is still being written. */
export const paintCommentBubble: Paint = (brush, width) => {
  paintBubble(brush, width);
  const { erase, box } = pensFor(brush);
  erase(() => {
    box(-315, 305, 430, 34);
    box(-315, 385, 520, 34);
    box(-315, 465, 250, 34);
    box(-40, 445, 16, 74);
  });
};

/** Ask about Alisina: a question. */
export const paintAskBubble: Paint = (brush, width) => {
  paintBubble(brush, width);
  const { erase } = pensFor(brush);
  erase(() => {
    brush.font = "bold 360px Arial, sans-serif";
    brush.textAlign = "center";
    brush.fillText("?", -50, 555);
  });
};
