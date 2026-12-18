/** Per-instance message overrides keyed by error code, e.g. `{ TOO_SHORT: '…' }`. */
export type MessageOverrides = Readonly<Partial<Record<string, string>>>;

export const FALLBACK_MESSAGE = 'Check this field.';

/** `TOO_SHORT` → `data-msg-too-short`. */
export function messageAttributeName(code: string): string {
  return `data-msg-${code.toLowerCase().replace(/_/g, '-')}`;
}

function nonEmpty(value: string | null | undefined): string | undefined {
  return value != null && value.trim() !== '' ? value : undefined;
}

/**
 * Resolves the user-facing message for an error code.
 * Priority: `messages` property → `data-msg-*` attribute → defaults → fallback.
 */
export function resolveMessage(
  code: string,
  overrides: MessageOverrides | undefined,
  getAttribute: (name: string) => string | null,
  defaults: Readonly<Record<string, string>>,
): string {
  return (
    nonEmpty(overrides?.[code]) ??
    nonEmpty(getAttribute(messageAttributeName(code))) ??
    nonEmpty(defaults[code]) ??
    FALLBACK_MESSAGE
  );
}
