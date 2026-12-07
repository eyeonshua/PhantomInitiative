const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const crypto=require('node:crypto');
const KEY='com.phantominitiative.tracker';
const tracked=KEY+'/trackedTokens', imports=KEY+'/imports/gm', consumed=KEY+'/consumed/gm';
function matches(menu,id){
 const f=menu.icons[0].filter;
 const item={id,layer:'CHARACTER'};
 const match=r=>r.operator==='!='?item[r.key]!==r.value:item[r.key]===r.value;
 return f.every.every(match)&&(!f.some||f.some.some(match));
}
test('button-import membership, queued removal, and re-add rebuild complementary menus',async()=>{
 const menus=new Map();let metadata={},ready,changed,tick;
 const OBR={onReady(fn){ready=fn},player:{getRole:async()=> 'GM',getId:async()=> 'gm'},room:{getMetadata:async()=>metadata,setMetadata:async patch=>{metadata={...metadata,...patch}},onMetadataChange(fn){changed=fn}},contextMenu:{create:async menu=>{assert.ok(!menus.has(menu.id));menus.set(menu.id,menu)},remove:async id=>{menus.delete(id)}},notification:{show:async()=>{}}};
 const src=fs.readFileSync('src/background.js','utf8').split('// Local overlays')[0].replace(/^import .*\n/,'');
 const context=vm.createContext({OBR,crypto,console,setInterval:fn=>{tick=fn},startSceneWatch:async()=>{}});
 vm.runInContext(src,context);await ready();
 const visible=id=>[...menus.values()].filter(m=>matches(m,id)).map(m=>m.id.split('/').pop());
 assert.deepEqual(visible('a'),['add-token']);
 // Same metadata field published by main.js's Selected Map Tokens handler.
 metadata={[tracked]:['a','b']};await changed(metadata);await tick();
 assert.deepEqual(visible('a'),['remove-token']);assert.deepEqual(visible('c'),['add-token']);
 await menus.get(KEY+'/remove-token').onClick({items:[{id:'a',layer:'CHARACTER'}]});
 assert.equal(metadata[imports][0].action,'remove');assert.deepEqual(Array.from(metadata[imports][0].items,i=>i.id),['a']);
 await changed(metadata);await tick();assert.deepEqual(visible('a'),['add-token']);assert.deepEqual(visible('b'),['remove-token']);
 metadata={...metadata,[tracked]:['b'],[consumed]:[metadata[imports][0].id]};await changed(metadata);await tick();
 assert.deepEqual(visible('a'),['add-token']);assert.deepEqual(visible('b'),['remove-token']);
 metadata={...metadata,[tracked]:[]};await changed(metadata);await tick();assert.deepEqual(visible('b'),['add-token']);
});
