import { pensFor } from "./pens";
import type { Paint } from "./word-cells";

export const telephoneWords =
  "You have five free days. It is three days now. I have it in writing. Who told you that? " +
  "Which list did it read? Where does the answer come from? It worked in the demo. ";

/** Scene 5: Johan's telephone, ringing. */
export const paintTelephone: Paint = (brush, width) => {
  const { ink, oval, arc, erase, desk } = pensFor(brush);

  // The sound of it
  ink(0.5);
  [330, 395].forEach((radius) => {
    arc(20, -20, 470, radius, 1.17, 1.34);
    arc(20, -20, 470, radius, 1.66, 1.83);
  });

  // The body
  ink(0.94);
  brush.beginPath();
  brush.moveTo(-130, 460);
  brush.lineTo(90, 460);
  brush.quadraticCurveTo(130, 640, 270, 760);
  brush.lineTo(290, 850);
  brush.lineTo(-330, 850);
  brush.lineTo(-310, 760);
  brush.quadraticCurveTo(-170, 640, -130, 460);
  brush.fill();

  // The dial
  erase(() => oval(-20, 675, 130));
  ink(0.3);
  oval(-20, 675, 118);
  ink(1);
  for (let hole = 0; hole < 10; hole++) {
    const angle = (hole / 12) * Math.PI * 2 - 2.6;
    oval(-20 + Math.cos(angle) * 84, 675 + Math.sin(angle) * 84, 17);
  }
  oval(-20, 675, 34);

  // The receiver, a little above its place
  brush.lineWidth = 78;
  brush.beginPath();
  brush.moveTo(-250, 420);
  brush.quadraticCurveTo(-20, 270, 210, 420);
  brush.stroke();
  oval(-262, 432, 84, 66);
  oval(222, 432, 84, 66);

  desk(width);
};
