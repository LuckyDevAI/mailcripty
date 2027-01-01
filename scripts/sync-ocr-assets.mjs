// Pinned official browser engine and compact language models; never processes mail.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp } from 'node:fs/promises';
const output = 'public/ocr/v7';
await mkdir(`${output}/core`, { recursive: true });
await mkdir(`${output}/lang`, { recursive: true });
const js = JSON.parse(await readFile('node_modules/tesseract.js/package.json', 'utf8'));
const core = JSON.parse(await readFile('node_modules/tesseract.js-core/package.json', 'utf8'));
if (js.version !== '7.0.0' || core.version !== '7.0.0') throw new Error('Update the pinned OCR asset version before upgrading.');
await copyFile('node_modules/tesseract.js/dist/worker.min.js', `${output}/worker.min.js`);
await copyFile('node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt', `${output}/worker.min.js.LICENSE.txt`);
await copyFile('node_modules/tesseract.js/LICENSE.md', `${output}/LICENSE-tesseract.md`);
await copyFile('node_modules/tesseract.js-core/LICENSE', `${output}/core/LICENSE`);
for (const variant of ['', '-simd', '-relaxedsimd', '-lstm', '-simd-lstm', '-relaxedsimd-lstm']) {
  const file = `tesseract-core${variant}.wasm.js`;
  await copyFile(`node_modules/tesseract.js-core/${file}`, `${output}/core/${file}`);
}
const temp = await mkdtemp(join(tmpdir(), 'ocr-assets-'));
const languages = ['eng', 'ita', 'deu', 'fra', 'spa', 'por', 'rus', 'chi_sim'];
const previous = JSON.parse(await readFile(`${output}/sources.json`, 'utf8').catch(() => '{"languages":{}}'));
const manifest = { engine: 'tesseract.js@7.0.0', core: 'tesseract.js-core@7.0.0', languages: {} };
for (const language of languages) {
  const url = `https://registry.npmjs.org/@tesseract.js-data/${language}/-/${language}-1.0.0.tgz`;
  const archive = join(temp, `${language}.tgz`);
  execFileSync('curl', ['-fsSL', url, '-o', archive]);
  const members = execFileSync('tar', ['tzf', archive], { encoding: 'utf8' }).trim().split('\n');
  if (members.some((m) => m.startsWith('/') || m.split('/').includes('..'))) throw new Error('Invalid archive');
  const member = `package/4.0.0_best_int/${language}.traineddata.gz`;
  const data = execFileSync('tar', ['-xOf', archive, member], { maxBuffer: 30 * 1024 * 1024 });
  const sha256 = createHash('sha256').update(data).digest('hex');
  if (previous.languages[language] && previous.languages[language].sha256 !== sha256) throw new Error(`Upstream model changed: ${language}`);
  await writeFile(`${output}/lang/${language}.traineddata.gz`, data);
  manifest.languages[language] = { url, member, sha256 };
}
await writeFile(`${output}/sources.json`, JSON.stringify(manifest, null, 2) + '\n');
console.log('Pinned OCR assets synchronized.');
