import { useEffect } from "react";

/**
 * Central site + page metadata.
 * One place to edit titles, descriptions, canonical paths and structured data
 * so every route of the SPA gets accurate SEO tags.
 */
export const SITE = {
  name: "FruitSketch",
  url: "https://fruitsketch.app",
  baseTitle: "FruitSketch — Learn to Draw Fruit Sketches Online for Kids",
  baseDescription:
    "FruitSketch is a free, kid-friendly drawing app. Practice fruit sketches in Training mode, test your memory in Test mode, or contribute drawings to a community dataset.",
  ogImage: "/og-image.png",
};

export const PAGE_META = {
  "/": {
    title: "FruitSketch — Free Fruit Drawing App for Kids",
    description:
      "Pick a drawing mode, choose a fruit, and sketch on a free canvas. Training, Test, and Surprise modes make learning to draw fun for kids and beginners.",
    canonical: "/",
    robots: "index, follow",
    jsonLd: {
      "@type": "WebPage",
      name: "FruitSketch — Draw, Learn, Contribute",
      description:
        "Practice fruit sketching in Training, Test, or Surprise mode with a free online canvas.",
    },
  },
  "/fruits": {
    title: "Fruit Library — Browse Fruits to Sketch | FruitSketch",
    description:
      "Browse every fruit available to draw, from apples and bananas to watermelons. Pick one and open the canvas to start sketching right away.",
    canonical: "/fruits",
    robots: "index, follow",
    jsonLd: {
      "@type": "CollectionPage",
      name: "Fruit Library",
      description: "Browse fruits to sketch, then open the canvas to draw them.",
    },
  },
  "/design": {
    title: "Start a New Design — Blank Canvas & Fruit Templates | FruitSketch",
    description:
      "Begin a new drawing from a blank canvas or pick a fruit template as a starter. Perfect for free drawing practice or a fresh idea.",
    canonical: "/design",
    robots: "index, follow",
    jsonLd: {
      "@type": "WebPage",
      name: "Start a New Design",
      description: "Open a blank canvas or choose a fruit template to start drawing.",
    },
  },
  "/about": {
    title: "About FruitSketch — Learn Through Drawing",
    description:
      "Learn how FruitSketch works: choose a mode, pick a fruit, draw with the tools, and submit your sketch. A calm, safe drawing space for children.",
    canonical: "/about",
    robots: "index, follow",
    jsonLd: {
      "@type": "AboutPage",
      name: "About FruitSketch",
      description: "A calm, structured drawing space where children learn to observe and create.",
    },
  },
  "/contact": {
    title: "Contact FruitSketch — Get in Touch",
    description:
      "Questions or feedback about FruitSketch? Find out how to reach the team, sign in, and manage your account.",
    canonical: "/contact",
    robots: "index, follow",
    jsonLd: {
      "@type": "ContactPage",
      name: "Contact FruitSketch",
      description: "Get in touch with the FruitSketch team.",
    },
  },
  "/contribute": {
    title: "Contribute Sketches — Help Train the Dataset | FruitSketch",
    description:
      "Sketch objects and contribute drawings to a community dataset. Each completed set of sketches counts toward a dataset, and top contributors are featured.",
    canonical: "/contribute",
    robots: "index, follow",
    jsonLd: {
      "@type": "WebPage",
      name: "Contribute Sketches",
      description: "Contribute drawings to a community dataset and see top contributors.",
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
