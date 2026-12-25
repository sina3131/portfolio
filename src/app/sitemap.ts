import type { MetadataRoute } from "next";
import { companies } from "@/content/experience";
import { sceneNumbers } from "@/content/scenes";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const scenes = sceneNumbers.flatMap(({ number }) => [
    `/scene/${number}`,
    `/scene/${number}/underneath`,
  ]);
  const pages = ["/", "/underneath", "/short", "/linkedin-assist", "/linkedin-assist/underneath", "/ask"];
  const work = companies.flatMap(({ id, projects }) => [
    `/experience/${id}`,
    ...projects.map((project) => `/experience/${id}/${project.id}`),
  ]);
  return [...pages, ...scenes, "/experience", ...work].map((path) => ({ url: site.address + path }));
}
