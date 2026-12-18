/**
 * Outcome of validating untrusted input. 231UI never throws for bad user
 * input; it returns a `Result` with a stable, machine-readable error code.
 * Programmer errors (wrong argument types, unsupported options) do throw.
 */
export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

/**
 * `code` is stable across releases and safe to switch on or translate.
 * `message` is an English, developer-facing explanation; do not show it to
 * end users verbatim if you localize your UI.
 */
export interface ValidationError<Code extends string> {
  readonly code: Code;
  readonly message: string;
}

export function ok<T>(value: T): { readonly ok: true; readonly value: T } {
  return { ok: true, value };
}

export function fail<Code extends string>(
  code: Code,
  message: string,
): { readonly ok: false; readonly error: ValidationError<Code> } {
  return { ok: false, error: { code, message } };
}
