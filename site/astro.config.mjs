import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

// semipress.ink: the landing page at / and the docs under /docs.
export default defineConfig({
  site: "https://semipress.ink",
  // Off: the minifier folds animation-timeline into the animation shorthand, which browsers ignore, so
  // the landing page's scroll movement never runs. npm run check-links checks the result.
  vite: { build: { cssMinify: false } },
  integrations: [
    starlight({
      title: "Semipress",
      logo: { src: "./public/favicon.svg", alt: "" },
      description: "Semipress is a free, open-source publishing toolkit every writer deserves. This is its documentation.",
      // The heading font in styles/theme.css.
      head: [
        { tag: "link", attrs: { rel: "preconnect", href: "https://fonts.googleapis.com" } },
        { tag: "link", attrs: { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: true } },
        { tag: "link", attrs: { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&display=swap" } },
      ],
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/semipress/semipress" }],
      editLink: { baseUrl: "https://github.com/semipress/semipress/edit/main/" },
      customCss: ["./src/styles/theme.css"],
      sidebar: [
        { label: "Overview", link: "/docs/" },
        { label: "Start here", items: [{ slug: "docs/getting-started" }, { slug: "docs/moving-from-substack" }] },
        { label: "Using Semipress", items: [{ slug: "docs/guide/how-it-works" }, { slug: "docs/guide/guided-setup" }, { slug: "docs/guide/setting-up-by-hand" }, { slug: "docs/guide/the-studio" }, { slug: "docs/guide/site-settings-and-theme" }, { slug: "docs/guide/writing-workflow" }, { slug: "docs/guide/diagrams" }] },
        { label: "Commands and publishing", items: [{ slug: "docs/guide/the-semi-command" }, { slug: "docs/guide/publishing-and-addresses" }, { slug: "docs/guide/more-commands" }] },
        { label: "Extensions", items: [{ slug: "docs/guide/using-extensions" }, { slug: "docs/guide/writing-an-extension" }, { slug: "docs/guide/email" }] },
        { label: "Reference", items: [{ slug: "docs/reference/site-yml" }, { slug: "docs/reference/content-fields" }, { slug: "docs/reference/commands" }, { slug: "docs/reference/extension-api" }] },
      ],
    }),
  ],
});
