import OBR, { buildShape } from '@owlbear-rodeo/sdk';
const KEY='com.phantominitiative.tracker';
let queue=Promise.resolve();
OBR.onReady(async()=>{
  const gm=await OBR.player.getRole()==='GM', me=await OBR.player.getId();
  startSceneWatch(gm,me).catch(console.error);
  if(!gm)return;
  const importKey=KEY+'/imports/'+me, consumedKey=KEY+'/consumed/'+me;
  const menuIds={add:KEY+'/add-token',remove:KEY+'/remove-token'};
  let menuSerial=Promise.resolve(), signature=null, registered=new Set();
  function effectiveTokens(metadata){
    const ids=new Set(metadata[KEY+'/trackedTokens']||[]);
    const consumed=new Set(metadata[consumedKey]||[]);
    for(const request of metadata[importKey]||[]){
      if(!request?.id||consumed.has(request.id))continue;
      for(const item of request.items||[]){if(request.action==='remove')ids.delete(item.id);else ids.add(item.id)}
    }
    for(const id of metadata[KEY+'/deleted']||[])ids.delete(id);
    return ids;
  }
  function requestAction(action,context){
    const items=context.items.filter(i=>i.layer==='CHARACTER');
    return queue=queue.catch(console.error).then(async()=>{
      if(await OBR.player.getRole()!=='GM')return;
      const metadata=await OBR.room.getMetadata(), tracked=effectiveTokens(metadata);
      const selected=items.filter(i=>action==='remove'?tracked.has(i.id):!tracked.has(i.id));
      if(!selected.length)return;
      const previous=Array.isArray(metadata[importKey])?metadata[importKey]:[];
      const request={id:crypto.randomUUID(),action,items:selected.map(i=>({id:i.id,name:i.name,image:i.image?.url||'',owner:i.createdUserId||''}))};
      await OBR.room.setMetadata({[importKey]:[...previous,request]});
      await OBR.notification.show((action==='remove'?'Remove':'Add')+' queued for '+selected.length+' token(s).');
    }).catch(console.error);
  }
  // Rebuild BOTH filters from the same authoritative membership snapshot.
  // A mixed selection offers Remove for its tracked members; untracked-only
  // selections offer Add. The click handler rechecks membership before queuing.
  const character={key:'layer',value:'CHARACTER'};
  function refreshMenus(snapshot){
    menuSerial=menuSerial.catch(console.error).then(async()=>{
      const metadata=snapshot||await OBR.room.getMetadata();
      const ids=[...effectiveTokens(metadata)].sort(), next=JSON.stringify(ids);
      if(next===signature)return;
      for(const action of ['add','remove']){
        if(registered.has(action)){await OBR.contextMenu.remove(menuIds[action]);registered.delete(action)}
      }
      const addFilter={roles:['GM'],every:[character,...ids.map(id=>({key:'id',operator:'!=',value:id}))]};
      await OBR.contextMenu.create({id:menuIds.add,icons:[{icon:'/sword-v4.svg',label:'Add to Phantom Initiative',filter:addFilter}],onClick:context=>requestAction('add',context)});
      registered.add('add');
      if(ids.length){
        await OBR.contextMenu.create({id:menuIds.remove,icons:[{icon:'/sword-v4.svg',label:'Remove from Phantom Initiative',filter:{roles:['GM'],every:[character],some:ids.map(id=>({key:'id',operator:'==',value:id}))}}],onClick:context=>requestAction('remove',context)});
        registered.add('remove');
      }
      signature=next;
    }).catch(e=>{signature=null;console.warn('Phantom context menus',e)});
    return menuSerial;
  }
  OBR.room.onMetadataChange(metadata=>refreshMenus(metadata));
  await refreshMenus();
  // Reconcile even if a metadata event was missed by the background iframe.
  let refreshing=false;
  setInterval(async()=>{if(refreshing)return;refreshing=true;try{await refreshMenus()}finally{refreshing=false}},2500);
});

// Local overlays are rendered independently for each viewer; they are not map tokens.
async function startSceneWatch(gm,me){
  const DELETED=KEY+'/deleted', MARK=KEY+'/highlight';
  let known=null, metadata=await OBR.room.getMetadata(), serial=Promise.resolve(), current='', markerId=null;
  const enqueue=fn=>{serial=serial.then(fn).catch(e=>console.warn('Phantom scene integration',e));return serial};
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
    const ratio=dpi/(token.grid?.dpi||dpi);
    const w=Math.abs((token.image?.width||dpi)*(token.scale?.x||1)*ratio),h=Math.abs((token.image?.height||dpi)*(token.scale?.y||1)*ratio);
    const anchor=token.grid?.offset||{x:(token.image?.width||dpi)/2,y:(token.image?.height||dpi)/2};
    const dx=((token.image?.width||dpi)/2-anchor.x)*(token.scale?.x||1)*ratio,dy=((token.image?.height||dpi)/2-anchor.y)*(token.scale?.y||1)*ratio;
    const a=(token.rotation||0)*Math.PI/180;
    const center={x:token.position.x+dx*Math.cos(a)-dy*Math.sin(a),y:token.position.y+dx*Math.sin(a)+dy*Math.cos(a)};
    const marker=buildShape().shapeType('CIRCLE').width(w*1.14).height(h*1.14).position(center).layer('CHARACTER').fillColor(color).fillOpacity(opacity).strokeColor(color).strokeOpacity(opacity).strokeWidth(2).name('Phantom current turn').locked(true).metadata({[MARK]:true}).build();
    // Attach the local overlay to the real map token so it follows dragging.
    marker.attachedTo=token.id;
    marker.zIndex=(token.zIndex??0)-1;
    await OBR.scene.local.addItems([marker]);markerId=marker.id;current=signature;
  }
  async function scan(items,track=true){
    const ids=new Set(items.filter(i=>i.layer==='CHARACTER').map(i=>i.id));
    if(gm&&track&&known){const removed=[...known].filter(id=>!items.some(i=>i.id===id));if(removed.length){const m=await OBR.room.getMetadata();const linked=new Set(Object.values(m[KEY]?.views||{}).flatMap(v=>v.units.map(u=>u.token)));const gone=removed.filter(id=>linked.has(id)||id===m[KEY]?.activeToken|| (m[KEY+'/trackedTokens']||[]).includes(id));if(gone.length){metadata={...m,[DELETED]:[...new Set([...(m[DELETED]||[]),...gone])]};await OBR.room.setMetadata({[DELETED]:metadata[DELETED]})}}}
    known=ids;await highlight(items);
  }
  OBR.scene.items.onChange(items=>enqueue(()=>scan(items)));
  OBR.room.onMetadataChange(m=>{metadata=m;enqueue(async()=>{if(await OBR.scene.isReady())await highlight(await OBR.scene.items.getItems())})});
  OBR.scene.onReadyChange(ready=>{known=null;current='';markerId=null;if(ready)enqueue(async()=>{const stale=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[MARK]);if(stale.length)await OBR.scene.local.deleteItems(stale.map(i=>i.id));await scan(await OBR.scene.items.getItems(),false)})});
  if(await OBR.scene.isReady())await enqueue(async()=>{const stale=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[MARK]);if(stale.length)await OBR.scene.local.deleteItems(stale.map(i=>i.id));await scan(await OBR.scene.items.getItems(),false)});
}
