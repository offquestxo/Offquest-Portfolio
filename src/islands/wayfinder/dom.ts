/** A small element helper. Text always goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { className?: string } = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.assign(el, props);
  el.append(...children);
  return el;
}

export function must<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Wayfinder: missing ${selector}`);
  return el;
}

declare global {
  interface Window {
    /** public/js/wayfinder.js */
    oqWayfinder?: { set(el: Element, state: string): void; lookAt(el: Element, target: Element): void };
  }
}
