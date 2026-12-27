import type { MetadataRoute } from "next";
import { chapters } from "@/content/about";
import { companies } from "@/content/experience";
import { stageNumbers } from "@/content/mission";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const steps = stageNumbers.flatMap(({ number }) => [
    `/mission/${number}`,
    `/mission/${number}/underneath`,
  ]);
  const pages = ["/", "/underneath", "/short", "/linkedin-assist", "/linkedin-assist/underneath", "/ask", "/mission/report", "/credits", "/testing", "/built", "/about", ...chapters.map(({ id }) => `/about/${id}`)];
  const work = companies.flatMap(({ id, projects }) => [
    `/experience/${id}`,
    ...projects.map((project) => `/experience/${id}/${project.id}`),
  ]);
  return [...pages, ...steps, "/experience", ...work].map((path) => ({ url: site.address + path }));
}
