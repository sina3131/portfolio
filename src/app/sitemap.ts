import type { MetadataRoute } from "next";
import { sceneNumbers } from "@/content/scenes";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const scenes = sceneNumbers.flatMap(({ number }) => [
    `/scene/${number}`,
    `/scene/${number}/underneath`,
  ]);
  const pages = ["/", "/underneath", "/short", "/linkedin-assist", "/linkedin-assist/underneath", "/ask"];
  return [...pages, ...scenes].map((path) => ({ url: site.address + path }));
}
