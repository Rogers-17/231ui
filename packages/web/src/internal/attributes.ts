/** Reads an enumerated attribute; unknown or missing values fall back. */
export function enumAttribute<T extends string>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T {
  const normalized = value?.trim().toLowerCase() ?? '';
  return (allowed as readonly string[]).includes(normalized) ? (normalized as T) : fallback;
}

/** Sets an attribute on a native control only if the author did not set it. */
export function setDefaultAttribute(element: Element, name: string, value: string): void {
  if (!element.hasAttribute(name)) element.setAttribute(name, value);
}
