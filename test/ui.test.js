const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('tracker has inline compact styling without a separate stylesheet dependency',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const js=fs.readFileSync('src/main.js','utf8');
 const css=html.match(/<style id="phantom-styles">([\s\S]*?)<\/style>/)?.[1];
 assert.ok(css); assert.match(css,/\.portrait\{width:32px;height:32px/);
 assert.match(css,/background:#e51b35/); assert.match(css,/\.unitline\{display:flex/);
 assert.doesNotMatch(js,/import\s+['"]\.\/style\.css/);
 assert.match(js,/<small>PHANTOM \/ COMBAT SYSTEM<\/small>/); assert.match(js,/data-action="clear"/);
});
test('release versions and popover URL match',()=>{
 const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
 const manifest=read('public/manifest.json'), pkg=read('package.json'), lock=read('package-lock.json');
 assert.equal(manifest.version,'0.5.5'); assert.equal(pkg.version,manifest.version);
 assert.equal(lock.version,pkg.version); assert.equal(lock.packages[''].version,pkg.version);
 assert.equal(manifest.action.popover,'/?v=055');
});
test('scrollbar is styled inline and background URL is versioned',()=>{const html=fs.readFileSync('index.html','utf8');assert.match(html,/scrollbar-color:#e51b35 #171717/);assert.match(html,/::-webkit-scrollbar-thumb/);assert.equal(JSON.parse(fs.readFileSync('public/manifest.json')).background_url,'/background.html?v=055')});
