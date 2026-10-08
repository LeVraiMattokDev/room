/** Expected, user-facing failures. `code` maps to a translated message. */
export class AppError extends Error {
  constructor(public code: string, message?: string) {
    super(message ?? code);
  }
}

export function isUniqueViolation(e: unknown, constraint?: string): boolean {
  const err = e as { code?: string; constraint_name?: string; constraint?: string; cause?: unknown };
  if (err?.code === '23505') {
    if (!constraint) return true;
    return (err.constraint_name ?? err.constraint ?? '').includes(constraint);
  }
  return err?.cause ? isUniqueViolation(err.cause, constraint) : false;
}
