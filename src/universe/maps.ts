import { LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from "three";

/**
 * Real maps, made from what spacecraft have measured. Where they come from and who made them is in
 * content/credits.ts.
 */
export type MapName = "earth" | "earth-clouds" | "earth-night" | "earth-water" | "moon" | "mars" | "jupiter" | "saturn" | "neptune" | "milky-way";

/** Numbers about a surface, and not colours. */
const NUMBERS: MapName[] = ["earth-clouds", "earth-water"];

export const isSmallScreen = () => Math.min(window.innerWidth, window.innerHeight) < 700;

/**
 * Loads a map. The texture can be used at once, and is black until the picture is here. "onReady" also
 * comes when it could not be loaded, because then there is nothing left to wait for.
 */
export function loadMap(name: MapName, onReady: () => void = () => {}, isSmall = isSmallScreen()) {
  const map = new TextureLoader().load(`/space/${name}${isSmall ? "-small" : ""}.webp`, onReady, undefined, onReady);
  map.colorSpace = NUMBERS.includes(name) ? NoColorSpace : SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 8;
  return map as Texture;
}

/** Loads several, and counts until all are here. */
export function loadMaps<Name extends MapName>(names: Name[], onReady: () => void = () => {}, isSmall?: boolean) {
  let missing = names.length;
  const count = () => {
    if (--missing === 0) onReady();
  };
  const maps = Object.fromEntries(names.map((name) => [name, loadMap(name, count, isSmall)])) as Record<Name, Texture>;
  return { maps, isReady: () => missing <= 0, dispose: () => names.forEach((name) => maps[name].dispose()) };
}
