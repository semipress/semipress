import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

// semipress.ink: the landing page at / and the docs under /docs.
export default defineConfig({
  site: "https://semipress.ink",
  integrations: [
    starlight({
      title: "Semipress",
      description: "Your writing, on a website you own. Documentation for Semipress.",
      // Unlisted until launch: search engines are told to stay away.
      head: [{ tag: "meta", attrs: { name: "robots", content: "noindex, nofollow" } }],
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/semipress/semipress" }],
      editLink: { baseUrl: "https://github.com/semipress/semipress/edit/main/" },
      customCss: ["./src/styles/theme.css"],
      sidebar: [
        { label: "Overview", link: "/docs/" },
        { label: "Start here", items: [{ slug: "docs/getting-started" }, { slug: "docs/moving-from-substack" }] },
      ],
    }),
  ],
});
