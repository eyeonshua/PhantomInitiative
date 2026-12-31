import { HUD, syncHud } from './hud.js';
import OBR, { buildShape, buildImage, buildPath } from '@owlbear-rodeo/sdk';
const KEY='com.phantominitiative.tracker';
let queue=Promise.resolve();
OBR.onReady(async()=>{
  const gm=await OBR.player.getRole()==='GM', me=await OBR.player.getId();
  startSceneWatch(gm,me).catch(console.error);
  if(!gm)return;
  const importKey=KEY+'/imports/'+me, consumedKey=KEY+'/consumed/'+me;
  const menuIds={add:KEY+'/add-token',remove:KEY+'/remove-token'};
  let menuSerial=Promise.resolve();
  const MEMBERSHIP=KEY+'/inInitiative';
  function effectiveTokens(metadata){
    const ids=new Set(metadata[KEY+'/trackedTokens']||[]);
    const consumed=new Set(metadata[consumedKey]||[]);
    for(const request of metadata[importKey]||[]){
      if(!request?.id||consumed.has(request.id))continue;
      for(const item of request.items||[]){if(request.action==='remove')ids.delete(item.id);else ids.add(item.id)}
    }
    return ids;
  }
  function requestAction(action,context){
    const items=context.items.filter(i=>i.layer==='CHARACTER');
    return queue=queue.catch(console.error).then(async()=>{
      if(await OBR.player.getRole()!=='GM')return;
      const metadata=await OBR.room.getMetadata(), tracked=effectiveTokens(metadata);
      const selected=items.filter(i=>action==='remove'?tracked.has(i.id):!tracked.has(i.id));
      if(!selected.length)return;
      const acknowledged=new Set(metadata[consumedKey]||[]);
      const previous=(Array.isArray(metadata[importKey])?metadata[importKey]:[]).filter(r=>r?.id&&!acknowledged.has(r.id));
      const request={id:crypto.randomUUID(),action,items:selected.map(i=>({id:i.id}))};
      await OBR.room.setMetadata({[importKey]:[...previous,request]});
      await refreshMenus();
      await OBR.notification.show((action==='remove'?'Remove':'Add')+' queued for '+selected.length+' token(s).');
    }).catch(console.error);
  }
  // One predicate per membership state, independent of selection size.
  // every applies to all selected items; some applies to at least one item.
  const character={key:'layer',value:'CHARACTER'};
  const membership={key:['metadata',MEMBERSHIP],value:true};
  async function refreshMenus(){
    menuSerial=menuSerial.catch(console.error).then(async()=>{
      if(!await OBR.scene.isReady())return;
      const tracked=effectiveTokens(await OBR.room.getMetadata());
      const items=await OBR.scene.items.getItems();
      const changes=items.filter(i=>i.layer==='CHARACTER'&&((i.metadata?.[MEMBERSHIP]===true)!==tracked.has(i.id)));
      if(changes.length)await OBR.scene.items.updateItems(changes.map(i=>i.id),drafts=>{
        for(const item of drafts){if(tracked.has(item.id))item.metadata[MEMBERSHIP]=true;else delete item.metadata[MEMBERSHIP]}
      });
    }).catch(e=>console.warn('Phantom membership sync',e));
    return menuSerial;
  }
  await OBR.contextMenu.create({id:menuIds.add,icons:[{icon:'/sword-v4.svg',label:'Add to Phantom Initiative',filter:{roles:['GM'],every:[character,{...membership,operator:'!='}]}}],onClick:context=>requestAction('add',context)});
  await OBR.contextMenu.create({id:menuIds.remove,icons:[{icon:'/sword-v4.svg',label:'Remove from Phantom Initiative',filter:{roles:['GM'],every:[character],some:[membership]}}],onClick:context=>requestAction('remove',context)});
  OBR.room.onMetadataChange(()=>refreshMenus());
  OBR.scene.onReadyChange(ready=>{if(ready)refreshMenus()});
  OBR.scene.items.onChange(()=>refreshMenus());
  await refreshMenus();
  let refreshing=false;
  setInterval(async()=>{if(refreshing)return;refreshing=true;try{await refreshMenus()}finally{refreshing=false}},2500);
});

// Local overlays are rendered independently for each viewer; they are not map tokens.
const skullUrl=new URL('/skull-dead.png?v=072',location.href).href;
let skullReady, warned=false;
async function checkSkull(gm){
 if(!skullReady){
   const img=new Image();
   img.crossOrigin='anonymous';
   img.src=skullUrl;
   skullReady=img.decode().then(()=>{
     if(img.naturalWidth!==512||img.naturalHeight!==512)throw Error('Expected 512 × 512');
     warned=false;
     return true;
   }).catch(error=>{
     console.warn('Phantom skull failed to load',skullUrl,error);
     if(gm&&!warned)OBR.notification.show('Phantom Initiative could not load skull-dead.png. Check the deployed public folder.','WARNING');
     warned=true;
     setTimeout(()=>{skullReady=null},10000);
     return false;
   });
 }
 return skullReady;
}
const SKULL=KEY+'/skull';
function dimensions(token,dpi){
    const ratio=dpi/(token.grid?.dpi||dpi);
    const w=Math.abs((token.image?.width||dpi)*(token.scale?.x||1)*ratio),h=Math.abs((token.image?.height||dpi)*(token.scale?.y||1)*ratio);
    const anchor=token.grid?.offset||{x:(token.image?.width||dpi)/2,y:(token.image?.height||dpi)/2};
    const dx=((token.image?.width||dpi)/2-anchor.x)*(token.scale?.x||1)*ratio,dy=((token.image?.height||dpi)/2-anchor.y)*(token.scale?.y||1)*ratio;
    const a=(token.rotation||0)*Math.PI/180;
    const center={x:token.position.x+dx*Math.cos(a)-dy*Math.sin(a),y:token.position.y+dx*Math.sin(a)+dy*Math.cos(a)};
    return {center,w,h};
}
// The GM reads the same local encounter as the tracker. Players use only their filtered view.
function deadTokens(metadata,gm,me){
  const data=metadata[KEY];
  if(!data?.showSkulls)return new Set();
  if(!gm)return new Set((data.views?.[me]?.units||[]).filter(u=>u.health==='Dead').map(u=>u.token).filter(Boolean));
  try{
    const saved=JSON.parse(localStorage.getItem(KEY+':'+metadata[KEY+'/room-key']+':'+me));
    return new Set((saved?.units||[]).filter(u=>u.token&&u.hp<=0).map(u=>u.token));
  }catch{return new Set()}
}
async function syncSkulls(items,dead,gm){
  const targets=items.filter(t=>dead.has(t.id)&&t.layer==='CHARACTER'&&(gm||t.visible!==false));
  const existing=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[SKULL]);
  if(!targets.length&&!existing.length)return;
  const dpi=await OBR.scene.grid.getDpi();
  const pending=new Map(targets.map(t=>[t.id,t]));
  const signature=t=>JSON.stringify([dpi,t.grid,t.image?.width,t.image?.height,t.scale,t.rotation]);
  const remove=[];
  for(const item of existing){
    const token=pending.get(item.attachedTo);
    if(token&&item.type==='IMAGE'&&item.image?.url===skullUrl&&item.metadata[SKULL]===signature(token))pending.delete(token.id);
    else remove.push(item.id);
  }
  if(remove.length)await OBR.scene.local.deleteItems(remove);
  if(!pending.size||!await checkSkull(gm))return;
  const add=[];
  for(const token of pending.values()){
    const {center,w,h}=dimensions(token,dpi);
    // Match the scene DPI so the scale is expressed in scene pixels per image pixel.
    const scale=Math.min(w,h)*0.68/512;
    const skull=buildImage({url:skullUrl,mime:'image/png',width:512,height:512},
      {dpi,offset:{x:256,y:256}})
      .name('Phantom · 0 HP').layer('ATTACHMENT').position(center).scale({x:scale,y:scale})
      .attachedTo(token.id).disableAttachmentBehavior(['COPY','ROTATION','SCALE','LOCKED'])
      .locked(true).disableHit(true).metadata({[SKULL]:signature(token)}).build();
    add.push(skull);
  }
  if(add.length)await OBR.scene.local.addItems(add);
}
function hudRows(metadata,gm,me){
 if(!gm)return metadata[KEY]?.views?.[me]?.units||[];
 try{
  const saved=JSON.parse(localStorage.getItem(KEY+':'+metadata[KEY+'/room-key']+':'+me));
  const g=saved?.global||{};
  if(g.gmHP===false&&g.gmAC===false)return [];
  return (saved?.units||[]).filter(u=>u.token).map(u=>{
   const owned=u.playerOwned??(u.owner&&u.owner!==me);
   const hud={};
   if(g.gmHP!==false)Object.assign(hud,{hp:u.hp,max:u.max,color:owned?(g.playerBar||'#24884b'):g.npcBar});
   if(g.gmAC!==false)Object.assign(hud,{ac:u.ac,shield:g.shieldColor});
   return {token:u.token,hud};
  });
 }catch{return []}
}
// Undoing a deletion can restore a map token with its previous ID.
function deletedAfterScan(m,present,removed){
 const tracked=new Set(m[KEY+'/trackedTokens']||[]);
 const data=m[KEY]||{};
 if(data.activeToken)tracked.add(data.activeToken);
 for(const view of Object.values(data.views||{})){
  for(const u of view.units||[])if(u.token)tracked.add(u.token);
 }
 return [...new Set([...(m[KEY+'/deleted']||[]),...removed])]
  .filter(id=>tracked.has(id)&&!present.has(id));
}
async function startSceneWatch(gm,me){
  const DELETED=KEY+'/deleted', MARK=KEY+'/highlight';
  let known=null, metadata=await OBR.room.getMetadata(), serial=Promise.resolve(), current='', markerId=null;
  const enqueue=fn=>{serial=serial.then(fn).catch(e=>console.warn('Phantom scene integration',e));return serial};
  let hadSkulls=false;
  async function overlays(items){
    try{await syncHud(OBR.scene,buildPath,items,hudRows(metadata,gm,me),gm,dimensions)}
    catch(e){console.warn('Phantom token HUD',e)}
    const dead=deadTokens(metadata,gm,me);
    if(dead.size||hadSkulls){
      hadSkulls=true;
      try{await syncSkulls(items,dead,gm);hadSkulls=dead.size>0}
      catch(e){console.warn('Phantom skull overlay',e)}
    }
    await highlight(items);
  }
  if(gm)window.addEventListener('storage',e=>{
    if(e.key!==KEY+':'+metadata[KEY+'/room-key']+':'+me)return;
    enqueue(async()=>{if(await OBR.scene.isReady())await overlays(await OBR.scene.items.getItems())});
  });
  async function highlight(items){
    const data=metadata[KEY]||{}, target=gm?data.activeToken:data.views?.[me]?.activeToken;
    const token=items.find(i=>i.id===target&&i.layer==='CHARACTER');
    const color=/^#[0-9a-f]{6}$/i.test(data.highlight?.color||'')?data.highlight.color:'#ff1738';
    const opacity=Number.isFinite(data.highlight?.opacity)?Math.max(0,Math.min(1,data.highlight.opacity)):0.25;
    const signature=token?JSON.stringify([token.id,token.position,token.scale,token.image,token.grid,token.rotation,token.visible,token.zIndex,color,opacity]):'';
    if(signature===current)return;
    if(markerId){await OBR.scene.local.deleteItems([markerId]);markerId=null;current=''}
    if(!token||(!gm&&token.visible===false)){current='';return}
    const dpi=await OBR.scene.grid.getDpi();
    const {center,w,h}=dimensions(token,dpi);
    const marker=buildShape().shapeType('CIRCLE').width(w*1.14).height(h*1.14).position(center).layer('CHARACTER').fillColor(color).fillOpacity(opacity).strokeColor(color).strokeOpacity(opacity).strokeWidth(2).name('Phantom current turn').locked(true).metadata({[MARK]:true}).build();
    // Attach the local overlay to the real map token so it follows dragging.
    marker.attachedTo=token.id;
    marker.zIndex=(token.zIndex??0)-1;
    await OBR.scene.local.addItems([marker]);markerId=marker.id;current=signature;
  }
  async function scan(items,track=true){
    const ids=new Set(items.filter(i=>i.layer==='CHARACTER').map(i=>i.id));
    if(gm){
      const removed=track&&known?[...known].filter(id=>!ids.has(id)&&!items.some(i=>i.id===id)):[];
      if(removed.length||(metadata[DELETED]||[]).some(id=>ids.has(id))){
        const m=await OBR.room.getMetadata();
        const next=deletedAfterScan(m,ids,removed);
        if(JSON.stringify(m[DELETED]||[])!==JSON.stringify(next)){
          await OBR.room.setMetadata({[DELETED]:next});
          metadata={...metadata,[DELETED]:next};
        }
      }
    }
    known=ids;await overlays(items);
  }
  OBR.scene.grid.onChange(()=>enqueue(async()=>{if(await OBR.scene.isReady())await overlays(await OBR.scene.items.getItems())}));
  OBR.scene.items.onChange(items=>enqueue(()=>scan(items)));
  OBR.room.onMetadataChange(m=>{metadata=m;enqueue(async()=>{if(await OBR.scene.isReady())await overlays(await OBR.scene.items.getItems())})});
  OBR.scene.onReadyChange(ready=>{known=null;current='';markerId=null;if(ready)enqueue(async()=>{const stale=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[MARK]||i.metadata?.[SKULL]||i.metadata?.[HUD]);if(stale.length)await OBR.scene.local.deleteItems(stale.map(i=>i.id));await scan(await OBR.scene.items.getItems(),false)})});
  if(await OBR.scene.isReady())await enqueue(async()=>{const stale=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[MARK]||i.metadata?.[SKULL]||i.metadata?.[HUD]);if(stale.length)await OBR.scene.local.deleteItems(stale.map(i=>i.id));await scan(await OBR.scene.items.getItems(),false)});
}
