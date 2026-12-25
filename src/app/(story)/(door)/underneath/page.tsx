import type { Metadata } from "next";
import { network } from "@/content/door";

export const metadata: Metadata = { title: network.title, description: network.text };

export default function Network() {
  return <p>{network.text}</p>;
}
