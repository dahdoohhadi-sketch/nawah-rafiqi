import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const templatePath = path.join(root, 'dist', 'index.html');
const entryPath = path.join(root, 'dist-ssr', 'entry-server.js');

const template = fs.readFileSync(templatePath, 'utf8');
const mod = await import(pathToFileURL(entryPath).href);
const appHtml = mod.render();

if (!template.includes('<!--app-html-->')) {
  throw new Error('Missing <!--app-html--> placeholder in dist/index.html');
}

const finalHtml = template.replace('<!--app-html-->', () => appHtml);
fs.writeFileSync(templatePath, finalHtml, 'utf8');
console.log(`Prerendered dist/index.html (${appHtml.length} chars of Arabic semantic HTML).`);
