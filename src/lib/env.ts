/** Public base URL of the app, e.g. https://cozyroom.page (no trailing slash). */
export function appUrl(): string {
  return (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

/** Bare domain shown in copy, e.g. "cozyroom.page". */
export function appDomain(): string {
  try {
    return new URL(appUrl()).host;
  } catch {
    return 'cozyroom.page';
  }
}
