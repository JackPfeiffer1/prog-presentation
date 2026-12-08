// Run `bun scripts/build.mjs` after editing the presentation. GitHub Pages serves the output directly.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtime = resolve(root, 'runtime');
const outputs = new Set();
await mkdir(runtime, {recursive:true});

async function emit(name, extension, contents) {
  const digest = createHash('sha256').update(contents).digest('hex').slice(0, 12);
  const file = `${name}-${digest}.${extension}`;
  await writeFile(resolve(runtime, file), contents);
  outputs.add(file);
  return `runtime/${file}`;
}

async function bundle(name, entry, format, paths = {}) {
  const result = await Bun.build({
    entrypoints: [resolve(root, entry)], target: 'browser', format, minify: true,
    define: {'import.meta.url': 'document.baseURI', ...paths},
    plugins: [{name:'vendored-three', setup(builder) {
      builder.onResolve({filter:/^three$/}, () => ({path:resolve(root,'vendor/three.module.min.js')}));
    }}],
  });
  if (!result.success) throw new AggregateError(result.logs, `Failed to build ${entry}`);
  return emit(name, 'js', await result.outputs[0].text());
}

// The complete presenter is a single deferred script. Only the finale loads the 3D engine.
const keyboard = await bundle('keyboard', 'keyboard-world.js', 'esm');
const presenter = await bundle('presenter', 'deck.js', 'iife', {__KEYBOARD_MODULE__: JSON.stringify(keyboard)});
const styles = await Promise.all(['deck.css','laptop-portal.css','cat-finale.css'].map(path => readFile(resolve(root,path),'utf8')));
const css = await emit('presentation', 'css', styles.join('\n').replace(/url\((['"]?)(assets\/|site\/)/g,'url($1../$2'));
const indexPath = resolve(root,'index.html');
const index = (await readFile(indexPath,'utf8'))
  .replace(/(<link id="presentation-style" rel="stylesheet" href=")[^"]+("\s*>)/, `$1${css}$2`)
  .replace(/(<script id="presenter" defer src=")[^"]+(")/, `$1${presenter}$2`);
await writeFile(indexPath,index);
// A tab opened just before publication can still request that release's closing scene.
// Retain one published generation while pruning the products of intermediate local builds.
let published = '';
try { published = execFileSync('git',['show','HEAD:index.html'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}); } catch {}
const previous = new Set(Array.from(published.matchAll(/runtime\/([\w-]+\.(?:js|css))/g), match => match[1]));
for (const file of [...previous]) {
  if (file.startsWith('presenter-')) {
    const original = await readFile(resolve(runtime,file),'utf8').catch(()=>'');
    const keyboard = original.match(/runtime\/(keyboard-[0-9a-f]{12}\.js)/);
    if (keyboard) previous.add(keyboard[1]);
  }
}
for (const file of await readdir(runtime)) {
  if (/^(presenter|presentation|keyboard)-[a-f0-9]{12}\.(js|css)$/.test(file) && !outputs.has(file) && !previous.has(file)) await unlink(resolve(runtime,file));
}
console.log('Built', [...outputs].map(file=>basename(file)).join(', '));
