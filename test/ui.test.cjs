const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('tracker has inline compact styling without a separate stylesheet dependency',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const js=fs.readFileSync('src/main.js','utf8');
 const css=html.match(/<style id="phantom-styles">([\s\S]*?)<\/style>/)?.[1];
 assert.ok(css); assert.match(css,/\.portrait\{width:32px;height:32px/);
 assert.match(css,/--accent:#bc9cff/); assert.match(css,/\.unitline\{display:flex/);
 assert.doesNotMatch(js,/import\s+['"]\.\/style\.css/);
 assert.ok(js.includes('<h1>Phantom Initiative</h1>')); assert.match(js,/data-action="clear"/);
});
test('release versions and popover URL match',()=>{
 const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
 const manifest=read('public/manifest.json'), pkg=read('package.json'), lock=read('package-lock.json');
 assert.equal(manifest.version,'1.0.0'); assert.equal(pkg.version,manifest.version);
 assert.equal(lock.version,pkg.version); assert.equal(lock.packages[''].version,pkg.version);
 assert.equal(manifest.action.popover,'/?v=100');
});
test('scrollbar is styled inline and background URL is versioned',()=>{const html=fs.readFileSync('index.html','utf8');assert.match(html,/scrollbar-color:#686e82 transparent/);assert.match(html,/::-webkit-scrollbar-thumb/);assert.equal(JSON.parse(fs.readFileSync('public/manifest.json')).background_url,'/background.html?v=100')});
test('player navigation respects permissions and hides GM controls',()=>{
 const vm=require('node:vm');
 const app={innerHTML:''};
 const ctx=vm.createContext({document:{querySelector:()=>app},window:{},location:{search:''},URLSearchParams});
 const src=fs.readFileSync('src/main.js','utf8').replace(/^import .*\n/,'').split('async function doRoll')[0];
 vm.runInContext(src+`
 role='PLAYER';me='p';
 shared.views.p={units:[{name:'Knight',id:'a',owner:'p',init:15,hp:19,max:20,ac:16}],permissions:{stats:true,edit:true,dice:false},active:'a',round:2};
 expanded.add('a');render();`,ctx);
 assert.match(app.innerHTML,/data-stats="a"/);
 assert.match(app.innerHTML,/Round 2/);
 assert.doesNotMatch(app.innerHTML,/data-action="(settings|clear|next|tokens)"/);
 vm.runInContext("tab='dice';render()",ctx);
 assert.match(app.innerHTML,/Roll feed/);
 assert.doesNotMatch(app.innerHTML,/id="dice"/);
 vm.runInContext("shared.views.p.permissions.dice=true;render()",ctx);
 assert.match(app.innerHTML,/id="dice"/);
});
