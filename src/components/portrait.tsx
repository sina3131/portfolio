import Image from "next/image";
import photo from "@/pictures/alisina-at-desk.jpg";

/**
 * The real photo of Alisina, in the same place as Karin and in the colours of the site.
 * White becomes the page colour and black becomes the ink colour. The photo file stays unchanged.
 */
export function Portrait() {
  return (
    <aside aria-label="Photo" className="relative isolate h-full w-full overflow-hidden bg-ground">
      <Image
        src={photo}
        alt="Alisina Faramarzi sitting at a desk with folded hands"
        fill
        preload
        sizes="(min-width: 1024px) 178vh, max(100vw, 61vh)"
        className="object-cover object-[56%_5%] mix-blend-multiply"
      />
      <div className="absolute inset-0 bg-ink mix-blend-lighten" />
    </aside>
  );
}
