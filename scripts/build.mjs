import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { assemble, root, outputs, sha256 } from './assemble.mjs';

// The root file is the existing GitHub Pages and raw download URL.
// Both locations always get bytes from the same in-memory build.
const html = assemble();
for (const name of outputs) {
  const target = join(root, name);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
  console.log(sha256(html) + '  ' + name + '  (' + html.length + ' bytes)');
}
