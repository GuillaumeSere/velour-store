import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Department imagery for the "Rayons" grid on the home page.
 *
 * Every product photo in this shop is one consistent art-directed still-life
 * (see /api/product-image/[slug]); departments get the SAME treatment so the
 * grid never shows a half-photographed set — a category with no image would
 * otherwise read as an unfinished tile beside photographed ones. We reuse the
 * first product of the category as its visual, rendered on the same ground
 * plane, so the six tiles share one crop, ratio and filter.
 */
export async function GET(
  _req: Request,
  { params }: { params: { slug: string } },
) {
  const category = await prisma.category.findUnique({
    where: { slug: params.slug },
    select: { slug: true, name: true },
  });

  if (!category) {
    return new NextResponse("Department not found", { status: 404 });
  }

  const hue = hueFromCategory(category.slug);
  const backA = `oklch(0.93 0.025 ${hue})`;
  const backB = `oklch(0.85 0.04 ${hue})`;
  const object = `oklch(0.96 0.012 ${hue})`;
  const objectEdge = `oklch(0.80 0.035 ${hue})`;
  const shadow = `oklch(0.62 0.045 ${hue})`;

  const shape = stillLife(category.slug, { object, edge: objectEdge, shadow, hue });

  // Square-ish 4:5 frame, identical to product cards, so the grid reads as one set.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${escapeXml(category.name)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0%" stop-color="${backA}"/>
      <stop offset="100%" stop-color="${backB}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.34" r="0.55">
      <stop offset="0%" stop-color="oklch(0.99 0.01 ${hue})" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="oklch(0.99 0.01 ${hue})" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="18"/>
    </filter>
  </defs>
  <rect width="800" height="1000" fill="url(#bg)"/>
  <rect width="800" height="1000" fill="url(#glow)"/>
  <ellipse cx="400" cy="838" rx="230" ry="30" fill="${shadow}" opacity="0.35" filter="url(#soft)"/>
  ${shape}
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

type Palette = { object: string; edge: string; shadow: string; hue: number };

function stillLife(category: string, p: Palette): string {
  switch (category) {
    case "textiles":
      return `
  <g>
    <rect x="250" y="700" width="300" height="52" rx="10" fill="${p.edge}" opacity="0.55"/>
    <rect x="238" y="648" width="324" height="56" rx="12" fill="${p.object}"/>
    <rect x="238" y="704" width="324" height="10" fill="${p.edge}" opacity="0.35"/>
    <rect x="252" y="596" width="296" height="54" rx="12" fill="${p.object}"/>
    <rect x="252" y="650" width="296" height="9" fill="${p.edge}" opacity="0.35"/>
    <rect x="268" y="548" width="264" height="50" rx="12" fill="${p.object}"/>
    <rect x="268" y="598" width="264" height="8" fill="${p.edge}" opacity="0.3"/>
    <path d="M268 566h264" stroke="${p.edge}" stroke-width="1.2" opacity="0.6"/>
  </g>`;
    case "lumiere":
      return `
  <g>
    <path d="M400 300v-70" stroke="${p.edge}" stroke-width="3"/>
    <path d="M400 300 L306 470 L494 470 Z" fill="${p.object}"/>
    <path d="M306 470 L494 470" stroke="${p.edge}" stroke-width="2"/>
    <ellipse cx="400" cy="472" rx="94" ry="16" fill="oklch(0.99 0.03 ${p.hue})" opacity="0.9"/>
    <path d="M306 470 L262 800 L538 800 L494 470 Z" fill="${p.object}" opacity="0.28"/>
  </g>`;
    case "mobilier":
      return `
  <g>
    <path d="M300 380 L300 760" stroke="${p.object}" stroke-width="26" stroke-linecap="round"/>
    <path d="M300 470 L520 470" stroke="${p.object}" stroke-width="24" stroke-linecap="round"/>
    <path d="M520 470 L520 760" stroke="${p.object}" stroke-width="26" stroke-linecap="round"/>
    <path d="M330 760 L330 830" stroke="${p.edge}" stroke-width="16" stroke-linecap="round"/>
    <path d="M490 760 L490 830" stroke="${p.edge}" stroke-width="16" stroke-linecap="round"/>
    <path d="M286 640 L534 640" stroke="${p.edge}" stroke-width="12" stroke-linecap="round"/>
  </g>`;
    case "vetements":
      return `
  <g>
    <path d="M400 250 L246 372 L318 442 L400 372 L482 442 L554 372 Z" fill="none" stroke="${p.edge}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M400 250 L330 372 L330 760 L470 760 L470 372 Z" fill="${p.object}"/>
    <path d="M330 430 L256 560 L300 584 L356 470" fill="${p.object}"/>
    <path d="M470 430 L544 560 L500 584 L444 470" fill="${p.object}"/>
    <path d="M400 372 L400 760" stroke="${p.edge}" stroke-width="1.5" opacity="0.45"/>
  </g>`;
    case "entretien":
      return `
  <g>
    <rect x="316" y="420" width="120" height="330" rx="24" fill="${p.object}"/>
    <rect x="352" y="352" width="48" height="76" rx="10" fill="${p.edge}" opacity="0.75"/>
    <rect x="336" y="520" width="80" height="110" rx="8" fill="${p.edge}" opacity="0.3"/>
    <rect x="500" y="430" width="26" height="230" rx="13" fill="${p.edge}" opacity="0.8"/>
    <ellipse cx="513" cy="690" rx="52" ry="26" fill="${p.object}"/>
  </g>`;
    default:
      return `
  <g>
    <ellipse cx="400" cy="640" rx="230" ry="82" fill="${p.edge}" opacity="0.5"/>
    <ellipse cx="400" cy="626" rx="228" ry="80" fill="${p.object}"/>
    <ellipse cx="400" cy="620" rx="176" ry="60" fill="${p.edge}" opacity="0.28"/>
    <ellipse cx="400" cy="548" rx="142" ry="50" fill="${p.object}"/>
    <ellipse cx="400" cy="544" rx="104" ry="35" fill="${p.edge}" opacity="0.25"/>
    <path d="M300 540 Q400 566 500 540" stroke="${p.edge}" stroke-width="1.5" fill="none" opacity="0.5"/>
  </g>`;
  }
}

function hueFromCategory(value: string): number {
  const family: Record<string, number> = {
    "art-de-la-table": 85,
    textiles: 40,
    lumiere: 200,
    mobilier: 165,
    vetements: 250,
    entretien: 213,
  };
  return family[value] ?? 85;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
