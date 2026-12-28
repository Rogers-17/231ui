/** An expected failure: printed as `error: <message>` with exit code 1, no stack trace. */
export class CliError extends Error {
  override readonly name = 'CliError';
}
