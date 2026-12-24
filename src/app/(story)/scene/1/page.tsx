import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { Choices } from "@/components/choices";

export const metadata: Metadata = {
  title: "Scene 1: Arrival",
  description: "Your first day at Nordhamn Freight. They want a chatbot by Friday.",
};

const choices = [
  {
    label: "Start building",
    result: "It is Friday. The chatbot is polite, quick and wrong. Johan shows it to the board anyway.",
    back: "Go back to Monday",
  },
  {
    label: "Ask Johan which chatbot he likes",
    result: "You get a list of eleven. None of them has met Karin.",
    back: "Go back",
  },
  {
    label: "Ask who Karin is",
    result:
      "Johan laughs. “Karin? She’s the one who knows everything.” You ask for the chair next to hers.",
  },
];

export default function Arrival() {
  return (
    <div className="flex flex-col items-start gap-5">
      <p className="font-semibold">Monday, 08:40. Your first day at Nordhamn Freight.</p>
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">
        “We need a chatbot,” says Johan, before you have taken off your jacket. “Our competitor has
        one. Can we have it by Friday?”
      </h1>
      <p>Behind him, a phone rings. Someone shouts, “Karin, do you know this one?”</p>
      <Choices question="What do you do?" choices={choices} />
      <ActionLink href="/scene/1/underneath" look="strong">
        Look underneath
      </ActionLink>
    </div>
  );
}
