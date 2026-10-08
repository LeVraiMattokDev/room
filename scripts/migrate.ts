import { runMigrations } from '../src/lib/migrate';
await runMigrations();
console.log('migrations applied');
