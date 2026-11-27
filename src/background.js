import OBR from '@owlbear-rodeo/sdk';
const KEY='com.phantominitiative.tracker';
let queue=Promise.resolve();
OBR.onReady(async()=>{
  if(await OBR.player.getRole()!=='GM')return;
  await OBR.contextMenu.create({
    id:KEY+'/add-token',
    icons:[{icon:'/icon.svg',label:'Add to Phantom Initiative',filter:{roles:['GM'],every:[{key:'layer',value:'CHARACTER'}]}}],
    onClick(context){
      const items=context.items.filter(i=>i.layer==='CHARACTER');
      if(!items.length)return;
      queue=queue.catch(console.error).then(async()=>{
        if(await OBR.player.getRole()!=='GM')return;
        const owner=await OBR.player.getId();
        const key=KEY+'/imports/'+owner;
        const metadata=await OBR.room.getMetadata();
        const previous=Array.isArray(metadata[key])?metadata[key]:[];
        const request={id:crypto.randomUUID(),items:items.map(i=>({id:i.id,name:i.name,image:i.image?.url||''}))};
        await OBR.room.setMetadata({[key]:[...previous,request]});
        await OBR.notification.show('Queued for Phantom Initiative: '+items.length+' token(s). Open the tracker to view them.');
      }).catch(console.error);
      return queue;
    }
  });
});
