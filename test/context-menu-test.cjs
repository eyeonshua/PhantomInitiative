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
 const src=fs.readFileSync('src/background.js','utf8').split('// Local overlays')[0].replace(/^import .*\n/,'');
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
