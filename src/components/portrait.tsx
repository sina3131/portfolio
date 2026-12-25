import Image from "next/image";
import photo from "@/pictures/alisina-at-desk.jpg";

/**
 * The real photo of Alisina, in its own colours.
 */
export function Portrait() {
  return (
    <aside aria-label="Photo" className="relative h-full w-full overflow-hidden bg-ground">
      <Image
        src={photo}
        alt="Alisina Faramarzi sitting at a desk with folded hands"
        fill
        preload
        sizes="(min-width: 1024px) 178vh, max(100vw, 61vh)"
        className="object-cover object-[56%_5%]"
      />
    </aside>
  );
}
