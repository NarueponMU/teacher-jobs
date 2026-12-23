// Runs after `next build`. Vercel ships only the files Next lists for each route (*.nft.json),
// so a route that loads pg without listing it builds, deploys, and then cannot reach the database.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const app = '.next/server/app';
const loadsPg = /\b(?:import|require)\(\s*(?:\/\*.*?\*\/\s*)?["']pg["']\s*\)/;
const lists = (await readdir(app, { recursive: true })).filter(name => name.endsWith('.nft.json'));
const missing: string[] = [];
let checked = 0;
for (const name of lists) {
    const list = path.join(app, name);
    const entry = list.replace(/\.nft\.json$/, '');
    const { files } = JSON.parse(await readFile(list, 'utf8')) as { files: string[] };
    const shipped = files.map(file => path.join(path.dirname(list), file));
    const code = [entry, ...shipped.filter(file => file.startsWith('.next/server/') && file.endsWith('.js'))];
    const sources = await Promise.all(code.map(file => readFile(file, 'utf8')));
    if (!sources.some(source => loadsPg.test(source)))
        continue;
    checked++;
    if (!shipped.includes('node_modules/pg/package.json'))
        missing.push(name.replace(/\.js\.nft\.json$/, ''));
}
if (!checked)
    throw new Error('No built route loads pg. Either the build is incomplete or this check no longer recognizes how pg is loaded.');
if (missing.length)
    throw new Error(`These routes load pg, but Next does not ship it with them:\n  ${missing.join('\n  ')}\nKeep the pg import in src/lib/db.ts visible to the bundler.`);
console.log(`pg ships with all ${checked} routes that use it.`);
