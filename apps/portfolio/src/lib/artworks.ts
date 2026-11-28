// Build-time artwork list for the Shaun.AI gallery (grid page) and the homepage Drift.
// Every image in src/assets/art/ gets a grid-size and a lightbox-size WebP via Sharp.
import { getImage } from "astro:assets";

export interface Artwork {
  id: string;
  title: string;
  src: string;
  lightboxSrc: string;
  width: number;
  height: number;
  lbWidth: number;
  lbHeight: number;
  orientation: "landscape" | "portrait" | "square";
  aspectRatio: string;
  gradientIdx: number;
}

let cache: Promise<Artwork[]> | null = null;

/** All artworks, processed once per build and shared by every component that asks. */
export function getArtworks(): Promise<Artwork[]> {
  cache ??= build();
  return cache;
}

async function build(): Promise<Artwork[]> {
  // 1. Fetch images as Astro Image Metadata objects from /src/assets/art/
  const imageImports = import.meta.glob<{ default: ImageMetadata }>("/src/assets/art/*.{png,jpg,jpeg,webp,svg}", {
    eager: true,
  });

  // 2. Extract metadata without triggering heavy image transforms yet
  const rawArtworks = Object.entries(imageImports).map(([path, module], index) => {
    const rawImage = module.default;
    const fileName = path.split("/").pop()?.split(".")[0].replace(/[-_]/g, " ") || "";
    const title = fileName.charAt(0).toUpperCase() + fileName.slice(1);

    const ratio = rawImage.width / rawImage.height;
    const orientation = ratio > 1.15 ? "landscape" : ratio < 0.85 ? "portrait" : "square";

    return {
      rawImage,
      id: `art-${index + 1}`,
      title,
      orientation,
      aspectRatio: ratio.toFixed(3),
      gradientIdx: index % 6,
    };
  });

  // 3. Pre-transform all artworks (cached at build time via Sharp)
  const allArtworks = await Promise.all(
    rawArtworks.map(async (art) => {
      const gridOptions: any = {
        src: art.rawImage,
        format: "webp",
        quality: 80,
      };
      if (art.orientation === "landscape") {
        gridOptions.width = 800;
      } else if (art.orientation === "portrait") {
        gridOptions.height = 800;
      } else {
        gridOptions.width = 400;
      }

      const optimizedGridImage = await getImage(gridOptions);

      // High-resolution lightbox version
      const lbOptions: any = {
        src: art.rawImage,
        format: "webp",
        quality: 85,
      };
      if (art.orientation === "portrait") {
        lbOptions.height = 1600;
      } else {
        lbOptions.width = 1600;
      }
      const optimizedLightboxImage = await getImage(lbOptions);

      const gridWidth = optimizedGridImage.attributes.width ?? art.rawImage.width;
      const gridHeight = optimizedGridImage.attributes.height ?? art.rawImage.height;
      const lbWidth = optimizedLightboxImage.attributes.width ?? art.rawImage.width;
      const lbHeight = optimizedLightboxImage.attributes.height ?? art.rawImage.height;

      return {
        id: art.id,
        title: art.title,
        src: optimizedGridImage.src,
        lightboxSrc: optimizedLightboxImage.src,
        width: gridWidth,
        height: gridHeight,
        lbWidth,
        lbHeight,
        orientation: art.orientation,
        aspectRatio: art.aspectRatio,
        gradientIdx: art.gradientIdx,
      };
    }),
  );

  return allArtworks as Artwork[];
}
