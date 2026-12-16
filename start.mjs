import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<13)){
  console.error('Please install Node.js 24 or open index.html for solo play.');
  process.exit(1);
}
if(!existsSync('dist/server/index.js'))await import('./scripts/bundle.mjs');
await import('./scripts/server.mjs');
