// cli/src/import/to-markdown.ts
// An article's HTML as Markdown. Formatting only: the words are never changed.
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import { visit } from "unist-util-visit";

/** Called for each image address; returns the address to write in the Markdown. */
export type ImageHandler = (url: string, alt: string) => Promise<string>;

// A <figure> with one image and a <figcaption> keeps its caption on the image,
// as the image's title, instead of leaving the caption as a loose line below it.
function captionsOnImages() {
  return (tree: any) => {
    visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
      if (node.tagName !== "figure" || !parent || index === undefined) return;
      const imgs: any[] = [];
      let caption: any;
      visit(node, "element", (el: any) => {
        if (el.tagName === "img") imgs.push(el);
        if (el.tagName === "figcaption" && !caption) caption = el;
      });
      if (imgs.length !== 1 || !caption) return;
      const text = (n: any): string => (n.type === "text" ? n.value : (n.children ?? []).map(text).join(""));
      const title = text(caption).replace(/\s+/g, " ").trim();
      if (!title) return;
      imgs[0].properties = { ...imgs[0].properties, title };
      parent.children[index] = { type: "element", tagName: "p", properties: {}, children: [imgs[0]] };
    });
  };
}

export async function htmlToMarkdown(html: string, onImage?: ImageHandler): Promise<string> {
  const processor = unified()
    .use(rehypeParse, { fragment: true })
    .use(captionsOnImages)
    .use(rehypeRemark)
    .use(remarkGfm)
    .use(remarkStringify, { bullet: "-", emphasis: "*", strong: "*", fences: true, rule: "-", listItemIndent: "one" });
  const mdast: any = await processor.run(processor.parse(html));
  if (onImage) {
    const images: any[] = [];
    visit(mdast, "image", (node: any) => void images.push(node));
    for (const node of images) node.url = await onImage(node.url, node.alt ?? "");
  }
  return String(processor.stringify(mdast)).trim() + "\n";
}
