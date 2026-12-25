import { SkyNow } from "@/components/sky-now";
import { landscape } from "@/content/door";

/** The front page. What this page adds to the layout is only the text about the landscape. */
export default function Landscape() {
  return (
    <>
      <p>{landscape.text}</p>
      <SkyNow />
    </>
  );
}
