// Fails if officer or developer-only code ended up in a production web bundle.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join('dist', 'assets');
const js = readdirSync(dir)
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n');
const forbidden = [
  'Officer Portal',
  'M1 Diagnostics',
  'ComponentShowcase',
  'hotspots',
  'policies/activate',
  'clock/advance',
  'security-events',
  '/api/governance/drafts',
  '/tasks',
  'X-Officer-Token',
];
const found = forbidden.filter((t) => js.includes(t));
if (js === '' || found.length > 0) {
  console.error('FORBIDDEN TERMS IN PROD BUNDLE (or no bundle):', found);
  process.exit(1);
}
console.log('Production bundle leak scan passed.');
