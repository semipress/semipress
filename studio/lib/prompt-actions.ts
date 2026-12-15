// studio/lib/prompt-actions.ts
// The Copy and Run in Claude buttons under a prompt block, as the public site
// shows them (web/components/post/PostBody.tsx). The preview frame runs no
// script of its own, so the Studio adds the buttons from outside the frame and
// their handlers are the Studio's own functions.

export const PROMPT_ACTIONS_CLASS = "prompt-actions";

// Spelled out in full so Tailwind finds them. Same classes as the site's.
const ACTIONS_CLASS = "prompt-actions mt-3 flex gap-2";
const BUTTON_CLASS = "cursor-pointer rounded border border-muted px-3 py-1 text-sm hover:bg-ink/5";

export type PromptActionHandlers = {
  /** Put `text` on the clipboard. */
  copy: (text: string) => void | Promise<void>;
  /** Open `url` in a new tab. */
  open: (url: string) => void;
};

/** The prompt itself: everything in the block after its title line. */
export function promptTextOf(block: Element): string {
  return Array.from(block.children)
    .filter((el) => !el.classList.contains(PROMPT_ACTIONS_CLASS))
    .slice(1)
    .map((el) => el.textContent ?? "")
    .join("\n\n")
    .trim();
}

export function claudeUrl(prompt: string): string {
  return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;
}

/** `el` as HTML without the buttons, so a block that only gained buttons counts as unchanged. */
export function htmlWithoutPromptActions(el: Element): string {
  if (!el.querySelector(`.${PROMPT_ACTIONS_CLASS}`)) return el.outerHTML;
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll(`.${PROMPT_ACTIONS_CLASS}`).forEach((a) => a.remove());
  return copy.outerHTML;
}

/** Adds the two buttons to every prompt block under `root` that doesn't have them yet. */
export function addPromptActions(root: ParentNode, handlers: PromptActionHandlers): void {
  root.querySelectorAll("blockquote.prompt-block").forEach((block) => {
    if (block.querySelector(`.${PROMPT_ACTIONS_CLASS}`)) return;
    const doc = block.ownerDocument;
    const prompt = promptTextOf(block);

    const actions = doc.createElement("div");
    actions.className = ACTIONS_CLASS;

    const copyBtn = doc.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "Copy";
    copyBtn.className = BUTTON_CLASS;
    copyBtn.addEventListener("click", () => {
      Promise.resolve(handlers.copy(prompt)).then(
        () => {
          copyBtn.textContent = "Copied!";
          setTimeout(() => {
            copyBtn.textContent = "Copy";
          }, 1500);
        },
        () => {
          // The browser refused; leave the label alone rather than claim it worked.
        },
      );
    });

    const runBtn = doc.createElement("button");
    runBtn.type = "button";
    runBtn.textContent = "Run in Claude";
    runBtn.className = BUTTON_CLASS;
    runBtn.addEventListener("click", () => handlers.open(claudeUrl(prompt)));

    actions.appendChild(copyBtn);
    actions.appendChild(runBtn);
    block.appendChild(actions);
  });
}
