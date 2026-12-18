let counter = 0;

/** Returns `base`, or `base-N` if an element with that id already exists. */
export function uniqueId(base: string): string {
  let id = base;
  while (document.getElementById(id)) id = `${base}-${++counter}`;
  return id;
}

/** Gives the element an id if it has none, and returns its id. */
export function ensureId(element: Element, prefix: string): string {
  if (!element.id) element.id = uniqueId(`${prefix}-${++counter}`);
  return element.id;
}

/** Adds a token to a space-separated attribute such as aria-describedby. */
export function addToken(element: Element, attribute: string, token: string): void {
  const tokens = (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);
  if (!tokens.includes(token)) element.setAttribute(attribute, [...tokens, token].join(' '));
}

/** Removes a token; drops the attribute when no tokens remain. */
export function removeToken(element: Element, attribute: string, token: string): void {
  const tokens = (element.getAttribute(attribute) ?? '')
    .split(/\s+/)
    .filter((t) => t && t !== token);
  if (tokens.length > 0) element.setAttribute(attribute, tokens.join(' '));
  else element.removeAttribute(attribute);
}
