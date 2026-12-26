import type { Metadata } from "next";
import { ActionDownload, ActionLink } from "@/components/action";
import { SkillList } from "@/components/skill-list";
import { StageLinks } from "@/components/stage-links";
import { booking, linkedIn } from "@/content/contact";
import { report } from "@/content/report";
import { cv, shortVersion } from "@/content/short-version";

export const metadata: Metadata = { title: report.name, description: report.description };

/** Everything the mission says about Alisina, on one page. It also works for somebody who comes straight here. */
export default function FlightReport() {
  return (
    <div className="flex flex-col items-start gap-5">
      <StageLinks current="report" />
      <h1 className="text-4xl leading-none font-medium tracking-tight text-balance xl:text-5xl">{report.title}</h1>
      <p className="text-xl">{report.opening}</p>
      <div className="flex flex-wrap gap-3">
        <ActionLink href={booking.href} look="strong">
          {booking.label}
        </ActionLink>
        <ActionDownload file={cv}>{shortVersion.toCvQuick}</ActionDownload>
      </div>
      <SkillList />
      <p>{report.mira}</p>
      <h2 className="text-3xl leading-tight font-medium tracking-tight text-balance">{report.question}</h2>
      <div className="flex flex-wrap gap-3">
        <ActionLink href={booking.href} look="strong">
          {booking.label}
        </ActionLink>
        <ActionLink href={linkedIn}>{report.toLinkedIn}</ActionLink>
        <ActionLink href="/short">{report.toShortVersion}</ActionLink>
        <ActionLink href="/mission/1">{report.startOver}</ActionLink>
      </div>
    </div>
  );
}
