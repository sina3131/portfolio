import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionLink } from "@/components/action";
import { about, chapters, findChapter } from "@/content/about";

type Props = { params: Promise<{ chapter: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => chapters.map(({ id }) => ({ chapter: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const chapter = findChapter((await params).chapter);
  return chapter ? { title: `${chapter.title}, ${about.title}`, description: chapter.me } : {};
}

export default async function ChapterPage({ params }: Props) {
  const chapter = findChapter((await params).chapter);
  if (!chapter) notFound();
  const next = chapters[(chapters.indexOf(chapter) + 1) % chapters.length];
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="title text-4xl xl:text-5xl">{chapter.title}</h1>
      <p className="text-pretty text-soft">{chapter.sky}</p>
      <p className="border-l border-gold/70 pl-4 text-xl leading-snug text-pretty">{chapter.me}</p>
      {chapter.link && <ActionLink href={chapter.link.href}>{chapter.link.label}</ActionLink>}
      <div className="mt-4 flex flex-wrap gap-3">
        <ActionLink href={`/about/${next.id}`} look="strong">
          {about.next}: {next.title}
        </ActionLink>
        <ActionLink href="/about">{about.back}</ActionLink>
      </div>
    </div>
  );
}
