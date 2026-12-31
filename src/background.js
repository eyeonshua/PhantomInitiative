import OBR, { buildShape, buildPath } from '@owlbear-rodeo/sdk';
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
// Centered Owlbear path commands from public/skull-dead.svg (512 by 512).
// Using a native path avoids fetching or decoding external image textures.
const skullPath=[
  [0,169.344,-233.78],
  [4,160.317,-233.695,150.644,-227.954,145,-214.375],
  [4,133.857,-187.572,113.07,-155.219,86.437,-120.905],
  [4,97.027,-112.19,106.291,-101.98,113.937,-90.595],
  [4,149.037,-117.165,182.819,-137.405,212.062,-147.345],
  [4,256.662,-162.505,224.082,-217.065,176.719,-182.688],
  [4,203.629,-210.53,187.826,-233.958,169.343,-233.781],
  [5],
  [0,-171.876,-233.75],
  [4,-190.376,-233.372,-209.48,-209.788,-188.219,-183.875],
  [4,-224.477,-217.365,-256.802,-170.52,-218.905,-153.187],
  [4,-190.82,-140.343,-156.365,-117.527,-119.843,-88.844],
  [4,-111.718,-101.344,-101.636,-112.454,-90.063,-121.781],
  [4,-116.845,-157.524,-138.503,-191.616,-151.843,-220.251],
  [4,-156.358,-229.941,-164.063,-233.911,-171.873,-233.751],
  [5],
  [0,-2.376,-134.062],
  [4,-69.48,-134.062,-123.686,-79.852,-123.686,-12.75],
  [4,-123.686,31.926,-99.646,70.863,-63.781,91.906],
  [1,-63.781,148.312],
  [1,-45.063,148.312],
  [1,-45.063,100.844],
  [4,-39.816,102.81,-34.439,104.407,-28.97,105.624],
  [1,-28.97,148.312],
  [1,-10.28,148.312],
  [1,-10.28,108.282],
  [4,-5.036,108.616,0.225,108.616,5.469,108.282],
  [1,5.469,148.312],
  [1,24.155,148.312],
  [1,24.155,105.625],
  [4,29.624,104.408,35.002,102.81,40.249,100.845],
  [1,40.249,148.312],
  [1,58.937,148.312],
  [1,58.937,91.97],
  [4,94.857,70.94,118.937,31.967,118.937,-12.75],
  [4,118.937,-79.855,64.729,-134.063,-2.376,-134.063],
  [5],
  [0,-69.25,-45.844],
  [4,-49.37,-45.844,-33.25,-29.724,-33.25,-9.844],
  [4,-33.25,10.036,-49.37,26.156,-69.25,26.156],
  [4,-89.13,26.156,-105.25,10.036,-105.25,-9.844],
  [4,-105.25,-29.724,-89.13,-45.844,-69.25,-45.844],
  [5],
  [0,64.313,-45.844],
  [4,84.191,-45.844,100.313,-29.724,100.313,-9.844],
  [4,100.313,10.036,84.191,26.156,64.313,26.156],
  [4,44.433,26.156,28.313,10.036,28.313,-9.844],
  [4,28.313,-29.724,44.433,-45.844,64.313,-45.844],
  [5],
  [0,-2.407,6.5],
  [1,27.531,54.688],
  [1,-32.343,54.688],
  [1,-2.405,6.5],
  [5],
  [0,-109.687,77.063],
  [4,-149.95,109.535,-188.233,135.473,-218.907,149.5],
  [4,-256.803,166.834,-224.477,213.646,-188.219,180.156],
  [4,-218.456,217.01,-167.052,249.206,-151.843,216.562],
  [4,-136.771,184.21,-111.116,144.862,-79.405,104.062],
  [4,-90.747,96.569,-100.946,87.475,-109.685,77.062],
  [5],
  [0,103.469,78.781],
  [4,95.299,88.209,85.915,96.512,75.561,103.471],
  [4,107.407,142.861,132.381,180.333,144.999,210.688],
  [4,162.202,252.071,216.773,220.41,176.719,178.97],
  [4,224.082,213.346,256.659,158.785,212.061,143.625],
  [4,179.915,132.699,142.303,109.325,103.468,78.781],
  [5]
];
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
    if(token&&item.type==='PATH'&&item.metadata[SKULL]===signature(token))pending.delete(token.id);
    else remove.push(item.id);
  }
  if(remove.length)await OBR.scene.local.deleteItems(remove);
  const add=[];
  for(const token of pending.values()){
    const {center,w,h}=dimensions(token,dpi);
    const scale=Math.min(w,h)*0.68/512;
    const skull=buildPath().commands(skullPath).fillRule('evenodd')
      .fillColor('#ffffff').fillOpacity(1)
      .strokeColor('#15151d').strokeOpacity(1).strokeWidth(7)
      .name('Phantom · 0 HP').layer('ATTACHMENT').position(center).scale({x:scale,y:scale})
      .attachedTo(token.id).disableAttachmentBehavior(['COPY','ROTATION','SCALE','LOCKED'])
      .locked(true).disableHit(true).metadata({[SKULL]:signature(token)}).build();
    add.push(skull);
  }
  if(add.length)await OBR.scene.local.addItems(add);
}
async function startSceneWatch(gm,me){
  const DELETED=KEY+'/deleted', MARK=KEY+'/highlight';
  let known=null, metadata=await OBR.room.getMetadata(), serial=Promise.resolve(), current='', markerId=null;
  const enqueue=fn=>{serial=serial.then(fn).catch(e=>console.warn('Phantom scene integration',e));return serial};
  let hadSkulls=false;
  async function overlays(items){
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
    if(gm&&track&&known){const removed=[...known].filter(id=>!items.some(i=>i.id===id));if(removed.length){const m=await OBR.room.getMetadata();const linked=new Set(Object.values(m[KEY]?.views||{}).flatMap(v=>v.units.map(u=>u.token)));const gone=removed.filter(id=>linked.has(id)||id===m[KEY]?.activeToken|| (m[KEY+'/trackedTokens']||[]).includes(id));if(gone.length){metadata={...m,[DELETED]:[...new Set([...(m[DELETED]||[]),...gone])]};await OBR.room.setMetadata({[DELETED]:metadata[DELETED]})}}}
    known=ids;await overlays(items);
  }
  OBR.scene.items.onChange(items=>enqueue(()=>scan(items)));
  OBR.room.onMetadataChange(m=>{metadata=m;enqueue(async()=>{if(await OBR.scene.isReady())await overlays(await OBR.scene.items.getItems())})});
  OBR.scene.onReadyChange(ready=>{known=null;current='';markerId=null;if(ready)enqueue(async()=>{const stale=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[MARK]||i.metadata?.[SKULL]);if(stale.length)await OBR.scene.local.deleteItems(stale.map(i=>i.id));await scan(await OBR.scene.items.getItems(),false)})});
  if(await OBR.scene.isReady())await enqueue(async()=>{const stale=(await OBR.scene.local.getItems()).filter(i=>i.metadata?.[MARK]||i.metadata?.[SKULL]);if(stale.length)await OBR.scene.local.deleteItems(stale.map(i=>i.id));await scan(await OBR.scene.items.getItems(),false)});
}
