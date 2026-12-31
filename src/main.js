import OBR from '@owlbear-rodeo/sdk';
const KEY='com.phantominitiative.tracker', REQUEST=KEY+'/request', DICE=KEY+'/dice', ROOM_KEY=KEY+'/room-key';
const DELETED=KEY+'/deleted';
const defaults={edit:true,dice:true,initiative:true,health:true,turn:true,stats:true};
const globalDefaults={excludePlayers:false,skipDead:true,keepPlayers:true,gmHP:true,gmAC:true,shareHP:false,shareAC:false,
 playerBar:'#24884b',npcBar:'#c73841',shieldColor:'#292b38',showSkulls:true,initiative:true,health:true,hideUntilStart:false,hideRolls:false,highlightColor:"#ff1738",highlightOpacity:0.25};
const blank=()=>({units:[],round:0,active:null,permissions:{},global:{...globalDefaults}});
let deletedTokens=new Set();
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
function load(){try{state=JSON.parse(localStorage.getItem(storageKey()))||blank()}catch{state=blank()}state.global={...globalDefaults,...state.global};for(const u of state.units){u.baseName??=u.name;u.mod??=0;u.temp??=0;delete u.xp}}
function playerOwned(u){
 if(!u.owner||u.owner===me)return false;
 const online=party.find(p=>p.id===u.owner);
 return online?online.role==='PLAYER':(u.ownerClassId===u.owner?u.playerOwned:true);
}
function sharedHud(u,p){
 const g=state.global;
 if(!u.token||u.mapHidden||!(g.shareAC||g.shareHP&&p.health))return {};
 const hud={};
 if(g.shareHP&&p.health)Object.assign(hud,{hp:u.hp,max:u.max,color:playerOwned(u)?g.playerBar:g.npcBar});
 if(g.shareAC)Object.assign(hud,{ac:u.ac,shield:g.shieldColor});
 return {hud};
}
function view(id){const p=perms(id);return {permissions:p,round:state.round,active:p.turn?state.active:null,activeToken:p.turn?state.units.find(u=>u.id===state.active)?.token||null:null,units:sorted().filter(u=>!state.global.hideUntilStart||state.round>0||u.owner===id).map(u=>({...sharedHud(u,p),id:u.id,name:u.name,owner:u.owner,token:u.token,image:u.image||'',editCount:u.owner===id?editTargets(u,id).length:0,mod:u.owner===id?u.mod??0:null,...(u.owner===id&&p.stats?{hp:u.hp,max:u.max,ac:u.ac,temp:u.temp??0}:{}),init:p.initiative?u.init:null,health:p.health?condition(u):null}))}}
async function publish(){if(!ready)return;
 for(const u of state.units){u.playerOwned=playerOwned(u);u.ownerClassId=u.owner}
 localStorage.setItem(storageKey(),JSON.stringify(state)); if(!demo){const views=Object.fromEntries(party.filter(p=>p.role!=='GM').map(p=>[p.id,view(p.id)]));await OBR.room.setMetadata({[KEY+'/trackedTokens']:state.units.map(u=>u.token).filter(Boolean),[KEY+'/consumed/'+me]:state.importedRequests||[],[KEY]:{views,showSkulls:state.global.showSkulls,members:party.map(p=>p.id),activeToken:state.units.find(u=>u.id===state.active)?.token||null,highlight:{color:state.global.highlightColor,opacity:state.global.highlightOpacity}}})}}
// Always read the current mailbox, not an event snapshot. Serialize with UI edits.
let draining=false;
async function consumeImports(){
  if(role!=='GM'||!ready||demo||draining)return;
  draining=true;
  try{
    const key=KEY+'/imports/'+me;
    const metadata=await OBR.room.getMetadata();
    const requests=Array.isArray(metadata[key])?metadata[key]:[];
    if(!requests.some(r=>r?.id&&!(state.importedRequests||[]).includes(r.id))){
      // A prior publish may have failed after saving locally; retry acknowledgements.
      const ack=new Set(metadata[KEY+'/consumed/'+me]||[]);
      if(requests.some(r=>r?.id&&(state.importedRequests||[]).includes(r.id)&&!ack.has(r.id)))await mutate(()=>{});
      return;
    }
    await mutate(async()=>{
      const latest=await OBR.room.getMetadata();
      const pending=Array.isArray(latest[key])?latest[key]:[];
      const consumed=new Set(state.importedRequests||[]);
      const sceneReady=await OBR.scene.isReady();
      if(!sceneReady)return;
      const items=new Map((await OBR.scene.items.getItems()).filter(i=>i.layer==='CHARACTER').map(i=>[i.id,i]));
      for(const r of pending){
        if(!r?.id||consumed.has(r.id)||!Array.isArray(r.items))continue;
        for(const entry of r.items){
          if(!entry?.id)continue;
          if(r.action==='remove'){const u=state.units.find(u=>u.token===entry.id);if(u)remove(u.id)}
          else if(r.action==='add'){const item=items.get(entry.id);if(item)add(item.name,item.id,item.image?.url||'',item.createdUserId||'',item.visible===false)}
        }
        consumed.add(r.id);
      }
      // Keep acknowledgements only for requests still in the mailbox.
      state.importedRequests=pending.filter(r=>consumed.has(r?.id)).map(r=>r.id);
    });
  }catch(e){fail(e)}finally{draining=false}
}
function mutate(fn){if(role!=='GM'||!ready)return;return queue=queue.then(async()=>{await fn();
 if(state.round&&!state.units.some(eligible))state.active=null;
 else if(state.round&&!state.active)state.active=sorted().find(eligible)?.id??null;
 render();await publish()}).catch(fail)}
function fail(e){notice=String(e?.message||e);render()}
function add(name,token=null,image='',owner='',mapHidden=false){const existing=token&&state.units.find(u=>u.token===token);if(existing){existing.image=image||existing.image;existing.owner=owner;existing.mapHidden=mapHidden;return;}const baseName=name||'Creature';const used=new Set(state.units.map(u=>u.name));let display=baseName,n=2;if(used.has(display)){const first=state.units.find(u=>u.name===baseName&&u.baseName===baseName);if(first&&!used.has(baseName+' 1')){first.name=baseName+' 1';used.add(first.name)}while(used.has(baseName+' '+n))n++;display=baseName+' '+n;}else if(state.units.some(u=>u.baseName===baseName)){while(used.has(baseName+' '+n))n++;display=baseName+' '+n;}state.units.push({id:crypto.randomUUID(),name:display,baseName,token,image,mapHidden,init:0,hasInitiative:false,mod:0,hp:10,max:10,ac:10,temp:0,linked:state.units.find(x=>x.baseName===baseName)?.linked??true,owner,order:Date.now()+state.units.length})}
let reconciling=false;
async function reconcile(metadata){
  if(reconciling||!ready||demo)return;
  const deleted=new Set(metadata[DELETED]||[]);
  if(role!=='GM'||!state.units.some(u=>u.token&&deleted.has(u.token)))return;
  reconciling=true;
  try{
    if(!await OBR.scene.isReady())return;
    const existing=new Set((await OBR.scene.items.getItems()).map(i=>i.id));
    const gone=state.units.filter(u=>deleted.has(u.token)&&!existing.has(u.token)).map(u=>u.id);
    if(gone.length)await mutate(()=>{for(const id of gone)remove(id)});
  }catch(e){fail(e)}finally{reconciling=false}
}
function syncItems(items){
 if(role!=='GM'||!ready)return;
 const byId=new Map(items.map(i=>[i.id,i]));
 const changes=state.units.some(u=>{
  const t=byId.get(u.token);
  return t&&(u.owner!==(t.createdUserId||'')||u.image!==(t.image?.url||'')||!!u.mapHidden!==(t.visible===false));
 });
 if(changes)mutate(()=>{
  for(const u of state.units){
   const t=byId.get(u.token);
   if(t){u.owner=t.createdUserId||'';u.image=t.image?.url||'';u.mapHidden=t.visible===false}
  }
 });
}
// A room broadcast cannot target only the players allowed to see initiative.
function hiddenInitiative(){
 return (state.global.hideUntilStart&&!state.round)||!state.global.initiative||
  party.some(p=>p.role!=='GM'&&!perms(p.id).initiative);
}
function initiativeRoll(u,mod,privateRoll=state.global.hideRolls){
 privateRoll=privateRoll||hiddenInitiative();
 const r=roll('1d20'+(mod>=0?'+'+mod:mod));u.mod=mod;u.init=r.total;u.hasInitiative=true;const result={...r,name:u.name+' (initiative)',private:privateRoll};log(result);if(!demo&&!privateRoll)OBR.broadcast.sendMessage(DICE,result,{destination:'REMOTE'}).catch(fail)}
function groupMembers(u){return state.units.filter(x=>x.baseName===u.baseName)}
// Group by the original token name, never by a stripped numeric suffix.
function editTargets(u,player=null){
 const members=u.linked===false?[u]:groupMembers(u);
 return player===null?members:members.filter(x=>x.owner===player);
}
function editField(u,field,value){
 if(field==='owner'){u.owner=value;return}
 if(field==='linked'){for(const x of groupMembers(u))x.linked=value;return}
 if(field==='hp'){
  setHP(u,value);
  notice='';return;
 }
 if(!['temp','max','ac','init','mod'].includes(field))return;
 const n=Number(value);
 if(String(value).trim()===''||!Number.isSafeInteger(n))throw Error('Enter a whole number.');
 for(const x of field==='temp'?[u]:editTargets(u)){
  if(field==='init')x.hasInitiative=true;
  if(field==='max'){
   const full=x.hp===x.max&&x.hp>0;
   x.max=Math.max(1,n);
   x.hp=full?x.max:Math.min(x.hp,x.max);
  }
  else x[field]=['init','mod'].includes(field)?n:Math.max(0,n);
 }
 notice='';
}
function playerEdit(id,data){
 const u=state.units.find(x=>x.id===data.id);
 if(!u||u.owner!==id)return;
 const p=perms(id),targets=editTargets(u,id);
 if(data.stats){
  if(!p.stats)return;
  updateStats(u,data.stats,targets);
 }else if(p.edit){
  if(Number.isSafeInteger(data.init)){for(const x of targets){x.init=data.init;x.hasInitiative=true}}
  else if(Number.isSafeInteger(data.mod)&&Math.abs(data.mod)<=999&&['save','roll'].includes(data.mode)){
   for(const x of targets)x.mod=data.mod;
   if(data.mode==='roll')initiativeRoll(u,data.mod,false);
  }
 }
}
function groupControl(u,gm){
 if(!gm)return u.editCount>1?`<small class="linkrow">Editing ${u.editCount} owned copies · HP &amp; TEMP stay separate</small>`:'';
 const count=groupMembers(u).length;
 if(count<2)return '';
 return `<label class="linkrow"><input type="checkbox" data-field="linked" data-id="${esc(u.id)}" ${u.linked===false?'':'checked'}>Edit together (${count})<small>${u.linked===false?'Individual edits':'HP &amp; TEMP stay separate'}</small></label>`;
}
function groupRoll(u,mod){const members=groupMembers(u);if(members.length<2)return;const r=roll('1d20'+(mod>=0?'+'+mod:mod));for(const member of members){member.mod=mod;member.init=r.total;member.hasInitiative=true}const result={...r,name:u.baseName+' ×'+members.length+' (group initiative)',private:state.global.hideRolls||hiddenInitiative()};log(result);if(!demo&&!result.private)OBR.broadcast.sendMessage(DICE,result,{destination:'REMOTE'}).catch(fail)}
async function clearAll(){if(!demo){const m=await OBR.room.getMetadata();const requests=m[KEY+'/imports/'+me];state.importedRequests=[...new Set([...(state.importedRequests||[]),...(Array.isArray(requests)?requests.map(r=>r?.id).filter(Boolean):[])])]}state.units=[];state.active=null;state.round=0;expanded.clear()}
let pendingRoll='';
function rollTargets(){
 return state.units.filter(u=>!state.global.excludePlayers||!playerOwned(u));
}
function rollKey(targets){
 return JSON.stringify(targets.map(u=>[u.id,u.init,u.hasInitiative,u.mod,u.linked]));
}
function rollAll(confirmed=''){
 if(role!=='GM')return;
 const targets=rollTargets();
 pendingRoll='';
 if(!targets.length)return;
 const key=rollKey(targets);
 if(confirmed!==key&&targets.some(u=>u.hasInitiative||u.init!==0)){
  pendingRoll=key;return;
 }
 const groups=new Map();
 for(const u of targets){
  const id=u.linked===false?u:u.baseName;
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(u);
 }
 const results=[],privateRoll=state.global.hideRolls||hiddenInitiative();
 for(const members of groups.values()){
  const die=roll('1d20').total, byMod=new Map();
  for(const u of members){
   const mod=u.mod??0;
   u.init=die+mod;u.hasInitiative=true;
   if(!byMod.has(mod))byMod.set(mod,[]);
   byMod.get(mod).push(u);
  }
  for(const [mod,units] of byMod){
   const name=units.length===1?units[0].name:units[0].baseName+' ×'+units.length;
   results.push({name:name+' (initiative)',expr:'1d20'+(mod>=0?'+':'')+mod,
    values:[die],mod,total:die+mod,private:privateRoll});
  }
 }
 logs=[...results,...logs].slice(0,30);
 notice='';
 if(!demo&&!privateRoll){
  for(let i=0;i<results.length;i+=8){
   OBR.broadcast.sendMessage(DICE,{initiativeBatch:results.slice(i,i+8)},{destination:'REMOTE'}).catch(fail);
  }
 }
}
function receiveRolls(data){
 const rolls=Array.isArray(data?.initiativeBatch)?data.initiativeBatch.slice(0,8):[data];
 const valid=rolls.filter(r=>r&&!r.private&&typeof r.name==='string'&&typeof r.expr==='string'&&
  Array.isArray(r.values)&&r.values.length<=999&&Number.isFinite(r.total));
 if(valid.length){logs=[...valid,...logs].slice(0,30);render()}
}
function eligible(u){
 return !state.global.skipDead||u.hp>0||(state.global.keepPlayers&&playerOwned(u));
}
function startCombat(){
 if(state.round)return;
 const first=sorted().find(eligible);
 if(first){state.round=1;state.active=first.id}
}
// Traverse the complete order so crossing a skipped first/last entry counts exactly once.
function step(delta,removing=false){
 if(!state.round)return;
 const list=sorted(),i=list.findIndex(u=>u.id===state.active);
 if(i<0){state.active=list.find(eligible)?.id??null;return}
 for(let d=1;d<=list.length;d++){
  const raw=i+delta*d;
  if(raw<0&&state.round===1)return;
  const candidate=list[(raw+list.length)%list.length];
  if((removing&&candidate.id===state.active)||!eligible(candidate))continue;
  if(raw>=list.length)state.round++;
  else if(raw<0)state.round--;
  state.active=candidate.id;
  return;
 }
 if(removing||!list.some(eligible))state.active=null;
}
function remove(id){
 if(state.active===id)step(1,true);
 expanded.delete(id);
 state.units=state.units.filter(u=>u.id!==id);
 if(!state.units.length){state.active=null;state.round=0}
}
function roll(expr){
 const normalized=expr.replace(/\s/g,'');
 const m=/^(\d{0,3})d(\d{1,3})([+-]\d{1,6})?$/i.exec(normalized);
 if(!m||Number(m[1]||1)<1||Number(m[2])<1)
   throw Error('Use 1–999 dice with 1–999 sides, e.g. 2d6+3.');
 const n=Number(m[1]||1),s=Number(m[2]),mod=Number(m[3]||0);
 const values=Array.from({length:n},()=>Math.floor(Math.random()*s)+1);
 return {expr:normalized,values,mod,total:values.reduce((a,b)=>a+b,mod)};
}
function rollDetails(r){
 const list=esc(r.values.join(', '));
 return r.values.length>12
   ? `<details><summary>View ${r.values.length} dice</summary><p>[${list}]</p></details>`
   : ` [${list}]`;
}
function hpChange(raw){
 const text=String(raw).trim().replace(/^−/,'-');
 if(!/^[+-]?\d+$/.test(text)||!Number.isSafeInteger(Number(text)))
   throw Error('Enter HP as a whole number, −10 for damage or +10 for healing.');
 return {amount:Number(text),relative:/^[+-]/.test(text)};
}
function setHP(u,raw){
 const {amount,relative}=hpChange(raw);
 if(!relative){u.hp=clamp(amount,0,u.max);return}
 const absorbed=amount<0?Math.min(u.temp??0,-amount):0;
 u.temp=(u.temp??0)-absorbed;
 u.hp=clamp(u.hp+amount+absorbed,0,u.max);
}
function updateStats(u,stats,targets=[u]){
 const {hp,ac,temp}=stats;
 if(![ac,temp].every(x=>x===undefined||(Number.isSafeInteger(x)&&x>=0)))return;
 if(hp!==undefined){
  if(typeof hp!=='string'&&!Number.isSafeInteger(hp))return;
  try{hpChange(hp)}catch{return}
 }
 if(temp!==undefined)u.temp=temp;
 if(hp!==undefined)setHP(u,hp);
 if(ac!==undefined)for(const x of targets)x.ac=ac;
}
function log(r){logs.unshift(r);logs=logs.slice(0,30);render()}
const hpAttrs='type="text" class="hp" title="Set HP, −10 damage, +10 healing" autocomplete="off" maxlength="16"';
const input=(id,field,value,label)=>`<label>${label}<input ${field==='hp'?hpAttrs:'type="number"'} data-id="${esc(id)}" data-field="${field}" value="${esc(value)}"></label>`;
const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 settings:'M10 2h4l.6 2.7 2 .9 2.5-1.2 2 3.4-2 2 .1 2.2 2.1 1.9-1.9 3.6-2.7-.6-2 1.3L14 22h-4l-.7-3.1-2-1.3-2.7.6-2-3.6 2.1-2V10l-2-2.1 2-3.4L7.4 5.6l2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
 sword:'M3 3l5 1 10 11-3 3L4 8ZM13 20l7-7m-3 4 4 4M3 21l4-4m-3-4 7 7m-5-5 3-3m0 6 3-3m1-6 4-5 4-1-1 5-5 4',
 dice:'M12 2 22 8v9l-10 5-10-5V8ZM2 8l10 5 10-5M12 13v9M11 7h2m-7 6v.5m12 .5v.5',
 down:'M6 9l6 6 6-6',prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
 reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',close:'M6 6l12 12M18 6 6 18',
 trash:'M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 plus:'M5 12h14M12 5v14',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
let selectedTokens=new Set();
function showSelection(ids=[]){
 selectedTokens=new Set(ids||[]);
 // Preserve in-progress HP and modifier edits when the map selection changes.
 for(const row of app.querySelectorAll('.unit[data-token]')){
  row.classList.toggle('mapSelected',selectedTokens.has(row.dataset.token));
 }
}
let tab='combat',searchOpen=false,query='';
function filterUnits(){
 for(const row of app.querySelectorAll('.unit')) row.hidden=!row.querySelector('.identity b').textContent.toLowerCase().includes(query.trim().toLowerCase());
 const empty=app.querySelector('#noMatch');
 if(empty)empty.hidden=!!app.querySelector('.unit:not([hidden])');
}
let settingsTab='hud';
const hudColors=['playerBar','npcBar','shieldColor'];
const permissionLabels={edit:'Edit own initiative',dice:'Use dice roller',initiative:'View initiative values',health:'View health indicators and shared HP bars',turn:'View current turn',stats:'Edit own HP, AC and temporary HP'};
function toggle(key,label,caption=label){
 return `<label class="switch"><span>${caption}</span><input type="checkbox" role="switch" aria-label="${label}" data-global="${key}" ${state.global[key]?'checked':''}></label>`;
}
function swatch(key,label){
 return `<label class="swatch">${label}<input type="color" data-setting="${key}" value="${esc(state.global[key])}"></label>`;
}
function previewToken(player){
 const g=state.global,hp=player?'27/31':'9/18',ac=player?16:12;
 const art=player?'<path d="M12 3 3 7v5c0 5 5 8 9 10 4-2 9-5 9-10V7ZM12 6v13" />':'<path d="M4 4 8 7 12 6 16 7 20 4 19 12 16 18 12 21 8 18 5 12ZM8 11l2 2m6-2-2 2"/>';
 return `<div class="sample" style="--bar:${esc(player?g.playerBar:g.npcBar)};--pct:${player?87:50}%;--shield:${esc(g.shieldColor)}">
 <div class="exampleHP">${hp}</div><div class="coin"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round">${art}</svg><b>${ac}</b></div>
 <small>${player?'Player-owned':'NPC'}</small></div>`;
}
function renderSettings(){
 const g=state.global,players=party.filter(x=>x.role!=='GM');
 const tabs=Object.entries({hud:'Token HUD',battle:'Encounter',access:'Players'}).map(([key,name])=>
  `<button data-panel="${key}" aria-pressed="${key===settingsTab}">${name}</button>`).join('');
 let content;
 if(settingsTab==='hud')content=`
 <section><h2>Map visibility</h2>
 <div class="matrix"><small>Show on tokens</small><small>My view</small><small>Players</small>
 <span>HP bar</span>${toggle('gmHP','HP bar for me','')}${toggle('shareHP','HP bar for players','')}
 <span>AC shield</span>${toggle('gmAC','AC shield for me','')}${toggle('shareAC','AC shield for players','')}</div>
 <p>Sharing reveals exact numbers. HP bars also require permission to view health indicators.</p></section>
 <section><div class="row spread"><h2>HUD colors</h2><button data-action="resetColors">Reset colors</button></div>
 <div class="samples" aria-label="Sample HUD colors">${previewToken(true)}${previewToken(false)}</div>
 ${swatch('playerBar','Player-owned HP')}${swatch('npcBar','NPC and unowned HP')}${swatch('shieldColor','AC shield')}</section>`;
 else if(settingsTab==='battle')content=`
 <section><h2>Initiative &amp; turns</h2>
 ${toggle('excludePlayers','Exclude player-owned characters from Roll All')}
 ${toggle('skipDead','Skip combatants at 0 HP')}
 ${g.skipDead?toggle('keepPlayers','Keep player turns for death saves'):''}
 <p>Skipped combatants stay listed and rejoin the order when healed.</p></section>
 <section><h2>Battlefield</h2>${swatch('highlightColor','Current turn highlight')}
 <label class="opacity">Opacity<input type="range" min="0" max="1" step="0.05" data-setting="highlightOpacity" value="${g.highlightOpacity}"><output>${Math.round(g.highlightOpacity*100)}%</output></label>
 ${toggle('showSkulls','Show skulls on tokens at 0 HP')}</section>
 <section><h2>Encounter privacy</h2>${toggle('hideUntilStart','Hide other combatants until combat starts')}
 <p>Players can still prepare their own tokens.</p>${toggle('hideRolls','Private GM rolls')}</section>`;
 else content=`<section><h2>Room visibility</h2>${toggle('initiative','Show initiative values')}${toggle('health','Show health indicators')}
 <p>Room switches override player permissions. Hiding initiative from anyone also keeps initiative rolls out of the shared feed. Health controls skulls and shared HP bars.</p></section>
 <section><h2>Player permissions</h2>${players.map(x=>`<div class="perm"><b>${esc(x.name)}</b>${Object.keys(defaults).map(k=>`<label class="switch"><span>${permissionLabels[k]}</span><input type="checkbox" role="switch" data-player="${esc(x.id)}" data-perm="${k}" ${(state.permissions[x.id]?.[k]??true)?'checked':''}></label>`).join('')}</div>`).join('')||'<p>Individual controls appear when players join.</p>'}</section>`;
 return `<nav aria-label="Settings">${tabs}</nav><div class="prefs">${content}</div>`;
}
function render(){const gm=role==='GM',v=gm?{units:sorted(),round:state.round,active:state.active,permissions:defaults}:shared.views?.[me]||{units:[],round:0,active:null,permissions:{}};if(!gm)v.units=v.units.filter(u=>!deletedTokens.has(u.token));const p=v.permissions;const active=v.units.find(u=>u.id===v.active);const combat=!settings&&tab==='combat';
const noTurns=gm&&v.units.length>0&&!v.units.some(eligible);
const targets=gm?rollTargets():[];
if(!combat||!targets.length)pendingRoll='';
app.innerHTML=`
<header>
 <div>${settings?'<h1>Settings</h1>':'<h1>Phantom Initiative</h1>'}<small>${gm?'Game Master':'Player'}${demo?' · Local demo':''}</small></div>
 ${combat?`<button data-action="search" title="Search combatants" aria-label="Search combatants" aria-pressed="${searchOpen}">${icon(searchOpen?'close':'search')}</button>`:''}
 ${gm?`<button data-action="settings" title="Settings" aria-label="Settings" aria-pressed="${settings}">${icon(settings?'close':'settings')}</button>`:''}
</header>
${settings?'':`<nav>
 <button data-action="combat" aria-pressed="${combat}">${icon('sword')} Combat</button>
 <button data-action="dice" aria-pressed="${!combat}">${icon('dice')} Dice &amp; feed</button>
</nav>`}
${notice?`<p class="notice">${esc(notice)}</p>`:''}${!gm&&!shared.views?.[me]?'<p class="muted">Waiting for the GM to open the tracker and sync your view.</p>':''}
${gm&&settings?renderSettings():combat?`
<section class="turn row">
 <div class="current"><span>${v.round?'Round '+v.round:'Encounter'}</span><strong>${esc(noTurns?'No eligible turns':active?.name||(v.round?'Turn hidden':'Ready to start'))}</strong></div>
 ${gm?(state.round?`
 <button data-action="reset" title="Reset combat" aria-label="Reset combat">${icon('reset')}</button>
 <button data-action="prev" ${noTurns?'disabled':''} title="Previous turn" aria-label="Previous turn">${icon('prev')}</button>
 <button class="primary" data-action="next" ${noTurns?'disabled':''}>Next ${icon('next')}</button>`:`
 <button class="primary" data-action="start" ${noTurns||!state.units.length?'disabled':''}>Start combat</button>`):''}
</section>
<section>
<div class="row heading"><h2>Combatants <span>${v.units.length}</span></h2>${gm?`<button class="rollall" aria-label="${state.global.excludePlayers?'Roll NPC initiative':'Roll all initiative'}" data-action="rollAll" title="${state.global.excludePlayers?'Roll NPC initiative only':'Roll all initiative'}" ${!targets.length?'disabled':''}>${icon('dice')}${state.global.excludePlayers?'Roll NPCs':'Roll all'}</button><button data-action="clear" ${!state.units.length?'disabled':''}>Clear all</button>`:''}</div>
${pendingRoll?`<div class="confirmRoll" role="alert">Replace initiative for ${targets.length} combatant${targets.length===1?'':'s'}?
<div class="row"><button data-action="cancelRoll">Cancel</button><button data-action="reroll" class="primary">Reroll</button></div></div>`:''}
${searchOpen?`<input id="search" type="search" aria-label="Search combatants" placeholder="Search combatants" value="${esc(query)}">`:''}
${v.units.map(u=>{const h=gm?condition(u):u.health, ownStats=!gm&&p.stats&&u.owner===me;return `<div class="unit ${u.id===v.active?'active':''}${u.token&&selectedTokens.has(u.token)?' mapSelected':''}" data-token="${esc(u.token||'')}" ><div class="unitline">${portrait(u)}${gm?input(u.id,'init',u.init,'INIT'):p.edit&&u.owner===me?`<form data-init="${esc(u.id)}" class="initform"><input type="number" name="init" required aria-label="Your initiative" value="${u.init===null?'':esc(u.init)}" placeholder="INIT"><button title="Save initiative">✓</button></form>`:`<span class="initnum">${u.init===null?'—':esc(u.init)}</span>`}<div class="identity"><b title="${esc(u.name)}">${esc(u.name)}</b>${h?`<span class="health ${h.toLowerCase()}">${h}</span>`:''}</div>${!gm&&u.owner===me&&(p.edit||ownStats)?`<button class="expand" data-expand="${esc(u.id)}" aria-expanded="${expanded.has(u.id)}" title="Initiative options">${icon('down')}</button>`:''}${ownStats?`<span class="statline">${esc(u.hp)}/${esc(u.max)} HP${u.temp?` +${esc(u.temp)}T`:''}<br>AC ${esc(u.ac)}</span>`:''}${gm?`<span class="statline" title="Current / maximum HP; armor class">${esc(u.hp)}/${esc(u.max)} HP${u.temp?` +${esc(u.temp)}T`:""}<br>AC ${esc(u.ac)}</span><button class="expand" data-expand="${esc(u.id)}" aria-expanded="${expanded.has(u.id)}" title="Edit combatant">${icon('down')}</button>`:''}</div>${expanded.has(u.id)&&(gm||u.owner===me&&(p.edit||ownStats))?groupControl(u,gm):''}${expanded.has(u.id)&&(gm||p.edit&&u.owner===me)?`<form data-rollinit="${esc(u.id)}" class="row fields initoptions"><label>MOD <input type="number" name="mod" min="-999" max="999" value="${esc(u.mod??0)}" required></label><button name="mode" value="save">Save mod</button><button class="primary" name="mode" value="roll">Roll initiative</button>${gm&&groupMembers(u).length>1?`<button class="group-roll" name="mode" value="group" title="Roll once using this modifier for all matching creatures">Group roll (${groupMembers(u).length})</button>`:''}</form>`:''}${gm&&expanded.has(u.id)?`<div class="row fields">${input(u.id,'hp',u.hp,'HP')}${input(u.id,'max',u.max,'MAX')}${input(u.id,'ac',u.ac,'AC')}${input(u.id,'temp',u.temp??0,'TEMP')}</div><div class="row fields">${u.token?`<span class="ownerlabel" title="Owlbear token creator">${esc(party.find(x=>x.id===u.owner)?.name||(u.owner===me?'GM':u.owner?'Offline owner':'No owner'))}</span>`:`<select aria-label="Assigned player" data-id="${esc(u.id)}" data-field="owner"><option value="">Unassigned</option>${party.filter(x=>x.role!=='GM').map(x=>`<option value="${esc(x.id)}" ${x.id===u.owner?'selected':''}>${esc(x.name)}</option>`).join('')}${u.owner&&!party.some(x=>x.id===u.owner)?`<option value="${esc(u.owner)}" selected>Offline player</option>`:''}</select>`}<button data-remove="${esc(u.id)}" title="Remove combatant">${icon('trash')}</button></div>`:''}${ownStats&&expanded.has(u.id)?`<form class="row fields" data-stats="${esc(u.id)}"><label>HP <input name="hp" ${hpAttrs} value="${esc(u.hp)}" required></label><label>AC <input name="ac" type="number" min="0" value="${esc(u.ac)}" required></label><label>TEMP <input name="temp" type="number" min="0" value="${esc(u.temp??0)}" required></label><button>Save stats</button></form>`:''}</div>`}).join('')||'<p class="muted">No combatants yet.</p>'}
${v.units.length?'<p id="noMatch" class="muted" hidden>No matching combatants.</p>':''}
</section>
<footer>${gm?'<form id="add" class="row"><input name="name" placeholder="Creature name" required maxlength="80"><button class="primary">+ Add</button></form><button data-action="tokens">+ Selected map tokens</button>':''}</footer>
`:`<div class="dice">${gm||p.dice?`<section><h2>Roll the dice</h2>${gm?`<label><input type="checkbox" data-global="hideRolls" ${state.global.hideRolls?'checked':''}> Private GM rolls</label>`:''}<form id="dice" class="row"><input aria-label="Dice expression" name="expr" maxlength="32" autocomplete="off" value="1d20" required size="12"><button class="primary">Roll</button></form><small class="limits">Up to 999 dice · 1–999 sides · e.g. 3d20+5</small><div class="row fields">${[4,6,8,10,12,20,100].map(d=>`<button data-die="${d}">D${d}</button>`).join('')}</div></section>`:''}<section><h2>Roll feed</h2><div class="log">${logs.map(r=>`<div><b>${r.private?icon('lock'):''}${esc(r.name)}: ${esc(r.total)}</b> · ${esc(r.expr)}${rollDetails(r)}</div>`).join('')||'<span class="muted">No rolls yet.</span>'}</div></section></div>`}`;
if(combat&&searchOpen)filterUnits();
}
async function doRoll(expr){if(role!=='GM'&&!shared.views?.[me]?.permissions.dice)return;const result=roll(expr);notice="";const r={...result,name:demo?'Local GM':await OBR.player.getName(),private:role==='GM'&&state.global.hideRolls};log(r);if(!demo&&!r.private)await OBR.broadcast.sendMessage(DICE,r,{destination:'REMOTE'})}
app.addEventListener('input',e=>{const field=e.target;
 if(field.dataset.setting==='highlightOpacity')field.nextElementSibling.value=Math.round(field.value*100)+'%';
 if(hudColors.includes(field.dataset.setting)){
  const k=field.dataset.setting;
  app.querySelectorAll('.sample').forEach((el,i)=>{if(k==='shieldColor'||k===(i?'npcBar':'playerBar'))el.style.setProperty(k==='shieldColor'?'--shield':'--bar',field.value)});
 }
 if(e.target.id==='search'){query=e.target.value;filterUnits()}});
app.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{if(b.dataset.panel&&role==='GM'){settingsTab=b.dataset.panel;render();return}
 if(b.dataset.action==='resetColors'){mutate(()=>{for(const k of hudColors)state.global[k]=globalDefaults[k]});return}
 if(b.dataset.expand){const id=b.dataset.expand;expanded.has(id)?expanded.delete(id):expanded.add(id);render();return}if(b.dataset.die){await doRoll('1d'+b.dataset.die);return}if(b.dataset.remove){mutate(()=>remove(b.dataset.remove));return}switch(b.dataset.action){case'search':searchOpen=!searchOpen;query='';render();app.querySelector('#search')?.focus();break;
case'combat':case'dice':tab=b.dataset.action;render();break;
case'settings':settings=!settings;render();break;case'start':mutate(startCombat);break;
case'rollAll':mutate(()=>rollAll());break;
case'cancelRoll':pendingRoll='';render();break;
case'reroll':{const key=pendingRoll;if(key)mutate(()=>{if(pendingRoll===key)rollAll(key)});break}
case'next':mutate(()=>step(1));break;case'prev':mutate(()=>step(-1));break;case'reset':if(confirm('Reset rounds and turn order? Combatants will remain.'))mutate(()=>{state.round=0;state.active=null});break;case'clear':if(role==='GM'&&confirm('Remove every combatant and reset combat? Map tokens, settings and roll feed will be kept.'))mutate(clearAll);break;case'tokens':if(demo){notice='Map tokens are available inside Owlbear Rodeo.';render();break}if(role!=='GM')break;const ids=await OBR.player.getSelection()||[];const items=await OBR.scene.items.getItems(ids);mutate(()=>{for(const item of items)if(item.layer==='CHARACTER')add(item.name,item.id,item.image?.url||'',item.createdUserId||'',item.visible===false)});break}}catch(err){fail(err)}});
app.addEventListener('keydown',e=>{
 if(e.target.dataset.field==='hp'&&e.key==='Enter'){e.preventDefault();e.target.blur()}
});
app.addEventListener('focusin',e=>{if(e.target.matches('input.hp'))e.target.select()});
app.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.field){
 const value=d.field==='linked'?t.checked:t.value;
 mutate(()=>{const u=state.units.find(x=>x.id===d.id);if(u)editField(u,d.field,value)});
 }
 if(d.setting)mutate(()=>{if((hudColors.includes(d.setting)||d.setting==='highlightColor')&&/^#[0-9a-f]{6}$/i.test(t.value))state.global[d.setting]=t.value;if(d.setting==='highlightOpacity')state.global.highlightOpacity=clamp(num(t.value),0,1)});if(d.global)mutate(()=>state.global[d.global]=t.checked);if(d.perm)mutate(()=>{state.permissions[d.player]??={};state.permissions[d.player][d.perm]=t.checked})});
app.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,fd=new FormData(f);try{if(f.id==='add'){const name=String(fd.get('name')).trim();if(name)mutate(()=>add(name));f.reset()}if(f.id==='dice')await doRoll(String(fd.get('expr')));if(f.dataset.rollinit){const mod=Number(fd.get('mod')),mode=e.submitter?.value||'save';if(!Number.isSafeInteger(mod)||Math.abs(mod)>999)throw Error('Invalid initiative modifier.');if(role==='GM')mutate(()=>{const u=state.units.find(x=>x.id===f.dataset.rollinit);if(u){if(mode==='group')groupRoll(u,mod);else {editField(u,'mod',mod);if(mode==='roll')initiativeRoll(u,mod)}}});else if(!demo)await OBR.broadcast.sendMessage(REQUEST,{id:f.dataset.rollinit,mod,mode},{destination:'REMOTE'})}if(f.dataset.stats&&!demo){const stats={};
 const hp=f.elements.namedItem('hp');
 if(hp.value!==hp.defaultValue){stats.hp=hp.value.trim();hpChange(stats.hp)}
 for(const k of ['ac','temp']){
  const field=f.elements.namedItem(k);
  if(field.value!==field.defaultValue)stats[k]=Number(field.value);
 }
 if(!Object.keys(stats).length)return;
 notice='';
 await OBR.broadcast.sendMessage(REQUEST,{id:f.dataset.stats,stats},{destination:'REMOTE'})}if(f.dataset.init&&!demo){const init=Number(fd.get('init'));if(Number.isSafeInteger(init))await OBR.broadcast.sendMessage(REQUEST,{id:f.dataset.init,init},{destination:'REMOTE'})}}catch(err){fail(err)}});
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
  let selectionUpdated=false;
  OBR.player.onChange(player=>{selectionUpdated=true;showSelection(player.selection)});
  OBR.player.getSelection().then(ids=>{if(!selectionUpdated)showSelection(ids)}).catch(console.warn);
  const metadata=await OBR.room.getMetadata();deletedTokens=new Set(metadata[DELETED]||[]);
  room=await roomIdentity(metadata);
  if(role==='GM'){load();await refreshPortraits()}
  OBR.room.onMetadataChange(m=>{deletedTokens=new Set(m[DELETED]||[]);shared=m[KEY]||{views:{}};if(role!=='GM')render();else {consumeImports(m);reconcile(m)}});
  OBR.party.onChange(p=>{party=p;if(role==='GM'&&ready)mutate(()=>{});else if(ready)render()});
  party=await OBR.party.getPlayers();
  shared=(await OBR.room.getMetadata())[KEY]||shared;
  OBR.broadcast.onMessage(REQUEST,event=>{
    if(role!=='GM'||!ready)return;
    const data=event.data;
    if(!data||(!data.stats&&!Number.isSafeInteger(data.init)&&!(Number.isSafeInteger(data.mod)&&Math.abs(data.mod)<=999&&['save','roll'].includes(data.mode))))return;
    // Broadcast connection IDs are not necessarily persistent player IDs.
    const sender=party.find(p=>p.role!=='GM'&&((p.connectionId!=null&&String(p.connectionId)===String(event.connectionId))||p.id===event.connectionId));
    if(!sender){notice='Could not identify initiative requester. Check SDK player connection data.';render();return}
    mutate(()=>playerEdit(sender.id,data));
  });
  OBR.broadcast.onMessage(DICE,event=>receiveRolls(event.data));
  ready=true;notice='';render();if(role==='GM'){const m=await OBR.room.getMetadata();await consumeImports();setInterval(()=>consumeImports(),1000);reconcile(m);OBR.scene.items.onChange(syncItems);if(await OBR.scene.isReady())syncItems(await OBR.scene.items.getItems());await queue;await publish();}
}catch(e){app.textContent='';notice='Connection failed: '+String(e?.message||e);const el=document.createElement('p');el.className='notice';el.textContent=notice;app.append(el)}})}
