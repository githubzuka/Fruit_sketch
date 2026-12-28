import { useEffect } from "react";

/**
 * Central site + page metadata.
 * One place to edit titles, descriptions, canonical paths and structured data
 * so every route of the SPA gets accurate SEO tags.
 */
export const SITE = {
  name: "FruitSketch",
  url: "https://fruitsketch.app",
  baseTitle: "FruitSketch — Learn to Draw Fruit Sketches Online, Free",
  baseDescription:
    "Learn to draw fruit sketches online — free. Draw with a real fruit photo, get an AI drawing score, track your progress. 3 free tries, no sign-up.",
  ogImage: "/og-image.png",
};

export const PAGE_META = {
  "/": {
    title: "Fruit Sketch Drawing Online — Free, with AI Score | FruitSketch",
    description:
      "Draw fruit sketches online — free. Pick a fruit, draw with the reference photo, get an AI sketch score. Training, Test & Surprise modes.",
    canonical: "/",
    robots: "index, follow, max-image-preview:large, max-snippet:-1",
    jsonLd: {
      "@type": "WebPage",
      name: "Fruit Sketch Drawing Online",
      description:
        "Free fruit drawing app. Draw apple, banana, strawberry and more — get an AI sketch score and track your progress.",
    },
  },
  "/fruits": {
    title: "Fruits to Draw — Apple, Banana, Strawberry & More | FruitSketch",
    description:
      "Browse fruits to draw: apple, banana, strawberry, watermelon, pineapple, grapes and more. Pick one, draw it free. Sketch reference included.",
    canonical: "/fruits",
    robots: "index, follow",
    jsonLd: {
      "@type": "CollectionPage",
      name: "Fruits to Draw",
      description: "Apple, banana, strawberry, watermelon, pineapple, grapes and more — pick one and draw it free.",
    },
  },
  "/design": {
    title: "Free Drawing Canvas — Sketch Online | FruitSketch",
    description:
      "Open a free online drawing canvas or pick a fruit template. Draw with pencil, brush, crayon and more. Save your sketch as PNG.",
    canonical: "/design",
    robots: "index, follow",
    jsonLd: {
      "@type": "WebPage",
      name: "Free Drawing Canvas",
      description: "Blank drawing canvas and fruit templates for free online sketching.",
    },
  },
  "/about": {
    title: "About FruitSketch — Free Fruit Drawing App",
    description:
      "FruitSketch is a free fruit drawing app. Draw from a real fruit photo, get an AI sketch score, and track progress. Safe for kids.",
    canonical: "/about",
    robots: "index, follow",
    jsonLd: {
      "@type": "AboutPage",
      name: "About FruitSketch",
      description: "A free fruit drawing app: real fruit photo, simple drawing tools, AI sketch score.",
    },
  },
  "/contact": {
    title: "Contact FruitSketch — Help & Feedback",
    description:
      "Questions or feedback? Contact the FruitSketch team — we reply as fast as we can.",
    canonical: "/contact",
    robots: "index, follow",
    jsonLd: {
      "@type": "ContactPage",
      name: "Contact FruitSketch",
      description: "Get in touch with the FruitSketch team.",
    },
  },
  "/contribute": {
    title: "Contribute Sketches — Help Add to the Fruit Dataset | FruitSketch",
    description:
      "Contribute sketches online. Draw 5 sketches per fruit = 1 dataset. Best contributors get featured.",
    canonical: "/contribute",
    robots: "index, follow",
    jsonLd: {
      "@type": "WebPage",
      name: "Contribute Sketches",
      description: "Contribute sketches to a community fruit dataset — 5 sketches per fruit = 1 dataset.",
    },
  },
  "/login": {
    title: "Sign In — FruitSketch",
    description: "Sign in to FruitSketch to save your sketches, contribute to datasets, and track progress.",
    canonical: "/login",
    robots: "noindex, follow",
    jsonLd: null,
  },
  "/signup": {
    title: "Create an Account — FruitSketch",
    description:
      "Create a free FruitSketch account as an artist or a parent and start drawing and contributing sketches.",
    canonical: "/signup",
    robots: "noindex, follow",
    jsonLd: null,
  },
  "/parent": {
    title: "Parent Dashboard — FruitSketch",
    description: "A calm place for parents to see what their young artist is up to.",
    canonical: "/parent",
    robots: "noindex, follow",
    jsonLd: null,
  },
  "/admin": {
    title: "Admin Dashboard — FruitSketch",
    description: "FruitSketch administration dashboard.",
    canonical: "/admin",
    robots: "noindex, nofollow",
    jsonLd: null,
  },
};

const FALLBACK = PAGE_META["/"];

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Syncs document title, meta description, canonical, robots, Open Graph,
 * Twitter tags and per-page JSON-LD whenever the route changes.
 */
export function applyPageMeta(pathname) {
  const meta = PAGE_META[pathname] ?? FALLBACK;
  const url = `${SITE.url}${meta.canonical === "/" ? "/" : meta.canonical}`;
  const title = meta.title;
  const description = meta.description;
  const image = `${SITE.url}${SITE.ogImage}`;

  document.title = title;

  upsertMeta("name", "description", description);
  upsertMeta("name", "robots", meta.robots || "index, follow");
  upsertMeta("property", "og:title", title);
  upsertMeta("property", "og:description", description);
  upsertMeta("property", "og:url", url);
  upsertMeta("property", "og:image", image);
  upsertMeta("name", "twitter:title", title);
  upsertMeta("name", "twitter:description", description);
  upsertMeta("name", "twitter:image", image);
  upsertLink("canonical", url);

  // Per-page JSON-LD (kept separate from the site-wide graph in index.html)
  const scriptId = "page-jsonld";
  let script = document.getElementById(scriptId);
  if (!script) {
    script = document.createElement("script");
    script.id = scriptId;
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  if (meta.jsonLd) {
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      ...meta.jsonLd,
      url,
      isPartOf: { "@id": `${SITE.url}/#website` },
    });
    script.removeAttribute("data-empty");
  } else {
    script.textContent = "";
    script.setAttribute("data-empty", "true");
  }
}

/** React hook: applies meta for the current pathname. */
export function usePageSeo(pathname) {
  useEffect(() => {
    applyPageMeta(pathname);
  }, [pathname]);
}
