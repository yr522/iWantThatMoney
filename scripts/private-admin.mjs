/** Runs operator commands on the production database: npm run admin:private -- invite 5 */
import { requireSettings } from './private-settings.mjs';

requireSettings('DATABASE_URL');
await import('../apps/server/dist/private/adminCli.js');
