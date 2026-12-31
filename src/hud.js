// Local vector overlays use token-relative coordinates. No remote assets or font metrics.
export const HUD='com.phantominitiative.tracker/hud';
const ink='#151720';
const white='#ffffff';
const M=0,L=1,Q=2,Z=5;
const digits={
 '0':[[M,3,0],[Q,6,0,6,4],[L,6,6],[Q,6,10,3,10],[Q,0,10,0,6],[L,0,4],[Q,0,0,3,0],[Z]],
 '1':[[M,0,2],[L,3,0],[L,3,10],[M,0,10],[L,6,10]],
 '2':[[M,0,3],[Q,0,0,3,0],[Q,6,0,6,2.6],[Q,6,4,4.5,5.4],[L,0,10],[L,6.5,10]],
 '3':[[M,0,1],[Q,6,-2,6,2.5],[Q,6,5,2,5],[Q,6,5,6,7.5],[Q,6,11.5,0,9]],
 '4':[[M,5,10],[L,5,0],[L,0,7],[L,7,7]],
 '5':[[M,6,0],[L,0.5,0],[L,0,4.8],[Q,6,3,6,7],[Q,6,11.5,0,9]],
 '6':[[M,5,0],[Q,0,1,0,7],[Q,0,10,3,10],[Q,6,10,6,7],[Q,6,2.5,0,5.5]],
 '7':[[M,0,0],[L,6,0],[L,1.5,10]],
 '8':[[M,3,5],[Q,0,5,0,2.5],[Q,0,0,3,0],[Q,6,0,6,2.5],[Q,6,5,3,5],[Q,0,5,0,7.5],[Q,0,10,3,10],[Q,6,10,6,7.5],[Q,6,5,3,5]],
 '9':[[M,1,10],[Q,6,9,6,3],[Q,6,0,3,0],[Q,0,0,0,3],[Q,0,7.5,6,4.5]],
 '/':[[M,0,11],[L,6,-1]]
};
function label(value,height,width){
 const text=String(value), k=Math.min(height/10,width/(text.length*9));
 const commands=[...text].flatMap((d,i)=>digits[d].map(([op,...args])=>
  [op,...args.map((v,j)=>k*(v+(j%2?-5:(i-(text.length-1)/2)*9-3)))]));
 return {commands,stroke:white,line:1.75*k,fill:ink,opacity:0};
}
function capsule(x,y,w,h){
 const r=Math.min(h,w)/2, b=y+h, e=x+w;
 return [[M,x+r,y],[L,e-r,y],[Q,e,y,e,y+r],[L,e,b-r],[Q,e,b,e-r,b],
  [L,x+r,b],[Q,x,b,x,b-r],[L,x,y+r],[Q,x,y,x+r,y],[Z]];
}
const color=(v,fallback)=>/^#[a-f0-9]{6}$/i.test(v)?v:fallback;
export function hudParts({w,h},data){
 const size=Math.min(w,h), parts=[];
 if(!(size>0))return parts;
 const add=(name,x,y,style)=>parts.push({name,x,y,...style});
 const number=(name,x,y,value,height,width)=>{
  const style=label(value,height,width);
  add(name+' outline',x,y,{...style,line:style.line*1.85,stroke:ink});
  add(name,x,y,style);
 };
 if(Number.isSafeInteger(data.hp)&&data.hp>=0&&Number.isSafeInteger(data.max)&&data.max>0){
  const y=-h/2-11;
  add('HP track',0,y,{commands:capsule(-50,-7,100,14),fill:ink,opacity:.92,stroke:'#090b10',line:1});
  const filled=98*Math.min(data.hp/data.max,1);
  if(filled>0)add('HP fill',0,y,{commands:capsule(-49,-6,filled,12),fill:color(data.color,'#be3743')});
  number('HP value',0,y,data.hp+'/'+data.max,8,87);
 }
 if(Number.isSafeInteger(data.ac)&&data.ac>=0){
  const x=w/2-7,y=h/2-9;
  add('AC shield',x,y,{commands:[[M,0,-20],[L,17,-14],[L,17,-2],[Q,17,13,0,21],[Q,-17,13,-17,-2],[L,-17,-14],[Z]],
   fill:color(data.shield,'#222532'),opacity:.76,stroke:'#0d0f16',line:1.5});
  number('AC value',x,y,data.ac,12,26);
 }
 return parts;
}

// Keep all pieces attached during dragging. Only rebuild a token when its data or geometry changes.
export async function syncHud(scene,buildPath,items,rows,gm,dimensions){
 const byToken=new Map(rows.filter(r=>r.token&&r.hud).map(r=>[r.token,r.hud]));
 const existing=(await scene.local.getItems(i=>!!i.metadata?.[HUD])).filter(i=>i.metadata?.[HUD]);
 if(!byToken.size&&!existing.length)return;
 const dpi=await scene.grid.getDpi(), remove=[], add=[], groups=new Map();
 for(const i of existing){
  if(!groups.has(i.attachedTo))groups.set(i.attachedTo,[]);
  groups.get(i.attachedTo).push(i);
 }
 for(const t of items){
  const data=byToken.get(t.id);
  if(!data||t.layer!=='CHARACTER'||(!gm&&t.visible===false))continue;
  const key=JSON.stringify([data,dpi,t.grid,t.image?.width,t.image?.height,t.scale,t.rotation,t.visible]);
  const old=groups.get(t.id);
  if(old?.length&&old.every(i=>i.metadata[HUD].key===key&&i.metadata[HUD].count===old.length)){
   groups.delete(t.id);continue;
  }
  const {center,w,h}=dimensions(t,dpi), k=Math.min(w,h)/100;
  if(!Number.isFinite(k)||k<=0)continue;
  const parts=hudParts({w:w/k,h:h/k},data);
  for(const [index,p] of parts.entries()){
   const item=buildPath().commands(p.commands).fillColor(p.fill).fillOpacity(p.opacity??1)
    .strokeColor(p.stroke||ink).strokeWidth(p.line??0).strokeOpacity(p.line?1:0)
    .position({x:center.x+p.x*k,y:center.y+p.y*k}).scale({x:k,y:k})
    .layer('ATTACHMENT').attachedTo(t.id).name('Phantom '+p.name)
    .locked(true).disableHit(true).disableAutoZIndex(true).disableAttachmentBehavior(['COPY','ROTATION','SCALE','LOCKED'])
    .metadata({[HUD]:{key,count:parts.length}}).build();
   item.zIndex=(t.zIndex||0)+10+index;
   add.push(item);
  }
 }
 for(const group of groups.values())for(const item of group)remove.push(item.id);
 if(remove.length)await scene.local.deleteItems(remove);
 if(add.length)await scene.local.addItems(add);
}
