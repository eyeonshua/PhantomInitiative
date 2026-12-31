import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,relative} from 'node:path';
const read=file=>readFileSync(file,'utf8');
const pkg=JSON.parse(read('package.json'));
const manifest=JSON.parse(read('dist/manifest.json'));
assert.equal(pkg.version,manifest.version);
const version=pkg.version.replaceAll('.','');
const root=resolve('dist');
function asset(url){
 const path=resolve(root,'.'+new URL(url,'https://localhost/').pathname);
 assert(!relative(root,path).startsWith('..')&&existsSync(path),url);
 return path;
}
for(const url of [manifest.icon,manifest.action.icon,'/skull-dead.png'])asset(url);
assert(readFileSync(asset('/skull-dead.png')).equals(readFileSync('public/skull-dead.png')));
for(const url of [manifest.action.popover,manifest.background_url]){
 assert.equal(new URL(url,'https://localhost').searchParams.get('v'),version);
 const html=read(url.startsWith('/?')?asset('/index.html'):asset(url));
 const scripts=[...html.matchAll(/<script[^>]*src="([^"]+)"/g)];
 assert(scripts.length>0);
 for(const [,file] of scripts)assert(asset(file).endsWith('.js')&&file.startsWith('/assets/'));
 for(const [,file] of html.matchAll(/<link[^>]*href="([^"]+)"/g))asset(file);
}
assert(read('index.html').includes(read('src/style.css').trim()));
assert(read('README.md').includes('v'+pkg.version));
console.log('Release checks passed for '+manifest.name+' v'+pkg.version);
