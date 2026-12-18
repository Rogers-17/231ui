/**
 * SSR safety: importing @231ui/web in Node.js (e.g. during server rendering)
 * must not throw. There is no HTMLElement or customElements there, so classes
 * extend an inert stand-in and definitions become no-ops.
 */
export const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement === 'undefined'
    ? // eslint-disable-next-line @typescript-eslint/no-extraneous-class -- inert SSR stand-in
      (class {} as unknown as typeof HTMLElement)
    : HTMLElement;

/** Defines a custom element once. Loading a bundle twice never throws. */
export function defineElement(name: string, constructor: CustomElementConstructor): void {
  if (typeof customElements === 'undefined') return;
  if (!customElements.get(name)) customElements.define(name, constructor);
}
