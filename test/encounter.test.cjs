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

test('signed HP uses temporary HP first, plain numbers set HP and healing caps',()=>{
 const c=setup(),u={hp:20,max:25,temp:15,ac:12};
 c.setHP(u,'-10');assert.deepEqual([u.hp,u.temp],[20,5]);
 c.setHP(u,'-10');assert.deepEqual([u.hp,u.temp],[15,0]);
 c.setHP(u,'+20');assert.equal(u.hp,25);
 c.setHP(u,'-200');assert.equal(u.hp,0);
 c.updateStats(u,{temp:3,hp:'12',ac:14});
 c.updateStats(u,{hp:'-5'});
 assert.deepEqual(u,{hp:10,max:25,temp:0,ac:14});
 c.updateStats(u,{hp:'invalid',temp:40});assert.equal(u.temp,0);
 assert.throws(()=>c.setHP(u,''));
});
test('dice boundaries and compact results',()=>{
 const c=setup();
 for(const [expr,n,s,mod] of [['999d20',999,20,0],['1d999',1,999,0],['999d999-10',999,999,-10],['d1',1,1,0]]){
  const r=c.roll(expr);
  assert.equal(r.values.length,n);
  assert.ok(r.values.every(v=>Number.isInteger(v)&&v>=1&&v<=s));
  assert.equal(r.total,r.values.reduce((a,b)=>a+b,mod));
  assert.equal(c.rollDetails(r).includes('<details>'),n>12);
 }
 for(const invalid of ['0d10','1d0','1000d6','1d1000','2.5d20'])assert.throws(()=>c.roll(invalid));
});

test('GM edits update matching copies and leave TEMP and unrelated creatures alone',()=>{
 const c=setup();
 vm.runInContext(`
  for(const id of ['a','b','c'])add('Water Weird',id);
  add('Water Weird 7','d');add('Orc','e');
  const [a,b,c,d,e]=state.units;
  editField(b,'max','50');editField(b,'ac',17);
  editField(c,'mod',3);editField(b,'init',11);editField(b,'temp',6);
 `,c);
 assert.equal(vm.runInContext('[a,b,c].every(x=>x.hp===50&&x.max===50&&x.ac===17&&x.init===11&&x.mod===3)',c),true);
 assert.equal(vm.runInContext('a.temp===0&&b.temp===6&&c.temp===0&&d.hp===10&&e.ac===10',c),true);
 vm.runInContext("editField(c,'hp','-5')",c);
 assert.equal(vm.runInContext('a.hp===50&&b.hp===50&&b.temp===6&&c.hp===45',c),true);
 vm.runInContext("editField(a,'hp','+20');editField(c,'max',30);editField(b,'linked',false);editField(c,'hp','-7');editField(b,'linked',true)",c);
 assert.equal(vm.runInContext('a.hp===30&&b.hp===30&&c.hp===23&&c.max===30',c),true);
});
test('player group changes respect ownership, stats permission and GM-only fields',()=>{
 const c=setup();
 vm.runInContext(`
  add('Wolf','a','','p');add('Wolf','b','','p');add('Wolf','c','','q');
  const [a,b,c]=state.units;b.hp=4;
  playerEdit('p',{id:a.id,stats:{temp:5,xp:200,max:50}});
  playerEdit('p',{id:b.id,stats:{ac:16}});
  playerEdit('p',{id:b.id,mode:'save',mod:4});
  playerEdit('p',{id:c.id,stats:{hp:0}});
 `,c);
 assert.equal(vm.runInContext('a.temp===5&&b.temp===0&&b.hp===4&&a.max===10&&!("xp" in a)&&a.ac===16&&b.ac===16&&c.ac===10&&a.mod===4&&c.mod===0&&c.hp===10',c),true);
 vm.runInContext("playerEdit('p',{id:a.id,stats:{hp:'-3'}});state.permissions.p={stats:false,edit:false};playerEdit('p',{id:a.id,stats:{hp:0}});playerEdit('p',{id:a.id,init:99})",c);
 assert.equal(vm.runInContext("a.temp===2&&a.hp===10&&b.hp===4&&a.init===0&&view('p').units.every(u=>!('xp' in u))",c),true);
});

test('linked MAX follows full health and preserves injured, zero and temporary HP',()=>{
 const c=setup();
 vm.runInContext(`
  for(const id of ['a','b','c'])add('Water Weird',id);
  const [a,b,d]=state.units;
  editField(b,'hp','6');editField(d,'hp','0');editField(d,'temp',7);
  editField(d,'max',50);editField(b,'hp','+2');
 `,c);
 assert.ok(vm.runInContext('a.hp===50&&b.hp===8&&d.hp===0&&d.temp===7&&state.units.every(x=>x.max===50)',c));
 vm.runInContext("editField(d,'hp','100');editField(a,'linked',false);editField(a,'max',40)",c);
 assert.ok(vm.runInContext('a.hp===40&&a.max===40&&b.hp===8&&b.max===50&&d.hp===50&&d.max===50',c));
});
test('a combined player save shares only AC across owned copies',()=>{
 const c=setup();
 vm.runInContext(`
  add('Wolf','a','','p');add('Wolf','b','','p');
  const [a,b]=state.units;
  playerEdit('p',{id:b.id,stats:{ac:15,temp:2,hp:'-5'}});
 `,c);
 assert.ok(vm.runInContext('a.ac===15&&b.ac===15&&a.hp===10&&b.hp===7&&b.temp===0',c));
});

test('expanded GM editor retains HP, MAX, AC and TEMP without XP',()=>{
 const c=setup();
 const html=vm.runInContext("add('Wolf');expanded.add(state.units[0].id);render();app.innerHTML",c);
 for(const k of ['hp','max','ac','temp'])assert.ok(html.includes('data-field="'+k+'"'));
 assert.doesNotMatch(html,/data-field="xp"/);
});

test('Roll All groups linked tokens, applies each modifier and excludes player copies',()=>{
 const c=setup();
 vm.runInContext(`
  me='gm';state.global.excludePlayers=true;
  add('Wolf','a','','gm');add('Wolf','b');add('Wolf','c','','player');add('Bat','d');
  const [a,b,p,d]=state.units;a.mod=4;b.mod=-1;p.init=17;d.mod=3;
  let rolls=0;Math.random=()=>++rolls/10;
  rollAll();
 `,c);
 const check=code=>assert.ok(vm.runInContext(code,c));
 check('rolls===2&&a.init===7&&b.init===2&&p.init===17&&d.init===8');
 vm.runInContext("startCombat();rollAll()",c);
 check('pendingRoll&&rolls===2&&state.active===p.id');
 vm.runInContext('rollAll(pendingRoll)',c);
 check('rolls===4&&a.init===11&&p.init===17&&state.active===p.id&&state.round===1');
 vm.runInContext("editField(a,'linked',false);rollAll();rollAll(pendingRoll)",c);
 check('rolls===7');
});
test('zero initiative needs confirmation and private bulk rolls stay local',()=>{
 const c=setup();
 vm.runInContext(`add('A');editField(state.units[0],'init',0);state.global.hideRolls=true;demo=false;rollAll()`,c);
 assert.ok(vm.runInContext("!!pendingRoll&&!logs.length",c));
 vm.runInContext('rollAll(pendingRoll)',c);
 assert.ok(vm.runInContext("logs.length===1&&logs[0].private",c));
 vm.runInContext("role='PLAYER';rollAll()",c);
 assert.ok(vm.runInContext('!pendingRoll&&logs.length===1',c));
});
test('turns skip dead entries across round boundaries, preserve death saves and rejoin on healing',()=>{
 const c=setup();
 const check=code=>assert.ok(vm.runInContext(code,c));
 vm.runInContext(`
  me='gm';add('Wolf','a','','gm');add('Knight','b','','p');add('Bat','c');add('Orc','d');
  const [a,b,d,e]=state.units;a.hp=b.hp=e.hp=0;startCombat()
 `,c);
 check('state.active===b.id');
 vm.runInContext('step(1);step(1)',c);
 check('state.active===b.id&&state.round===2');
 vm.runInContext('step(-1)',c);check('state.active===d.id&&state.round===1');
 vm.runInContext("state.global.keepPlayers=false;step(1)",c);check('state.active===d.id&&state.round===2');
 vm.runInContext("editField(a,'hp','+5');step(1)",c);check('state.active===a.id&&state.round===3');
 vm.runInContext("state.global.skipDead=false;step(1)",c);check('state.active===b.id');
});
test('removal and a fully skipped roster do not cause a loop or phantom rounds',async()=>{
 const c=setup();
 vm.runInContext("add('A');add('B');add('C');const [a,b,d]=state.units;b.hp=0;startCombat();remove(a.id)",c);
 assert.ok(vm.runInContext('state.active===d.id',c));
 await vm.runInContext("mutate(()=>editField(d,'hp','0'))",c);
 vm.runInContext('step(1);step(-1)',c);
 assert.ok(vm.runInContext('state.active===null&&state.round===1',c));
 await vm.runInContext("mutate(()=>editField(b,'hp','+1'))",c);
 assert.ok(vm.runInContext('state.active===b.id&&state.round===1',c));
});
test('map selection highlights exact token IDs without changing active combatant or rerendering',()=>{
 const c=setup();
 vm.runInContext(`
  add('Wolf','a');add('Wolf','b');startCombat();render();
  const old=app.innerHTML,rows=['a','b'].map(token=>({dataset:{token},classList:{toggle(k,v){this[k]=v}}}));
  app.querySelectorAll=()=>rows;showSelection(['b']);
 `,c);
 assert.ok(vm.runInContext('!rows[0].classList.mapSelected&&rows[1].classList.mapSelected&&old===app.innerHTML&&state.active===state.units[0].id',c));
 vm.runInContext("showSelection(['a','b']);render()",c);
 assert.equal(vm.runInContext("app.innerHTML.match(/mapSelected/g).length",c),2);
 vm.runInContext('showSelection(undefined);render()',c);
 assert.ok(vm.runInContext("!app.innerHTML.includes('mapSelected')",c));
});

test('hidden initiative stays out of all public initiative messages',()=>{
 const c=setup(),sent=[];
 c.OBR={broadcast:{sendMessage:async(_,data)=>sent.push(data)}};
 vm.runInContext(`
  demo=false;party=[{role:'PLAYER',id:'p'}];
  add('Secret','a');add('Secret','b');const first=state.units[0];
  state.global.hideUntilStart=true;
  rollAll();groupRoll(first,1);initiativeRoll(first,2);
  startCombat();state.permissions.p={initiative:false};
  groupRoll(first,2);initiativeRoll(first,2,false);rollAll();rollAll(pendingRoll);
  state.permissions.p.initiative=true;state.global.initiative=false;
  initiativeRoll(first,0);
 `,c);
 assert.equal(sent.length,0);
 assert.ok(vm.runInContext('logs.length>=7&&logs.every(r=>r.private)',c));
 vm.runInContext('state.global.initiative=true;rollAll();rollAll(pendingRoll)',c);
 assert.equal(sent.length,1);assert.equal(sent[0].initiativeBatch.length,2);
 assert.deepEqual(Array.from(sent[0].initiativeBatch,r=>r.mod),[0,2]);
 assert.equal(sent[0].initiativeBatch[0].values[0],sent[0].initiativeBatch[1].values[0]);
});

test('50 combatants and six player views survive edits, round wrap and GM reload',async()=>{
 const c=setup(),store=new Map();
 c.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 await vm.runInContext(`
  me='dm';party=Array.from({length:6},(_,i)=>({id:'p'+i,role:'PLAYER'}));
  for(let i=0;i<50;i++)add(i<6?'Hero '+i:'Bandit '+(i%4),'token'+i,'',i<6?'p'+i:me);
  state.global.shareHP=state.global.shareAC=true;
  rollAll();startCombat();const original=state.active;
  for(let i=0;i<50;i++)step(1);
  editField(state.units[15],'hp','-4');
  publish()
 `,c);
 assert.ok(vm.runInContext(`
  state=blank();load();
  state.round===2&&state.active===original&&state.units[15].hp===6&&
  party.every(p=>{const rows=view(p.id).units;return rows.length===50&&
    new Set(rows.map(r=>r.token)).size===50&&rows.filter(r=>r.hp!==undefined).length===1&&
    rows.find(r=>r.token==='token15').hud.hp===6})
 `,c));
});
