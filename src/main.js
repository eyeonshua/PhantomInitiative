import OBR from '@owlbear-rodeo/sdk';
import './style.css';
const KEY='com.phantominitiative.tracker', REQUEST=KEY+'/request', DICE=KEY+'/dice', ROOM_KEY=KEY+'/room-key';
const defaults={edit:true,dice:true,initiative:true,health:true,turn:true};
const blank=()=>({units:[],round:0,active:null,permissions:{},global:{initiative:true,health:true}});
let state=blank(), shared={views:{},members:[]}, me='', role='GM', party=[], room='demo', demo=!new URLSearchParams(location.search).has('obr')&&window.parent===window, logs=[], settings=false, notice='', queue=Promise.resolve(), ready=demo, expanded=new Set(), unsub=[];
const app=document.querySelector('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const sorted=()=>[...state.units].sort((a,b)=>b.init-a.init||a.order-b.order);
const perms=id=>({...defaults,...state.permissions[id],initiative:state.global.initiative&& (state.permissions[id]?.initiative??true),health:state.global.health&&(state.permissions[id]?.health??true)});
const condition=u=>u.hp<=0?'Dead':u.hp<=u.max/2?'Bloodied':'Healthy';
const portrait=u=>{const url=String(u.image||'');return /^https?:\/\//i.test(url)?`<img class="portrait" src="${esc(url)}" alt="" referrerpolicy="no-referrer">`:`<span class="portrait fallback">${esc((u.name||'?').slice(0,2).toUpperCase())}</span>`};
const storageKey=()=>KEY+':'+room+':'+me;
function load(){try{state=JSON.parse(localStorage.getItem(storageKey()))||blank()}catch{state=blank()}}
function view(id){const p=perms(id);return {permissions:p,round:state.round,active:p.turn?state.active:null,units:sorted().map(u=>({id:u.id,name:u.name,owner:u.owner,image:u.image||'',init:p.initiative?u.init:null,health:p.health?condition(u):null}))}}
async function publish(){if(!ready)return;localStorage.setItem(storageKey(),JSON.stringify(state)); if(!demo){const views=Object.fromEntries(party.filter(p=>p.role!=='GM').map(p=>[p.id,view(p.id)]));await OBR.room.setMetadata({[KEY]:{views,members:party.map(p=>p.id)}})}}
function consumeImports(metadata){
  if(role!=='GM'||!ready||demo)return;
  const key=KEY+'/imports/'+me;
  const requests=metadata[key];
  if(!Array.isArray(requests)||!requests.some(r=>r?.id&&!(state.importedRequests||[]).includes(r.id)))return;
  mutate(()=>{
    state.importedRequests??=[];
    for(const r of requests){
      if(!r?.id||state.importedRequests.includes(r.id)||!Array.isArray(r.items))continue;
      for(const item of r.items)if(item?.id)add(item.name,item.id,item.image||'');
      state.importedRequests.push(r.id);
    }
  });
}
function mutate(fn){if(role!=='GM'||!ready)return;queue=queue.then(async()=>{fn();render();await publish()}).catch(fail)}
function fail(e){notice=String(e?.message||e);render()}
function add(name,token=null,image=''){const existing=token&&state.units.find(u=>u.token===token);if(existing){existing.image=image||existing.image;return;}state.units.push({id:crypto.randomUUID(),name:name||'Creature',token,image,init:0,hp:10,max:10,ac:10,owner:'',order:Date.now()+state.units.length})}
function step(delta){const list=sorted();if(!list.length||!state.round)return;let i=list.findIndex(u=>u.id===state.active);if(i<0)i=0;let j=i+delta;if(j>=list.length){j=0;state.round++}if(j<0){if(state.round<=1)return;state.round--;j=list.length-1}state.active=list[j].id}
function remove(id){const list=sorted(),i=list.findIndex(u=>u.id===id);if(state.active===id){state.active=list[i+1]?.id||list[0]?.id||null;if(i===list.length-1&&list.length>1)state.round++}state.units=state.units.filter(u=>u.id!==id);if(!state.units.length){state.active=null;state.round=0}}
function roll(expr){const m=/^(\d{0,2})d(4|6|8|10|12|20|100)([+-]\d{1,6})?$/i.exec(expr.replace(/\s/g,''));if(!m)throw Error('Use dice notation such as 2d6+3.');const n=Number(m[1]||1),s=Number(m[2]),mod=Number(m[3]||0);if(n<1||n>50)throw Error('Roll 1–50 dice.');const values=Array.from({length:n},()=>Math.floor(Math.random()*s)+1);return {expr,values,mod,total:values.reduce((a,b)=>a+b,mod)}}
function log(r){logs.unshift(r);logs=logs.slice(0,30);render()}
const input=(id,field,value,label)=>`<label>${label}<input type="number" data-id="${esc(id)}" data-field="${field}" value="${esc(value)}"></label>`;
function render(){const gm=role==='GM',v=gm?{units:sorted(),round:state.round,active:state.active,permissions:defaults}:shared.views?.[me]||{units:[],round:0,active:null,permissions:{}};const p=v.permissions;const active=v.units.find(u=>u.id===v.active);app.innerHTML=`<header><small>PHANTOM / COMBAT SYSTEM</small><h1>PHANTOM INITIATIVE</h1></header><div class="row spread"><span class="tag">${gm?'GAME MASTER':'PLAYER'}${demo?' / LOCAL DEMO':''}</span>${gm?'<button data-action="settings">⚙ Settings</button>':''}</div>${notice?`<p class="notice">${esc(notice)}</p>`:''}${!gm&&!shared.views?.[me]?'<p class="muted">Waiting for the GM to open the tracker and sync your view.</p>':''}<section class="turn">ROUND ${v.round||'—'} · ${esc(active?.name|| (v.round?'TURN HIDDEN':'STANDBY'))}</section>${gm?`<div class="row"><button class="primary" data-action="start" ${state.round||!state.units.length?'disabled':''}>Start</button><button data-action="prev" ${!state.round?'disabled':''}>◀ Prev</button><button class="primary" data-action="next" ${!state.round?'disabled':''}>Next ▶</button><button data-action="reset">Reset</button></div>`:''}${gm&&settings?`<section><h2>Access control</h2><label><input type="checkbox" data-global="initiative" ${state.global.initiative?'checked':''}> Show initiative globally</label><br><label><input type="checkbox" data-global="health" ${state.global.health?'checked':''}> Show health globally</label>${party.filter(x=>x.role!=='GM').map(x=>`<div class="perm"><b>${esc(x.name)}</b>${Object.keys(defaults).map(k=>`<label><input type="checkbox" data-player="${esc(x.id)}" data-perm="${k}" ${(state.permissions[x.id]?.[k]??true)?'checked':''}> ${esc(({edit:'Edit own initiative',dice:'Use dice roller',initiative:'View initiative values',health:'View health indicators',turn:'View current turn'})[k])}</label>`).join('')}</div>`).join('')}<p class="muted">Global visibility switches override individual settings.</p></section>`:''}<section><h2>Combatants / ${v.units.length}</h2>${v.units.map(u=>{const h=gm?condition(u):u.health;return `<div class="unit ${u.id===v.active?'active':''}"><div class="unitline">${portrait(u)}${gm?input(u.id,'init',u.init,'INIT'):p.edit&&u.owner===me?`<form data-init="${esc(u.id)}" class="initform"><input type="number" name="init" required aria-label="Your initiative" value="${u.init===null?'':esc(u.init)}" placeholder="INIT"><button title="Save initiative">✓</button></form>`:`<span class="initnum">${u.init===null?'—':esc(u.init)}</span>`}<div class="identity"><b title="${esc(u.name)}">${esc(u.name)}</b>${h?`<span class="health ${h.toLowerCase()}">${h}</span>`:''}</div>${gm?`<span class="statline" title="Current / maximum HP; armor class">${esc(u.hp)}/${esc(u.max)} HP<br>AC ${esc(u.ac)}</span><button class="expand" data-expand="${esc(u.id)}" aria-expanded="${expanded.has(u.id)}" title="Edit combatant">${expanded.has(u.id)?'▲':'▼'}</button>`:''}</div>${gm&&expanded.has(u.id)?`<div class="row fields">${input(u.id,'hp',u.hp,'HP')}${input(u.id,'max',u.max,'MAX')}${input(u.id,'ac',u.ac,'AC')}</div><div class="row fields"><form data-hp="${esc(u.id)}" class="row"><input name="delta" placeholder="−15 / +10" size="9" required><button>Apply</button></form><select aria-label="Assigned player" data-id="${esc(u.id)}" data-field="owner"><option value="">Unassigned</option>${party.filter(x=>x.role!=='GM').map(x=>`<option value="${esc(x.id)}" ${x.id===u.owner?'selected':''}>${esc(x.name)}</option>`).join('')}${u.owner&&!party.some(x=>x.id===u.owner)?`<option value="${esc(u.owner)}" selected>Offline player</option>`:''}</select><button data-remove="${esc(u.id)}" title="Remove combatant">×</button></div>`:''}</div>`}).join('')||'<p class="muted">No combatants yet.</p>'}${gm?'<form id="add" class="row"><input name="name" placeholder="Creature name" required maxlength="80"><button class="primary">+ Add</button></form><button style="margin-top:7px" data-action="tokens">+ Selected map tokens</button>':''}</section>${gm||p.dice?`<section><h2>Roll the dice</h2><form id="dice" class="row"><input name="expr" value="1d20" required size="12"><button class="primary">Roll!</button></form><div class="row fields">${[4,6,8,10,12,20,100].map(d=>`<button data-die="${d}">D${d}</button>`).join('')}</div></section>`:''}<section><h2>Roll feed</h2><div class="log">${logs.map(r=>`<div><b>${esc(r.name)}: ${esc(r.total)}</b> · ${esc(r.expr)} [${esc(r.values.join(', '))}] ${r.mod?esc(r.mod):''}</div>`).join('')||'<span class="muted">No rolls yet.</span>'}</div></section>`}
async function doRoll(expr){if(role!=='GM'&&!shared.views?.[me]?.permissions.dice)return;const r={...roll(expr),name:demo?'Local GM':await OBR.player.getName()};log(r);if(!demo)await OBR.broadcast.sendMessage(DICE,r,{destination:'REMOTE'})}
app.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{if(b.dataset.expand){const id=b.dataset.expand;expanded.has(id)?expanded.delete(id):expanded.add(id);render();return}if(b.dataset.die){await doRoll('1d'+b.dataset.die);return}if(b.dataset.remove){mutate(()=>remove(b.dataset.remove));return}switch(b.dataset.action){case'settings':settings=!settings;render();break;case'start':mutate(()=>{if(!state.round&&state.units.length){state.round=1;state.active=sorted()[0].id}});break;case'next':mutate(()=>step(1));break;case'prev':mutate(()=>step(-1));break;case'reset':if(confirm('Reset rounds and turn order? Combatants will remain.'))mutate(()=>{state.round=0;state.active=null});break;case'tokens':if(demo){notice='Map tokens are available inside Owlbear Rodeo.';render();break}if(role!=='GM')break;const ids=await OBR.player.getSelection()||[];const items=await OBR.scene.items.getItems(ids);mutate(()=>{for(const item of items)if(item.layer==='CHARACTER')add(item.name,item.id,item.image?.url||'')});break}}catch(err){fail(err)}});
app.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.field)mutate(()=>{const u=state.units.find(x=>x.id===d.id);if(!u)return;if(d.field==='owner')u.owner=t.value;else if(d.field==='max'){u.max=Math.max(1,Math.trunc(num(t.value,1)));u.hp=Math.min(u.hp,u.max)}else if(d.field==='hp')u.hp=clamp(Math.trunc(num(t.value)),0,u.max);else if(['init','ac'].includes(d.field))u[d.field]=Math.trunc(num(t.value))});if(d.global)mutate(()=>state.global[d.global]=t.checked);if(d.perm)mutate(()=>{state.permissions[d.player]??={};state.permissions[d.player][d.perm]=t.checked})});
app.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,fd=new FormData(f);try{if(f.id==='add'){const name=String(fd.get('name')).trim();if(name)mutate(()=>add(name));f.reset()}if(f.id==='dice')await doRoll(String(fd.get('expr')));if(f.dataset.hp){const raw=String(fd.get('delta')).trim();if(!/^[+-]\d+$/.test(raw))throw Error('Enter a signed adjustment, e.g. -15 or +10.');mutate(()=>{const u=state.units.find(x=>x.id===f.dataset.hp);if(u)u.hp=clamp(u.hp+Number(raw),0,u.max)})}if(f.dataset.init&&!demo){const init=Number(fd.get('init'));if(Number.isSafeInteger(init))await OBR.broadcast.sendMessage(REQUEST,{id:f.dataset.init,init},{destination:'REMOTE'})}}catch(err){fail(err)}});
async function roomIdentity(metadata){
  // Use a persisted room-specific key; never call the nonexistent room.getId().
  if(metadata[ROOM_KEY])return metadata[ROOM_KEY];
  if(role!=='GM')return 'player';
  const id=crypto.randomUUID();
  await OBR.room.setMetadata({[ROOM_KEY]:id});
  return id;
}
async function refreshPortraits(){
  const ids=state.units.filter(u=>u.token&&!u.image).map(u=>u.token);
  if(!ids.length)return;
  try{const items=await OBR.scene.items.getItems(ids);for(const item of items){const u=state.units.find(x=>x.token===item.id);if(u&&item.image?.url)u.image=item.image.url}}catch(e){console.warn('Portrait refresh unavailable',e)}
}
if(demo){me='local';party=[{id:'player-demo',name:'Example player',role:'PLAYER'}];load();render()}else{
app.textContent='Connecting to Owlbear Rodeo…';OBR.onReady(async()=>{try{
  me=await OBR.player.getId();role=await OBR.player.getRole();
  const metadata=await OBR.room.getMetadata();
  room=await roomIdentity(metadata);
  if(role==='GM'){load();await refreshPortraits()}
  OBR.room.onMetadataChange(m=>{shared=m[KEY]||{views:{}};if(role!=='GM')render();else consumeImports(m)});
  OBR.party.onChange(p=>{party=p;if(role==='GM'&&ready)mutate(()=>{});else if(ready)render()});
  party=await OBR.party.getPlayers();
  shared=(await OBR.room.getMetadata())[KEY]||shared;
  OBR.broadcast.onMessage(REQUEST,event=>{
    if(role!=='GM'||!ready)return;
    const data=event.data;
    if(!data||!Number.isSafeInteger(data.init))return;
    // Broadcast connection IDs are not necessarily persistent player IDs.
    const sender=party.find(p=>p.role!=='GM'&&((p.connectionId!=null&&String(p.connectionId)===String(event.connectionId))||p.id===event.connectionId));
    if(!sender){notice='Could not identify initiative requester. Check SDK player connection data.';render();return}
    mutate(()=>{const u=state.units.find(x=>x.id===data.id);if(u?.owner===sender.id&&perms(sender.id).edit)u.init=data.init});
  });
  OBR.broadcast.onMessage(DICE,event=>{const r=event.data;if(r&&typeof r.name==='string'&&Array.isArray(r.values)&&r.values.length<=50&&Number.isFinite(r.total))log(r)});
  ready=true;notice='';render();if(role==='GM'){consumeImports(await OBR.room.getMetadata());await queue;await publish();}
}catch(e){app.textContent='';notice='Connection failed: '+String(e?.message||e);const el=document.createElement('p');el.className='notice';el.textContent=notice;app.append(el)}})}
