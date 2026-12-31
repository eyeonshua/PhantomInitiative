const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const crypto=require('node:crypto');
const KEY='com.phantominitiative.tracker';
const tracked=KEY+'/trackedTokens', imports=KEY+'/imports/gm', consumed=KEY+'/consumed/gm';
function matches(menu,items){
 const f=menu.icons[0].filter;
 const match=(item,r)=>{const value=Array.isArray(r.key)?r.key.reduce((v,k)=>v?.[k],item):item[r.key];return r.operator==='!='?value!==r.value:value===r.value};
 return items.every(item=>f.every.every(r=>match(item,r)))&&(!f.some||items.some(item=>f.some.every(r=>match(item,r))));
}
test('bulk and single context menus track membership and allow repeated removal',async()=>{
 const menus=new Map();let metadata={},ready,changed,tick;
 const items=Array.from({length:8},(_,i)=>({id:'t'+i,layer:'CHARACTER',metadata:{}}));
 const OBR={onReady(fn){ready=fn},player:{getRole:async()=> 'GM',getId:async()=> 'gm'},room:{getMetadata:async()=>metadata,setMetadata:async patch=>{metadata={...metadata,...patch}},onMetadataChange(fn){changed=fn}},scene:{isReady:async()=>true,onReadyChange(){},items:{getItems:async()=>items,updateItems:async(ids,fn)=>fn(items.filter(i=>ids.includes(i.id))),onChange(){}}},contextMenu:{create:async menu=>{assert.ok(!menus.has(menu.id));menus.set(menu.id,menu)}},notification:{show:async()=>{}}};
 const src=fs.readFileSync('src/background.js','utf8').split('// Local overlays')[0].replace(/^import .*\n/gm,'');
 vm.runInContext(src,vm.createContext({OBR,crypto,console,setInterval:fn=>{tick=fn},startSceneWatch:async()=>{}}));await ready();
 const visible=selection=>[...menus.values()].filter(m=>matches(m,selection)).map(m=>m.id.split('/').pop());
 const click=(action,selection)=>menus.get(KEY+'/'+action+'-token').onClick({items:selection});
 assert.deepEqual(visible(items),['add-token']);
 await click('add',items);assert.equal(metadata[imports][0].items.length,8);assert.deepEqual(visible(items),['remove-token']);
 metadata={...metadata,[tracked]:items.map(i=>i.id),[consumed]:[metadata[imports][0].id]};await changed();await tick();
 for(let i=0;i<4;i++){
  await click('remove',items);assert.equal(metadata[imports][0].items.length,8);assert.deepEqual(visible(items),['add-token']);
  metadata={...metadata,[tracked]:[],[consumed]:[metadata[imports][0].id]};await changed();await tick();
  await click('add',items);assert.deepEqual(visible(items),['remove-token']);
  metadata={...metadata,[tracked]:items.map(i=>i.id),[consumed]:[metadata[imports][0].id]};await changed();await tick();
 }
 await click('remove',[items[0]]);assert.deepEqual(visible([items[0]]),['add-token']);assert.deepEqual(visible(items),['remove-token']);assert.deepEqual(visible([items[1]]),['remove-token']);
});

test('skulls attach once per dead token, respect visibility and clear on healing or disable',async()=>{
 let local=[{id:'previous',type:'PATH',metadata:{[KEY+'/skull']:true},attachedTo:'a'},
 {id:'legacy',type:'IMAGE',metadata:{[KEY+'/skull']:true},attachedTo:'a',image:{url:'skull-dead.svg'}}];
 const scene={grid:{getDpi:async()=>150},local:{
  getItems:async()=>local,addItems:async items=>local.push(...items),
  deleteItems:async ids=>{local=local.filter(i=>!ids.includes(i.id))}
 }};
 function buildImage(image,grid){
  const item={id:crypto.randomUUID(),type:'IMAGE',image,grid};
  const builder={build:()=>item};
  for(const key of ['name','layer','position','scale','attachedTo','disableAttachmentBehavior','locked','disableHit','metadata']){
   builder[key]=v=>{item[key]=v;return builder};
  }
  return builder;
 }
 const ctx=vm.createContext({KEY,OBR:{scene},location:{href:'https://example.org/background.html'},URL,buildImage,Image:class{naturalWidth=512;naturalHeight=512;async decode(){}},
  localStorage:{getItem:()=>JSON.stringify({units:[{token:'a',hp:0},{token:'b',hp:12}]})}});
 vm.runInContext(fs.readFileSync('src/background.js','utf8').split('// Local overlays')[1].split('\n').slice(1).join('\n'),ctx);
 const data={showSkulls:true,views:{p:{units:[{token:'a',health:'Dead'},{token:'b',health:null}]}}};
 const items=['a','b'].map(id=>({id,position:{x:75,y:75},layer:'CHARACTER',visible:true}));
 const sync=async(gm=false)=>ctx.syncSkulls(items,ctx.deadTokens({[KEY]:data},gm,'p'),gm);
 await sync();assert.equal(local.length,1);const skull=local[0];
 assert.equal(skull.attachedTo,'a');assert.equal(skull.layer,'ATTACHMENT');
 assert.equal(skull.type,'IMAGE');
 assert.equal(skull.image.mime,'image/png');
 assert.equal(skull.image.url,'https://example.org/skull-dead.png?v=072');
 assert.equal(skull.grid.dpi,150);assert.equal(skull.grid.offset.x,256);
 assert.equal(skull.grid.offset.y,256);assert.equal(skull.image.width,512);
 assert.equal(skull.position.x,75);assert.equal(skull.position.y,75);
 assert.ok(Math.abs(skull.scale.x*512-102)<1e-6);
 assert.equal(skull.disableHit,true);
 items[0].position.x=200;await sync();assert.equal(local[0].id,skull.id);
 items[0].scale={x:2,y:2};await sync();assert.equal(local.length,1);
 assert.ok(Math.abs(local[0].scale.x*512-204)<1e-6);
 data.views.p.units[0].health='Healthy';await sync();assert.equal(local.length,0);
 items[0].visible=false;data.views.p.units[0].health='Dead';await sync();assert.equal(local.length,0);
 await sync(true);assert.equal(local.length,1);
 data.showSkulls=false;await sync(true);assert.equal(local.length,0);
});

test('unavailable PNG warns once and skips the map image',async()=>{
 let warnings=0;
 const ctx=vm.createContext({KEY,URL,location:{href:'https://example.org/background.html'},
   OBR:{notification:{show(){warnings++}}},console:{warn(){}},setTimeout(){},
   Image:class{async decode(){throw Error('missing')}}});
 const source=fs.readFileSync('src/background.js','utf8');
 vm.runInContext(source.slice(source.indexOf('const skullUrl'),source.indexOf('const SKULL=')),ctx);
 assert.equal(await ctx.checkSkull(true),false);
 assert.equal(await ctx.checkSkull(true),false);
 assert.equal(warnings,1);
});

test('restoring a deleted token clears its stale deletion and preserves other removals',()=>{
 const code=fs.readFileSync('src/background.js','utf8');
 const ctx=vm.createContext({KEY});
 vm.runInContext(code.slice(code.indexOf('function deletedAfterScan'),code.indexOf('async function startSceneWatch')),ctx);
 const m={[tracked]:['a','b','c'],[KEY+'/deleted']:['a','b','obsolete']};
 assert.deepEqual([...ctx.deletedAfterScan(m,new Set(['a']),['c','untracked'])],['b','c']);
});
