const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const crypto=require('node:crypto');
function setup(){const code=fs.readFileSync('src/main.js','utf8').split('async function doRoll')[0].replace(/^import .*\n/gm,'');const ctx=vm.createContext({crypto,URLSearchParams,location:{search:''},window:{parent:null},document:{querySelector:()=>({innerHTML:''})},localStorage:{setItem(){}}});ctx.window.parent=ctx.window;vm.runInContext(code,ctx);return ctx;}
test('group roll shares result and modifier, not health or turn IDs',()=>{const c=setup();vm.runInContext(`add('Goblin','a');add('Goblin','b');add('Orc','c');state.units[1].hp=3;groupRoll(state.units[0],2);`,c);assert.equal(vm.runInContext('state.units[0].init===state.units[1].init&&state.units[1].mod===2&&state.units[1].hp===3&&state.units[2].init===0&&state.units[0].id!==state.units[1].id&&logs.length===1',c),true)});
test('clear resets combat but keeps settings and feed',async()=>{const c=setup();await vm.runInContext(`add('Goblin','a');state.round=3;state.active=state.units[0].id;state.global.hideRolls=true;logs.push({});clearAll()`,c);assert.equal(vm.runInContext('state.units.length===0&&state.round===0&&state.active===null&&state.global.hideRolls&&logs.length===1',c),true)});
test('remove active token advances without deleting other combatants',()=>{const c=setup();vm.runInContext(`add('Goblin','a');add('Goblin','b');state.round=1;state.active=state.units[0].id;remove(state.active)`,c);assert.equal(vm.runInContext('state.units.length===1&&state.active===state.units[0].id&&state.round===1',c),true)});
test('removal by exact token ID preserves identical creatures',()=>{const c=setup();vm.runInContext(`add('Goblin','a');add('Goblin','b');add('Goblin','c');const target=state.units.find(u=>u.token==='b');remove(target.id)`,c);assert.equal(vm.runInContext(`state.units.map(u=>u.token).join(',')`,c),'a,c')});
test('mailbox drains eight tokens, removes exactly one, and supports repeated re-add without events',async()=>{
 const c=setup();const KEY='com.phantominitiative.tracker', key=KEY+'/imports/gm', ack=KEY+'/consumed/gm';
 const items=Array.from({length:8},(_,i)=>({id:'t'+i,name:'Goblin',layer:'CHARACTER'}));
 let metadata={}; c.OBR={room:{getMetadata:async()=>metadata,setMetadata:async patch=>{metadata={...metadata,...patch}}},scene:{isReady:async()=>true,items:{getItems:async()=>items}}};
 vm.runInContext("demo=false;me='gm';ready=true",c);
 const drain=()=>vm.runInContext('consumeImports()',c);
 metadata[key]=[{id:'batch',action:'add',items:items.map(({id})=>({id}))}];await drain();
 assert.equal(vm.runInContext('state.units.length',c),8);
 for(let i=0;i<12;i++){
  metadata[key]=[{id:'remove'+i,action:'remove',items:[{id:'t3'}]}];await drain();assert.equal(vm.runInContext('state.units.length',c),7);
  metadata[key]=[{id:'add'+i,action:'add',items:[{id:'t3'}]}];await drain();assert.equal(vm.runInContext('state.units.length',c),8);assert.equal(metadata[ack].length,1);
 }
 await drain();assert.equal(vm.runInContext('state.units.length',c),8);
});
