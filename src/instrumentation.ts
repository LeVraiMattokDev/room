export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.SKIP_MIGRATIONS === '1' || process.env.NEXT_PHASE === 'phase-production-build') return;
  const { runMigrations } = await import('./lib/migrate');
  await runMigrations();
  console.log('[room] database migrations applied');
}
