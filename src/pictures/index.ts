import { emptyChairWords, paintEmptyChair } from "./empty-chair";
import { askWords, commentWords, paintAskBubble, paintCommentBubble } from "./speech-bubble";
import { karinsQuestions, paintKarin } from "./karin";
import { magnifierWords, paintMagnifier } from "./magnifier";
import { paintServerRoom, serverRoomWords } from "./server-room";
import { paintTelephone, telephoneWords } from "./telephone";
import { paintWhiteboard, whiteboardWords } from "./whiteboard";
import type { Paint } from "./word-cells";

/** One picture for each scene, in the order of the story. */
const pictures: { paint: Paint; text: string }[] = [
  { paint: paintKarin, text: karinsQuestions },
  { paint: paintWhiteboard, text: whiteboardWords },
  { paint: paintServerRoom, text: serverRoomWords },
  { paint: paintMagnifier, text: magnifierWords },
  { paint: paintTelephone, text: telephoneWords },
  { paint: paintEmptyChair, text: emptyChairWords },
];

const comment = { paint: paintCommentBubble, text: commentWords };
const question = { paint: paintAskBubble, text: askWords };

/** The picture that belongs to an address. Any other address shows Karin, like scene 1. */
export function getPicture(pathname: string) {
  if (pathname.startsWith("/linkedin-assist")) return comment;
  if (pathname === "/ask") return question;
  const scene = Number(pathname.match(/^\/scene\/(\d+)/)?.[1] ?? 1);
  return pictures[scene - 1] ?? pictures[0];
}
