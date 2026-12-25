// Print the standalone Apps Script project. Reuse the tested ID map and normalizer.
import { readFileSync } from 'node:fs';
import { providers, rideIds, queueData } from './live-feed.mjs';

export const cloudCode = [
  'const providers = ' + JSON.stringify(providers) + ';',
  'const rideIds = ' + JSON.stringify(rideIds, null, 2) + ';',
  'const minute = 60000;',
  'function koreaDate(d) { return new Date(+d + 32400000).toISOString().slice(0, 10); }',
  queueData.toString(),
  readFileSync(new URL('./cloud-relay.gs', import.meta.url), 'utf8'),
].join('\n');
if (process.argv[1]?.endsWith('bundle-cloud.mjs')) process.stdout.write(cloudCode);
