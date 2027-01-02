import { lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assemble, root, outputs, sha256 } from './assemble.mjs';

const manifest = join(root, 'SHA256SUMS');
const files = [
  '.gitattributes', '.gitignore', '.nvmrc', 'CHANGELOG.md', 'LICENSE',
  'README.md', 'README.ru.md', 'SECURITY.md', 'package.json', 'package-lock.json',
  'assets/cover-en.png', 'assets/cover-ru.png', '.github/workflows/verify.yml', ...outputs
];

function collect(dir) {
  const path = join(root, dir);
  if (!lstatSync(path).isDirectory()) throw new Error('Expected directory: ' + dir);
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name === 'Thumbs.db') continue;
    const name = dir + '/' + entry.name;
    if (!/^[a-zA-Z0-9._-]+$/.test(entry.name) || entry.name.startsWith('.')) {
      throw new Error('Unexpected filename: ' + JSON.stringify(name));
    }
    if (entry.isDirectory()) collect(name);
    else if (entry.isFile() && /\.(css|html|js|json|md|mjs|txt|wasm)$/.test(name)) files.push(name);
    else throw new Error('Unexpected release entry: ' + name);
  }
}

function file(name) {
  const path = join(root, name);
  if (!lstatSync(path).isFile()) throw new Error('Expected regular file: ' + name);
  return readFileSync(path);
}

function verify() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--write')) {
    throw new Error('Usage: node scripts/verify.mjs [--write]');
  }
  for (const dir of ['src', 'scripts', 'docs', 'tests']) collect(dir);
  for (const dir of ['dist', 'assets', '.github', '.github/workflows']) {
    if (!lstatSync(join(root, dir)).isDirectory()) throw new Error('Expected directory: ' + dir);
  }
  const built = assemble();
  for (const name of outputs) {
    if (!file(name).equals(built)) {
      throw new Error(name + ' differs from the sources. Run npm run build.');
    }
  }
  // Use only known project paths. Never open a path taken from SHA256SUMS.
  const lines = files.sort().map(name => sha256(file(name)) + '  ' + name);
  const expected = lines.join('\n') + '\n';
  if (args[0] === '--write') {
    const info = lstatSync(manifest, { throwIfNoEntry: false });
    if (info && !info.isFile()) throw new Error('Unexpected SHA256SUMS file type');
    writeFileSync(manifest, expected);
    console.log('Wrote SHA256SUMS for ' + files.length + ' files.');
    return;
  }
  const supplied = file('SHA256SUMS');
  if (!supplied.equals(Buffer.from(expected))) {
    const existing = new Set(supplied.toString('utf8').split('\n'));
    const changed = files.filter((_, n) => !existing.has(lines[n]));
    throw new Error('SHA256SUMS mismatch: ' +
      (changed.length ? changed.join(', ') : 'extra or misordered entries, or invalid formatting'));
  }
  console.log('Verified ' + lines.length + ' files. Both HTML files match a fresh build.');
}

try {
  verify();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
