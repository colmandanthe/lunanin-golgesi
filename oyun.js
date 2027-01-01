import * as THREE from './three.js'
import {GLTFLoader} from './loader.js'
const asset=['./room0.webp?v=2','./bed.webp?v=2','./yarn.webp','./room1.webp?v=2','./clock.webp','./puppy.webp?v=2']
async function loadCat(){
 const size=11434540,stride=786432,bytes=new Uint8Array(size)
 const bar=document.querySelector('progress'),message=document.querySelector('p')
 let next=0,done=0
 async function worker(){
  while(next<15){
   const id=next++,name='./luna-'+String(id).padStart(2,'0')+'.bin'
   for(let attempt=0;attempt<3;attempt++){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),30000)
    try{
     const r=await fetch(name,{signal:ctrl.signal,cache:attempt?'reload':'default'})
     if(!r.ok)throw Error('HTTP '+r.status)
     const chunk=await r.arrayBuffer()
     if(chunk.byteLength!==Math.min(stride,size-id*stride))throw Error('Eksik dosya')
     bytes.set(new Uint8Array(chunk),id*stride)
     bar.value=++done
     message.textContent=done===15?'Luna hazır…':'Luna yükleniyor  %'+Math.round(done*100/16)
     break
    }catch(e){
     if(attempt===2)throw e
     await new Promise(ok=>setTimeout(ok,(1+attempt)*450))
    }finally{clearTimeout(timer)}
   }
  }
 }
 await Promise.all(Array.from({length:4},worker))
 return bytes.buffer
}

function Luna(screen,room,sheets,canvas,sfx=()=>{},decor=[],{level=1,preview=false,kitchen=false,visit=null}={}){
const guided=!kitchen&&level===1&&!preview
const timeLimit=kitchen?20:level===1?30:20
const W=450,H=800,P=Math.PI,T=P*2,{min,max,abs,sin,cos,atan2,hypot,exp,floor,round}=Math
let c=screen.getContext('2d'),glint='#ffdd80',snow='#fff8de',aqua='#abfff1'
let clamp=(x,a=0,b=1)=>max(a,min(b,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(x,y,u)=>x+(y-x)*u,dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),diff=(a,b)=>atan2(sin(a-b),cos(a-b))
function at(x,y,fn,r=0,s=1,sy=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy);fn();c.restore()}
function fade(a,fn){if(a<=0)return;c.save();c.globalAlpha*=clamp(a);fn();c.restore()}
function draw(col,line,w=1){if(col){c.fillStyle=col;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}}
function oval(x,y,r,h,...a){c.beginPath();c.ellipse(x,y,r,h,0,0,T);draw(...a)}
function dot(x,y,r,...a){oval(x,y,r,r,...a)}
function box(x,y,w,h,r,...a){c.beginPath();c.roundRect(x,y,w,h,r);draw(...a)}
function text(t,x,y,size,col=snow,weight=700){c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.font=weight+' '+size+'px -apple-system, "Helvetica Neue", Arial, sans-serif';c.fillText(t,x,y+1)}
function line(pts,col,width){c.beginPath();for(let p of pts)c.lineTo(...p);draw(null,col,width)}
function radial(x,y,r,col,a=1){if(a<=0)return;fade(a,()=>{let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.5,col+'66');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)})}
function star(x,y,r,col=snow){at(x,y,()=>{c.beginPath();for(let j=0;j<8;j++){let d=j%2?.21:1;c.lineTo(d*.78*cos(j*P/4),d*sin(j*P/4))}c.closePath();draw(col)},0,r)}
function paw(x,y,col,k=1,r=0){at(x,y,()=>{oval(0,3,6,4.4,col);for(let j=0;j<4;j++)oval((j-1.5)*4.65,-4+abs(j-1.5)*2.3-1.5,2,2.48,col)},r,k)}
// Coordinates are in the same 450 by 800 space as the painted bowl.
const dish=kitchen?[317,213]:[389.5,156],dishScale=.90,feedingSpot=kitchen?[265,219]:[342,162],approach=kitchen?[238,219]:[315,162]
const dishBarrier=[...dish,20+30*dishScale,15+26*dishScale]
// Cache the scaled dish and its contact shadow at native resolution for both lamp states.
const patches=new Map()
// In this room two hint graphics are part of the scenery. Composite clean
// floor over them once for each light state, preserving the board seams.
function floorMask(source,x,y,rx,ry,dx){
 const w=rx*2,h=ry*2,layer=canvas(w,h),g=layer.getContext('2d')
 g.drawImage(source,x-rx+dx,y-ry,w,h,0,0,w,h)
 const grain=g.getImageData(0,0,w,h)
 g.drawImage(source,x-rx,y-ry,w,h,0,0,w,h)
 const cleared=g.getImageData(0,0,w,h),data=cleared.data
 for(let j=0;j<h;j++){
  const span=Math.sqrt(1-(j/ry-1)**2)*rx
  const left=Math.max(0,floor(rx-span)),right=Math.min(w-1,2*rx-left)
  const row=j*w*4
  for(let i=left+1;i<right;i++){
   const pos=row+i*4,u=(i-left)/(right-left)
   for(let k=0;k<3;k++){
    const edge=data[row+right*4+k]
    const base=mix(data[row+left*4+k],ry>50&&j<48?mix(data[row+left*4+k]*.67,edge,ease((j-37)/11)):edge,u)
    const detail=grain.data[pos+k]-(grain.data[pos+k-4]+grain.data[pos+k+4])*.5
    data[pos+k]=base+detail
   }
  }
 }
 g.putImageData(cleared,0,0)
 return layer
}
function drawRoom(source){
 c.drawImage(source,0,0,W,H)
 if(!source?.width)return
 const [cx,cy]=dish,r=56
 if(!patches.has(source)){
  const size=round(2*r*source.width/W),layer=canvas(size,size),g=layer.getContext('2d')
  g.scale(size/(2*r),size/(2*r))
  g.translate(r,r)
  g.imageSmoothingQuality='high'
  g.drawImage(source,-cx*dishScale,-cy*dishScale,W*dishScale,H*dishScale)
  if(!guided){
   const floor=floorMask(source,796,236,40,23,-75)
   g.drawImage(floor,(378-cx)*dishScale,(106.5-cy)*dishScale,40*dishScale,23*dishScale)
  }
  const edge=g.createRadialGradient(0,-7,43,0,-7,52)
  edge.addColorStop(0,'#fff');edge.addColorStop(1,'#fff0')
  g.globalCompositeOperation='destination-in'
  g.fillStyle=edge;g.fillRect(-r,-r,r*2,r*2)
  const corner=guided?null:floorMask(source,817,1529,70,70,-130)
  patches.set(source,{layer,corner})
 }
 const {layer,corner}=patches.get(source)
 c.drawImage(layer,cx-r,cy-r,2*r,2*r)
 if(corner)c.drawImage(corner,373.5,729.5,70,70)
}
const dishDistance=([X,Y])=>hypot((X-dish[0])/dishBarrier[2],(Y-dish[1])/dishBarrier[3])
const A=[[76,536],[121,522],[188,503],[252,476],[246,399]],B=[[255,482],[280,419],[276,350],[263,310],[208,271],[184,255]],C=[[184,255],[236,231],[306,190],approach,feedingSpot]
const nodes=[[77,535],[254,474],[189,256],feedingSpot]
let fast=0,x,y,dir,step,speed,t,mode,target,phase,angle,lamp,wake,points,goal,tapTime,tapPoint,hint,last,foot,trail,best,notice,noticeAt,done,paused,keys={},mute=false,walkBlend,fadeOut
// The display and the safe area share one shadow axis per lamp.
const lamps=[
 {foot:[213,533],path:[[389,547],[372,630],[301,681]],length:153,base:58,end:65},
 {foot:[158,343],path:[[54,303],[34,366],[52,439]],length:170,base:29,end:43}
]
const kitchenBlocks=[ [213,517,88,71],[158,343,49,36],[403,353,111,87],[339,424,41,56],dishBarrier ]
const kitchenPins=[[113,556],[136,521],[146,492],[170,475],[217,495],[277,520],[285,590],[219,606],[146,621],[129,417],[99,355],[103,287],[156,293],[214,342],[213,375],[176,399],[231,298],[232,240],[305,275],[266,370],[75,526],[90,465],[300,633],approach,feedingSpot]
function lightAt(a,u){
 const [p,q,r]=a.path,v=1-u
 return [0,1].map(j=>p[j]*v*v+2*q[j]*u*v+r[j]*u*u)
}
function refreshLight(a){
 a.pos=lightAt(a,ease(a.u))
 const [X,Y]=a.foot
 a.rot=atan2(Y-a.pos[1],X-a.pos[0])
 a.cs=cos(a.rot);a.sn=sin(a.rot)
}
function kitchenReset(){
 for(const a of lamps){a.u=a.target=0;refreshLight(a)}
}
function lanternAt(p){
 return lamps.findIndex(a=>hypot((p[0]-a.pos[0])/40,(p[1]-a.pos[1]+34)/53)<1)
}
function shiftLight(i){
 if(paused||mode!=='play')return
 const a=lamps[i]
 a.target=1-a.target;started=true;fx('turn')
}
function kitchenTick(dt){
 for(const a of lamps)if(a.u!==a.target){
  a.u+=clamp(a.target-a.u,-dt*1.18,dt*1.18)
  refreshLight(a)
 }
}
function kitchenShade([X,Y]){
 if(hypot((X-212)/106,(Y-523)/65)<1)return true
 return lamps.some(a=>{
  const dx=X-a.foot[0],dy=Y-a.foot[1],along=dx*a.cs+dy*a.sn
  const side=dy*a.cs-dx*a.sn
  const radius=mix(a.base,a.end,clamp(along/a.length))
  const over=along-clamp(along,0,a.length)
  return hypot(side,over*(a===lamps[0]?.73:1))<radius+5
 })
}
function onFloor([X,Y]){
 return X>=31&&X<=418&&Y>max(146,253-.61*X,.598*X-5)&&Y<min(711,600+.94*X,1020-.9*X)
}
function kitchenAllowed(p){
 return onFloor(p)&&kitchenBlocks.every(([X,Y,w,h])=>hypot((p[0]-X)/w,(p[1]-Y)/h)>1)&&
 lamps.every(a=>hypot((p[0]-a.pos[0])/43,(p[1]-a.pos[1])/34)>1)
}
function kitchenTap(p,drag){
 const i=lanternAt(p)
 if(i>=0){if(!drag)shiftLight(i);return}
 if(!onFloor(p)&&dishDistance(p)>1.12)return
 if(dishDistance(p)<1.12)p=feedingSpot
 if(!kitchenAllowed(p)){
  const options=kitchenPins.filter(kitchenAllowed).sort((a,b)=>dist(p,a)-dist(p,b))
  if(!options.length||dist(p,options[0])>74)return
  p=options[0]
 }
 if(drag&&goal&&dist(p,goal)<7)return
 const via=p===feedingSpot&&x<approach[0]-4
 const path=route(via?approach:p)
 if(!path.length)return
 if(via)path.push(p)
 started=true;goal=p;points=path
 if(!drag)fx('tap')
}
const art=[[128,39,397,555],[670,38,500,567],[103,623,442,599],[672,704,485,480]]
function prop(id,X,Y,w,h){
 const [u,v,r,b]=art[id],k=decor[6].width/1254
 c.drawImage(decor[6],u*k,v*k,r*k,b*k,X-w/2,Y-h,w,h)
}
function ground(X,Y,w,h,alpha=.95){
 at(X,Y,()=>radial(0,0,1,'#260f29',alpha),0,w,h)
}
// Pre-render soft silhouettes. The handle and utensil shadows extend past the bodies.
function silhouette(a,index){
 const layer=canvas(680,348),g=layer.getContext('2d')
 g.scale(2,2);g.translate(72,87)
 const L=a.length,B=a.base,D=a.end
 g.fillStyle=g.strokeStyle='#241737'
 g.lineCap='round';g.lineJoin='round'
 if(!index){
  g.lineWidth=17
  for(const offset of [-50,-4,47]){
   g.beginPath();g.moveTo(-10,offset*.86);g.lineTo(L,offset);g.stroke()
  }
  g.beginPath();g.ellipse(10,0,59,54,0,0,T);g.fill()
  g.beginPath();g.ellipse(L-7,0,102,68,0,0,T);g.fill()
 }else{
 g.beginPath()
 g.moveTo(0,-B);g.bezierCurveTo(52,-B-5,L-48,-D,L,-D)
 g.bezierCurveTo(L+D*1.06,-D,L+D*1.06,D,L,D)
 g.bezierCurveTo(L-36,D,45,B+5,0,B)
 g.bezierCurveTo(-B,B,-B,-B,0,-B);g.fill()
 for(const [h,dir,width] of [[46,-.28,13],[62,.03,11],[43,.31,13]]){
  g.save();g.translate(L-5,dir*74);g.rotate(dir);g.lineWidth=9
  g.beginPath();g.moveTo(-38,0);g.lineTo(h,0);g.stroke()
  g.beginPath();g.ellipse(h,0,19,width,0,0,T);g.fill();g.restore()
 }
 }
 // Blur the alpha mask once. Canvas filter support varies in mobile webviews.
 const w=340,h=174,soft=canvas(w,h),b=soft.getContext('2d')
 b.drawImage(layer,0,0,w,h)
 const im=b.getImageData(0,0,w,h),data=im.data
 const scan=new Float32Array(w*h),temp=new Float32Array(w*h)
 for(let j=0;j<w*h;j++)scan[j]=data[j*4+3]
 const radius=index?4:5
 for(let pass=0;pass<3;pass++){
  for(let j=0;j<h;j++)for(let i=0,sum=0;i<w+radius;i++){
   if(i<w)sum+=scan[j*w+i]
   if(i>2*radius)sum-=scan[j*w+i-2*radius-1]
   if(i>=radius)temp[j*w+i-radius]=sum/(2*radius+1)
  }
  for(let i=0;i<w;i++)for(let j=0,sum=0;j<h+radius;j++){
   if(j<h)sum+=temp[j*w+i]
   if(j>2*radius)sum-=temp[(j-2*radius-1)*w+i]
   if(j>=radius)scan[(j-radius)*w+i]=sum/(2*radius+1)
  }
 }
 for(let j=0;j<w*h;j++){data[4*j]=37;data[4*j+1]=24;data[4*j+2]=56;data[4*j+3]=scan[j]}
 b.putImageData(im,0,0)
 return soft
}
function kitchenDraw(){
 c.drawImage(decor[5],0,0,W,H)
 for(const a of lamps)radial(...a.pos,175,'#ffbd42',.58)
 for(const [i,a] of lamps.entries()){
  if(!a.mask)a.mask=silhouette(a,i)
  at(...a.foot,()=>fade(.77,()=>c.drawImage(a.mask,-72,-87,340,174)),a.rot)
 }
 const layers=[]
 for(const a of lamps){
  const [X,Y]=a.pos
  ground(X,Y-1,51,19)
  layers.push([Y,()=>{
   radial(X,Y-38,65+sin(t*9)*2,'#ffb43b',.64)
   prop(0,X,Y+2,64,87);radial(X,Y-31,23,'#fff17a',.18+.06*cos(t*10))
  }])
 }
 ground(213,523,132,75);ground(156,540,25,10);ground(273,540,25,10);ground(213,567,22,9);ground(158,343,58,24)
 ground(dish[0],dish[1]+14,43,19)
 ground(408,390,140,71,.86)
 oval(422,355,95,72,'#643b2a')
 oval(422,351,96,72,'#986647')
 oval(422,346,96,72,'#e4b38d')
 prop(3,dish[0],dish[1]+22,56,49)
 at(450,342,()=>{c.scale(.92,.92);c.translate(-450,-337);dog()})
 c.save()
 c.translate(450,354);c.scale(.83,.83);c.translate(-450,-367)
 c.beginPath();c.moveTo(450,386);c.bezierCurveTo(404,373,387,411,379,452)
 c.lineTo(370,466);c.bezierCurveTo(391,484,425,494,450,497);c.closePath();c.clip()
 c.drawImage(room,0,0,W,H);c.restore()
 clock()
 layers.push([533,()=>c.drawImage(decor[7],107,369,213,211)],[343,()=>prop(2,158,354,80,109)],[y,cat])
 layers.sort((a,b)=>a[0]-b[0])
 for(const [,paint] of layers)paint()
 c.save();c.shadowColor='#23162b99';c.shadowBlur=10;c.shadowOffsetY=4
 c.beginPath();c.arc(31,31,22,0,T);c.clip();c.drawImage(room,0,0,W,H);c.restore()
 c.save();c.beginPath();c.roundRect(147.5,10,155,47,23.5);c.clip();c.drawImage(room,0,0,W,H);c.restore()
}

const bed=kitchen?[-500,-500]:[68,428],gate=[76,504],ball=[169,541],initialSpot=[126,542]
let sleep,pet,petAt,ballAt,lickAt,nextBlink,blinkAt,wasClose,aimPet,queued,hop,lift,roll,travel,vx,vy,contact,drift,hit,playSpot,apex
const bedDist=p=>hypot((p[0]-bed[0])/66,(p[1]-bed[1])/54)
function clearPet(){
 sleep=lift=roll=travel=vx=vy=drift=apex=0;hop=-1;pet=aimPet='';queued=null;wasClose=hit=false;petAt=ballAt=lickAt=blinkAt=-10;nextBlink=25+Math.random()*25
 ball[0]=kitchen?-500:169;ball[1]=541;playSpot=initialSpot.slice();contact=0
}
function enter(n){pet=n;petAt=t}
function inside(){return ['up','rest','wake','down'].includes(pet)}
function cueExit(request){
 queued=request
 if(pet==='rest'){enter('wake')}
}
function targetYarn(){
 let q=atan2((y-ball[1])/.62,x-ball[0]),best=Infinity,pt
 for(let i=0;i<36;i++){
  let r=q+i*T/36,u=[ball[0]+44*cos(r),ball[1]+27*sin(r)]
  if(!allowed(u)||!safe(u))continue
  let w=dist(u,[x,y])+(reachable([x,y],u,true)?0:26)
  if(w<best){pt=u;best=w}
 }
 return pt||initialSpot.slice()
}
function bedMotion(dt,manual){
 if(!inside()&&aimPet==='bed'&&!points.length&&!manual&&dist([x,y],gate)<4){
   if(abs(diff(P/2,dir))>.08){dir+=clamp(diff(P/2,dir),-8*dt,8*dt);walkBlend=max(0,walkBlend-6*dt);speed=0;return true}
   enter('up');aimPet='';goal=null;points=[];trail=[]
 }
 if(!inside())return false
 if(manual&&pet!=='up')cueExit(null)
 walkBlend=0;speed=0
 let age=t-petAt
 if(pet==='up'||pet==='down'){
  let up=pet==='up',u=clamp(age/.9),a=clamp((u-.17)/.60),f=ease(a),b=up?f:1-f
  x=mix(gate[0],bed[0],b);y=mix(gate[1],bed[1],b)
  dir=up?P/2:-P/2;hop=u;apex=4*a*(1-a)
  lift=11*b+36*apex
  if(u>=1){
   hop=-1
   if(up){enter(queued||manual?'wake':'rest');lift=11}
   else{
    enter('');canNap=false;lift=0;let q=queued;queued=null
    if(q)press(...q)
   }
  }
 }else if(pet==='rest'){
  dir+=clamp(diff(0,dir),-dt*4.9,dt*4.9)
  sleep=clamp((age-.21)/1.04);lift=11-2*ease(sleep)
 }else{
  sleep=max(0,sleep-dt*2.36);lift=11-2*ease(sleep)
  if(sleep<.34)dir+=clamp(diff(-P/2,dir),-dt*7.4,dt*7.4)
  if(sleep===0&&abs(diff(-P/2,dir))<.03)enter('down')
 }
 return true
}
function advanceBall(dt){
 if(hypot(vx,vy)<2){vx=vy=0;return}
 let decay=exp(-3.1*dt),dx=vx*(1-decay)/3.1,dy=vy*(1-decay)/3.1
 ball[0]+=dx;ball[1]+=dy;roll+=dx/18;travel+=hypot(dx,dy);drift+=dy/22
 vx*=decay;vy*=decay
 if(ball[0]<127||ball[0]>290){ball[0]=clamp(ball[0],127,290);vx*=-.54}
 const bank=553-24*ease((ball[0]-167)/67),guard=490+30*ease((ball[0]-184)/52)
 if(ball[1]>bank){ball[1]=bank;vy=-abs(vy)*.55}
 if(ball[1]<guard){ball[1]=guard;vy=abs(vy)*.45}
}
function petTick(dt,walking){
 let d=dist([x,y],ball)
 if(walking||mode!=='play'){if(pet==='yarn'&&!hit)ballAt=-10;pet=''}
 if(!walking&&mode==='play'&&!pet&&d<53&&hypot(vx,vy)<5&&(aimPet==='yarn'||(t-ballAt>3&&d<45))){
  enter('yarn');ballAt=-10;hit=false;aimPet=''
 }
 if(pet==='yarn'){
  if(!hit){
   const a=atan2((y-ball[1])/.62,ball[0]-x)
   dir+=clamp(diff(a,dir),-dt*8.2,dt*8.2)
   if(abs(diff(a,dir))<.06&&ballAt<0)ballAt=t
   if(ballAt>=0&&t-ballAt>=.306){
    hit=true;contact=t;travel=0
    let side=ball[0]>226?-1:1
    let dx=cos(dir),dy=-sin(dir)
    if(ball[0]<182&&dx<0||ball[0]>235&&dx>0)dx=side*.7
    if(abs(dx)<.45)dx=side*.76
    vx=dx*280;vy=clamp(dy*55+(ball[1]>528?-83:36),-113,92)
    fx('tap')
   }
  }
  if(hit&&t-ballAt>1.167)pet='played'
 }
 if(pet==='played'&&d>58)pet=''
 if(t>=nextBlink&&sleep===0&&mode==='play'){blinkAt=t;nextBlink=t+25+Math.random()*25}
 const close=dist([x,y],dish)<78
 if(close&&!wasClose&&t-lickAt>3.5)lickAt=t
 if(mode==='win'&&t-done>3.34&&lickAt<done+3)lickAt=t
 wasClose=close
}
function expression(){
 return {blink:t-blinkAt,curl:ease(sleep),hop,play:pet==='yarn'&&ballAt>=0?clamp((t-ballAt)/1.167):-1,lick:t-lickAt}
}
function paintBed(front){
 const X=bed[0],Y=bed[1],k=140
 if(!front){
  at(X-1,Y+4,()=>radial(0,0,1,'#310f26',.91),0,80,47)
  at(X,Y+3,()=>radial(0,0,1,'#2b0d21',.9),0,68,42)
  c.drawImage(decor[0],X-k/2,Y-k/2-9,k,k)
 }else if(inside()&&apex<.2&&y<Y+9){
  c.save();c.beginPath();c.moveTo(X-58,Y-15);c.bezierCurveTo(X-56,Y+30,X+56,Y+30,X+58,Y-15)
  c.lineTo(X+64,Y+48);c.lineTo(X-64,Y+48);c.closePath();c.clip()
  c.drawImage(decor[0],X-k/2,Y-k/2-9,k,k);c.restore()
 }
 if(front&&sleep>.72)for(let j=0;j<3;j++){
  let f=(t*.31+j/3)%1;fade(sin(P*f)*ease((sleep-.72)/.28),()=>at(X+22+17*f,Y-44-29*f,()=>text('z',0,0,12+8*f,'#fff4d8'),-.19))
 }
}
function paintBall(){
 let [X,Y]=ball,air=hit?max(0,1-(t-contact)*3.5)*abs(sin((t-contact)*21))*8:0
 at(X,Y+1,()=>radial(0,0,1,'#1c091c',.85),0,28+air,11+air*.3)
 at(X,Y,()=>radial(0,0,1,'#290e22',.83-air*.06),0,19,7)
 let right=2*ease((X-130)/33)-1
 at(X,Y,()=>{
  c.beginPath();c.moveTo(-39,10);c.bezierCurveTo(-28,21,-22,1,-34,5);c.bezierCurveTo(-42,9,-29,20,-16,9);c.quadraticCurveTo(-8,3,0,0)
  draw(null,'#532032',3.7);draw(null,'#bc3655',2.6);draw(null,'#ff9176',.96)
 },0,right,1)
 let f=((round(roll/T*32)%32)+32)%32
 at(X,Y-14-air,()=>{
  c.drawImage(decor[1],(f%8)*190,floor(f/8)*190,190,190,-21.5,-21.5,43,43)
 },drift)
}
let remaining,alarm,started,canNap,barked
function reset(){
 remaining=timeLimit;started=alarm=barked=false;canNap=true
 clearPet()
 if(kitchen)kitchenReset()
 x=77;y=kitchen?541:535;fast=0;dir=-1.19;step=0;speed=0;t=0;phase=0;lamp=0;angle=0;mode='play';points=[];goal=null;tapTime=-3;tapPoint=null;hint=3.5;wake=0;last=0;foot=0;trail=[];best=0;notice='';noticeAt=-8;paused=false;done=0;walkBlend=0;keys={};fadeOut=0
}
reset()
function fx(id){if(!mute)sfx(id,t,(x-225)/225)}
function message(s){notice=s;noticeAt=t}
function seg(p,a,b){let dx=b[0]-a[0],dy=b[1]-a[1],v=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy));return hypot(p[0]-a[0]-dx*v,p[1]-a[1]-dy*v)}
function near(p,path){let r=999;for(let i=1;i<path.length;i++)r=min(r,seg(p,path[i-1],path[i]));return r}
function safe(p){if(kitchen)return kitchenShade(p);return dist(p,bed)<44||seg(p,bed,nodes[0])<25||dist(p,initialSpot)<40|| dist(p,nodes[1])<43||dist(p,nodes[2])<43||(angle<.5?min(near(p,A),near(p,C))<46:near(p,B)<44)}
const clockX=kitchen?339:345,clockY=kitchen?402:460
const clockFoot=[clockX,clockY+27,42,39]
const clockHit=([X,Y])=>hypot(X-clockX,(Y-clockY)/1.06)<37||(abs(X-clockX)<36&&abs(Y-clockY-48)<13)
const pauseHit=([X,Y])=>hypot(X-31,Y-31)<=25
function allowed([X,Y]){if(kitchen)return kitchenAllowed([X,Y]);return dishDistance([X,Y])>1&&bedDist([X,Y])>1&&X>=33&&X<=412&&Y>=115&&Y<=567&&((X-clockFoot[0])/clockFoot[2])**2+((Y-clockFoot[1])/clockFoot[3])**2>1&&((X-192)/70)**2+((Y-372)/75)**2>1&&((X-96)/74)**2+((Y-224)/83)**2>1&&((X-405)/105)**2+((Y-369)/117)**2>1&&((X-254)/73)**2+((Y-613)/74)**2>1}
function reachable(a,b,shade=false){
 for(let [cx,cy,w,h] of kitchen?kitchenBlocks:[dishBarrier,clockFoot,[68,428,66,54],[192,372,70,75],[96,224,74,83],[405,369,105,117],[254,613,73,74]]){
 let p=[(a[0]-cx)/w,(a[1]-cy)/h],q=[(b[0]-cx)/w,(b[1]-cy)/h]
 if(dist(p,q)>.01&&seg([0,0],p,q)<1.00005)return false
 }
 let n=Math.ceil(dist(a,b)/5);for(let j=1;j<=n;j++){let p=[mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)];if(!allowed(p)||shade&&!safe(p))return false}return true}
const pins=kitchen?kitchenPins:[gate,[130,461],[140,431],[136,414],[116,474],[112,486],[160,453],[47,347],[126,452],[89,412],[149,321],[176,295],[195,278],[267,296],[278,363],[278,420],[305,466],[324,491],[235,463],[294,234],[147,119],[237,536],[72,456],...A,...B,...C,...nodes].filter(allowed)
function route(to){
 let p=[x,y];if(reachable(p,to,true))return [to]
 let q=[p,...(kitchen?pins.filter(kitchenAllowed):pins),to],cost=q.map(()=>1e6),via=[],used=new Set();cost[0]=0
 for(let z=0;z<q.length;z++){
  let i=-1;for(let j=0;j<q.length;j++)if(!used.has(j)&&(i<0||cost[j]<cost[i]))i=j
  if(i===q.length-1||cost[i]===1e6)break
  used.add(i)
  for(let j=1;j<q.length;j++)if(!used.has(j)){let d=dist(q[i],q[j]);if(cost[i]+d>=cost[j]||!reachable(q[i],q[j]))continue
  let lit=0;for(let k=0;k<6;k++)if(!safe([mix(q[i][0],q[j][0],(k+.5)/6),mix(q[i][1],q[j][1],(k+.5)/6)]))lit++
  let v=cost[i]+d*(1+lit*.4)+4;if(v<cost[j]){cost[j]=v;via[j]=i}
 }}
 let path=[],end=q.length-1;while(end&&via[end]!=null){path.unshift(q[end]);end=via[end]}return path
}
function toggle(){
 if(mode!=='play'||paused)return
 if(kitchen){shiftLight(y>420?0:1);return}
 if(abs(lamp-angle)>.2)return
 started=true;aimPet="";lamp=1-lamp;fx('turn');tapPoint=[237,717];tapTime=t;hint=t+3;points=[];goal=null;last=t;noticeAt=-8
 if(lamp===1&&dist([x,y],nodes[1])<46)phase=1
 if(lamp===0&&dist([x,y],nodes[2])<46&&phase===1)phase=2
}
function press(X,Y,drag=false){
 let p=[X,Y]
 if(!drag){
  if(mode!=='play'){
   if(mode==='win'&&visit){
    if(t-done<4.52||X<121||X>329)return
    if(Y>=480&&Y<=523){visit(kitchen?'salon':'mutfak');return}
    if(Y<426||Y>472)return
   }
   if(t-done>(mode==='win'?4.1:1.55)){reset();fx('turn')}
   return
  }
  if(paused){
   if(pauseHit(p))paused=false
   if(X>=109&&X<=341){
    if(Y>=381&&Y<=428)paused=false
    else if(Y>=451&&Y<=498)reset()
    else if(Y>=521&&Y<=568)mute=!mute
   }
   return
  }
  if(clockHit(p)){message('Zilden önce bitir');return}
  if(pauseHit(p)){paused=true;keys={};return}
  if(kitchen)return kitchenTap(p,false)
  if(guided&&dist(p,[408.5,764.5])<33){hint=t+5;fx('tap');return}
  if(dist(p,[240,698])<79||dist(p,[256,606])<61){toggle();return}
 }
 if(paused||mode!=='play')return
 if(kitchen)return kitchenTap(p,drag)
 if(Y>604)return
 let bedTap=bedDist([X,Y+10])<1.04||(canNap&&bedDist([X,Y])<1.29&&!inside()),ballTap=dist(p,[ball[0],ball[1]-11])<28
 if(inside()){if(!bedTap&&!drag)cueExit([X,Y,false]);return}
 let cue=''
 if(bedTap){p=gate;cue='bed'}else if(ballTap){playSpot=targetYarn();p=playSpot;cue='yarn'}else if(guided&&!drag&&phase<2&&dist(p,nodes[phase+1])<24)p=nodes[phase+1];else if(dishDistance(p)<1.08)p=nodes[3]
 else {
  p=[clamp(X,34,410),clamp(Y,116,566)]
  if(!allowed(p)){let r=999,d=null;for(let v of pins)if(dist(v,p)<r){d=v;r=dist(v,p)}p=d}
 }
 if(drag&&goal&&dist(p,goal)<7)return
 let path=route(p);if(!path.length)return
 // End the last walk straight, with both forepaws on the left of the dish.
 if(p===feedingSpot&&x<approach[0]-5){
  const pre=route(approach)
  if(pre.length)path=[...pre,feedingSpot]
 }
 if(cue==='yarn')pet=''
 started=true;aimPet=cue;points=path;goal=p;last=t
 if(!drag){tapPoint=p;tapTime=t;fx('tap')}
}
function key(k,down){
 k=k.toLowerCase();if(!down){keys[k]=false;return}
 if(k==='escape'||k==='p'){paused=!paused;keys={};return}
 if(kitchen&&(k==='1'||k==='2')){shiftLight(+k-1);return}
 if(k==='r'){reset();return}
 if(k===' '||k==='enter'){if(mode!=='play')reset();else if(paused)paused=false;else toggle();return}
 keys[k]=true
}
function tick(dt,elapsed=dt){
 if(paused)return;t+=dt
 if(kitchen&&mode==='play')kitchenTick(dt)
 angle+=clamp(lamp-angle,-dt*1.82,dt*1.82)
 if(mode==='fail'&&!barked&&t-done>=.31){fx('bark');barked=true}
 if(mode==='play'&&started){
   const prev=Math.ceil(remaining)
   remaining=max(0,remaining-elapsed)
   if(remaining<1e-7){
    remaining=0;alarm=true;mode='fail';done=t;keys={};points=[];goal=null;fx('alarm');return
   }
   if(Math.ceil(remaining)<prev&&remaining<=5)fx('tick')
 }
 if(mode==='win'){
  const u=ease((t-done)/.19)
  x=mix(x,feedingSpot[0],u);y=mix(y,feedingSpot[1],u)
  petTick(dt,false);dir+=clamp(diff(t-done>2.9?-1.41:.015,dir),-dt*6.7,dt*6.7)
 }if(mode!=='play'){walkBlend=max(0,walkBlend-dt*5);speed=0;return}
 let dx=+!!(keys.arrowright||keys.d)-!!(keys.arrowleft||keys.a),dy=+!!(keys.arrowdown||keys.s)-!!(keys.arrowup||keys.w),manual=dx||dy
 advanceBall(dt)
 if(manual){started=true;aimPet='';goal=null;points=[];last=t}
 while(points.length&&dist(points[0],[x,y])<(points.length>1?.02:2.2))points.shift()
 if(bedMotion(dt,manual))return
 let aim=manual?[x+dx*100,y+dy*100]:points[0]
 let len=aim?dist(aim,[x,y]):0
 if(aim){let a=atan2((y-aim[1])/.62,aim[0]-x);dir+=clamp(diff(a,dir),-6.7*dt,6.7*dt)}
 let vmax=91*(.82+y*.00037),move=aim?min(vmax,points.length<=1?len*6.5:vmax):0
 speed+=clamp(move-speed,-dt*630,dt*465)
 let D=0
 if(aim&&len>.005){let s=min(len,speed*dt*clamp(1.18-abs(diff(atan2((y-aim[1])/.62,aim[0]-x),dir))*.72,0,1)),X=mix(x,aim[0],s/len),Y=mix(y,aim[1],s/len)
 if(manual&&canNap&&bedDist([X,Y])<=1.28){keys={};points=route(gate);aimPet="bed"}
 else if(allowed([X,Y])){D=hypot(X-x,(Y-y)/.62);x=X;y=Y}else if(!manual){points=[];goal=null}
 }else goal=null
 petTick(dt,!!aim);let old=step;fast+=clamp(ease((D/dt/scale()-1.05)/.62)-fast,-dt*5,dt*5);step+=D/(mix(.298,.391,fast)*2.35*scale());walkBlend+=clamp((D>.01?1:0)-walkBlend,-dt*6,dt*7)
 if(floor(old*4)!==floor(step*4))fx('step')
 if(!inside()&&aimPet!=='bed'&&aimPet!=='yarn'&&canNap&&bedDist([x,y])<1.29 &&
    (manual||!points.length||(goal&&bedDist(goal)<1.3))){
   const toBed=route(gate)
   if(toBed.length){keys={};points=toBed;goal=gate;aimPet='bed';pet='';return}
 }
 if(!canNap&&bedDist([x,y])>1.55)canNap=true
 let p=[x,y],lit=!safe(p)
 if(lit&&(kitchen||t>1.1))wake+=dt*(kitchen?1.16:x>277&&y>260?.94:.72)
 else wake=max(0,wake-dt*.96)
 if(wake>1){mode='fail';done=t;points=[];goal=null;return}
 if(!kitchen&&dist(p,nodes[1])<35&&phase===0){if(lamp===1)phase=1;else if(best<1){best=1;fx('safe')}}
 if(dist(p,nodes[2])<35&&phase===1){if(lamp===0)phase=2;else if(best<2){best=2;fx('safe')}}
 if((kitchen||phase===2)&&dist(p,feedingSpot)<2.3){
  mode='win';done=t;fx('win');points=[];goal=null;keys={};speed=0
 }
 if(!kitchen&&dist(p,nodes[3])<10&&phase!==2&&t-noticeAt>3)message('Önce iki gölgeyi geç')
}
function scale(){return 32.3+.019*y}
function shade(){
 drawRoom(room)
 if(angle>0)fade(ease(angle),()=>drawRoom(decor[2]))
 for(let j=0;j<20;j++){
  const Y=127+(j*136.27-t*(4+j%4)+80000)%409,X=38+(j*135.7)%355+sin(t+j)*9
  fade(.27+.18*sin(t*2+j),()=>dot(X,Y,.58+j%3*.18,'#fff4cf'))
 }
}
function clock(){
 const a=alarm?t-done:10,ring=a<1.29,urgent=remaining<=5&&mode==='play',jig=ring?sin(a*65)*2.2:0
 const hot=ring||urgent
 const X=clockX,Y=clockY
 at(X,Y+34,()=>radial(0,0,1,'#36102b',.9),0,45,10)
 if(hot)radial(X,Y,60,'#ff472c',.56+.26*cos(10*t))
 at(X+jig,Y-abs(jig),()=>{
   c.drawImage(decor[3],-37,-38,74,76)
   const theta=T*remaining/60
   at(0,5.5,()=>{
     c.beginPath();c.arc(0,0,13.7,-P/2,-P/2+theta)
     draw(null,hot?'#ed3026':'#d96a28',2.15)
     line([[0,0],[-6,-6]],'#462536',2.3)
     line([[0,0],[11*sin(theta),-11*cos(theta)]],'#992431',1.6)
     dot(0,0,2.3,'#59243a');dot(-.4,-.5,.86,'#fff2a5')
   })
   if(ring)for(let d of [-1,1])for(let j=0;j<3;j++){
    const p=-.62+j*.49,l=cos(a*60)*2
    line([[d*(33+cos(p)*2),-25+sin(p)*16],[d*(39+cos(p)*4+l),-25+sin(p)*26]],'#ffe993',2.55)
   }
 },jig*.046)
 const sec=Math.ceil(remaining)
 at(X,Y+48,()=>{
   box(-35,-12.5,70,25,12.5,hot?'#9b2432':'#29192df7',hot?'#ffb074':'#f2bf84',1.1)
   text('0:'+String(sec).padStart(2,'0'),0,-1,16.5,snow)
 },0,urgent?1+.05*sin(t*9):1)
}
function dog(){
 let age=mode==='fail'?t-done:0
 let frame=clamp(floor(age*24),0,24)
 c.save()
 c.beginPath()
 c.moveTo(273,146);c.lineTo(450,146);c.lineTo(450,385)
 c.bezierCurveTo(407,385,393,388,383,425)
 c.lineTo(274,425);c.closePath();c.clip()
 c.drawImage(decor[4],(frame%5)*376,floor(frame/5)*584,376,584,280,150,188,292)
 c.restore()
 let Y=332+sin(t*2.26)*1.2
 if(mode==='fail'){
  const v=ease(age/.18)
  fade(v,()=>at(349,212-15*sin(P*clamp((age-.1)/.52)),()=>{
    c.lineWidth=4;c.strokeStyle='#752535';c.font='900 32px system-ui';c.textAlign='center';c.textBaseline='middle';c.strokeText('!',0,0)
    text('!',0,-1,32,'#ffe39a',900)
  },-.14,v))
 }else if(wake<=.05){
  for(let i=0;i<3;i++){let v=(i/3+t*.36)%1;fade(sin(v*P)*.84,()=>at(352-16*sin(P*v),Y-48-v*52,()=>text('z',0,0,14+7*v,snow),.25*sin(t+i)))}
 }else{
  box(321,252,95,23,12,'#301735d9','#ffd9a5a0',1.1)
  box(328,260,81*clamp(wake),7,3,wake<.6?'#ffcf60':'#ff6659')
 }
}
function tip(){
 if(!guided)return ""
 let rest=phase<2&&dist([x,y],nodes[phase+1])<35
 if(t-noticeAt<1.8)return notice;if(pet==='rest'&&sleep>.65)return 'Luna kestiriyor…';if(pet==='yarn')return 'Patiler iş başında!'
 if(wake>.16)return 'Çabuk, gölgeye dön!'
 if(rest||(phase===1)!==!!lamp)return 'Lambaya dokun'
 if(phase===2)return 'Mama kabına yürü'
 if(phase===0&&step<.1)return 'Patiye dokun'
 return phase===0?'Gölgede ilerle':'Köpeği uyandırma'
}
function guide(){
 if(inside())return
 let rest=phase<2&&dist([x,y],nodes[phase+1])<35,light=rest||(phase===1)!==!!lamp
 let v=light?[237,717]:nodes[phase+1],b=sin(4*t);if(t<hint&&t>3.5)b*=1.9
 if(!light&&phase!==2){
  let [X,Y]=v
  fade(.78+.17*b,()=>{radial(X,Y,33,glint,.38);dot(X,Y,18,'#36234095','#ffeda2a0',1.35);paw(X,Y,snow,1.13,.28);star(X+15,Y-13,4+b*2)})
 }else{
  let X=light?237:389,Y=light?717:159
  let k=light?45:31*dishScale;radial(X,Y,k*1.48,glint,.45)
  dot(X,Y,k+3*b,null,'#fff8bd',1.9);star(X+24,Y-k+6,9+b*4)
 }
 if(goal&&aimPet!=='bed')fade(.48+.14*cos(t*6),()=>dot(...goal,9,null,aqua,1.65))
 if(tapPoint&&t-tapTime<.66){let u=(t-tapTime)/.66;fade(1-u,()=>{dot(...tapPoint,9+29*u,null,snow,2);dot(...tapPoint,8-6*u,'#fffbeabf')})}
}

function cat(){
 const sz=scale(),a=dir,k=sz*4.35
 at(x,y+3-(inside()?10*clamp(lift/10):0),()=>radial(0,0,1,'#130a1b',.82-.63*apex),atan2(-sin(a)*.62,cos(a)),sz*1.27,sz*.54)
 const pose=sheets(a,step,walkBlend,t,mode,safe([x,y]),fast,expression(),mode==="win"?t-done:-1)
 if(!inside())for(let [xx,zz,height] of pose.feet){
  at(x+xx*sz,y+zz*.62*sz,()=>radial(0,0,1,'#100820',clamp(.9-4*(height-.109))),0,sz*.27,sz*.16)
 }
 let jump=lift
 c.drawImage(pose.img,x-k/2,y-.75*sz-k/2-jump,k,k)
}
function finish(){
 let u=ease((t-done-(mode==="win"?4.05:1.34))/.58),won=mode==='win'
 if(won&&t-done>3.8){box(199,19,41,31,9,'#ffebc3');text('1/1',220,35,19,'#46262a');for(let i=0;i<21;i++){let a=2.4*i,q=clamp((t-done-3.8-i*.015)/1.43),r=25+q*(45+i*2);star(367+r*cos(a),161+r*sin(a)+29*q*q,(5+i%8)*sin(P*q),i%3?glint:snow)}}
 fade(u,()=>{box(0,0,W,H,0,'#140c2390');at(225,393,()=>{box(-161,-86,322,won&&visit?233:188,27,'#291e39f8','#eeb578',1.7)
  paw(0,-84,'#ffd685',1.65);text(won?'Afiyet olsun, Luna!':alarm?'Süre doldu!':'Köpek uyandı',0,-32,25);text(won?(kitchen?'Mutfaktan sessizce geçtin.':'İki gölgeyi de sessizce geçtin.'):alarm?'Zil çaldı, köpek uyandı.':'Işıkta çok uzun kaldın.',0,2,15,'#eed6c8',500)
  box(-104,34,208,44,22,'#ffda91');text(won?'Tekrar oyna':'Yeniden dene',0,56,17,'#382039')
  if(won&&visit){
   box(-104,87,208,42,21,'#493656','#906979',1)
   text(kitchen?'Salona dön':'Mutfağı dene',0,107,16,snow)
  }
 },0,.86+.14*u)})
}
function render(){
 c.save();c.scale(screen.width/W,screen.height/H);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.lineJoin=c.lineCap='round'
 if(kitchen)kitchenDraw();else {
 shade();dog();clock();let behind=!inside()&&y<bed[1]-18&&x<139;if(!behind)paintBed(false);if(y>=ball[1])paintBall();if(guided&&mode==='play')guide();cat();if(behind)paintBed(false);paintBed(true);if(y<ball[1])paintBall()
 }
 if(mode==='win'){
  let f=t-done
  for(let k of [0.72,1.2,1.68,2.16]){
   let v=(f-k)/.34
   if(v>=0&&v<=1)fade(sin(v*P),()=>{for(let i of [-1,1])star(dish[0]+i*(9+9*v),dish[1]-17-15*v,3,'#ffedab')})
  }
 }
 if(mode!=='play')finish()
 else if(guided){let msg=tip();at(114,639,()=>{box(-98,-28,196,56,23,'#271931ed','#e6aa70be',1.2);text(msg,0,-8,15.5,snow,600)})
  for(let i=0;i<3;i++){let on=phase>i,now=phase===i;dot(96+i*18,651,now?3.6:2.4,on?glint:now?snow:'#513541',snow,.9)}
 }
 if(paused){box(0,0,W,H,0,'#170f29ac');box(65,261,320,336,28,'#261a34f9','#f4c88d',1.5);text(kitchen?'Gece Mutfağı':'Luna’nın Gölgesi',225,311,26);text('Zil çalmadan mamaya ulaş.',225,347,16,'#f8ddca',500)
 for(let [i,msg] of ['Devam et','Yeniden başla',mute?'Sesi aç':'Sesi kapat'].entries()){box(109,381+i*70,232,47,23,i===0?'#ffdc9b':'#433253');text(msg,225,404+i*70,17,i===0?'#281a31':snow)}}
 c.restore()
}
return {press,tick,render,key,reset,toggle,pauseHit,clockHit,clearKeys(){keys={}},lanternAt,pointerWalk:p=>kitchen?onFloor(p)&&lanternAt(p)<0:p[1]<595&&p[1]>92,status:()=>({level,guided,kitchen,lights:kitchen?lamps.map(a=>a.u):[],x,y,phase,lamp,angle,wake,mode,remaining,alarm,started,step,paused,goal,pet,sleep,lift,hop,apex,dir,ball:ball.slice(),travel,roll,aimPet,expression:expression(),meal:mode==="win"?t-done:-1,tip:tip()})}
}

async function actor(){
 const gltf=await new GLTFLoader().parseAsync(await loadCat(),'')
 const stage=new THREE.Scene(),model=gltf.scene
 model.scale.setScalar(2.35);stage.add(model)
 let feet=[]
 model.traverse(n=>{if(n.isBone&&n.name.includes('Paw'))feet.push(n);if(n.isSkinnedMesh)n.frustumCulled=false})
 const cam=new THREE.OrthographicCamera(-2.175,2.175,2.175,-2.175,.01,30)
 cam.position.set(0,6.48,7);cam.lookAt(0,.95,0)
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(324,324,false)
 stage.add(new THREE.HemisphereLight(0xfff4ed,0xbfc4d2,1.52))
 function sun(rgb,x,y,z,p){let light=new THREE.DirectionalLight(rgb,p);light.position.set(x,y,z);stage.add(light);return light}
 const key=sun(0xffdabc,3,4,3,2.4);sun(0xb4ceff,-2,4,-3,4.6);sun(0xffcc8d,2,2,-4,2)
 // Lean into the first row of food, easing out before the lick.
 // Correct the Eat tracks once, so replaying the clip cannot accumulate offsets.
 const eat=gltf.animations.find(a=>a.name==='Eat')
 const lean={Chest:.024,Neck:.035,Head:.029,UpperArmL:-.012,UpperArmR:-.012,ForearmL:-.012,ForearmR:-.012}
 const ramp=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
 for(const track of eat.tracks){
  const [bone,property]=track.name.split('.')
  if(property!=='position'||!Object.hasOwn(lean,bone))continue
  track.values=track.values.slice()
  for(let i=0;i<track.times.length;i++){
   const t=track.times[i],w=ramp((t-.1)/.46)*ramp((2.74-t)/.46)
   track.values[3*i]+=w*lean[bone]
   if(bone==='Head')track.values[3*i+1]+=w*.014
  }
 }
 const mixer=new THREE.AnimationMixer(model),clips=Object.fromEntries(gltf.animations.map(c=>[c.name,mixer.clipAction(c).play()]))
 for(let a of Object.values(clips))a.setEffectiveWeight(0)
 const tail=Array.from({length:12},(_,i)=>model.getObjectByName("Tail"+String(i).padStart(2,"0")))
 function settle(f){
  if(f<=0||f>=1)return
  const V=THREE.Vector3,Q=THREE.Quaternion
  const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
  const w=ease((f-.06)/.32)*ease((1-f)/.28)
  const start=tail[0].parent
  start.updateWorldMatrix(true,false)
  const parent=start.getWorldQuaternion(new Q()),local=new Q(),global=new Q()
  const world=model.getWorldQuaternion(new Q())
  for(let i=0;i<11;i++){
   const bone=tail[i],axis=tail[i+1].position.clone().normalize()
   global.multiplyQuaternions(parent,bone.quaternion)
   const a=axis.clone().applyQuaternion(global)
   const t=i/10, phase=ease((f-.19)/.72)
   const turn=.28+phase*.4+t*(1.65+phase*1.92)
   const height=.76-.75*phase-t*(.45-.35*phase)
   const b=new V(-Math.cos(turn)*Math.cos(height),Math.sin(height),Math.sin(turn)*Math.cos(height)).applyQuaternion(world)
   const original=a.clone()
   a.lerp(b,w).normalize()
   local.setFromUnitVectors(original,a)
   // Bend the chain in model space, retaining the local twist of each joint.
   const correction=local.clone()
   global.premultiply(correction)
   bone.quaternion.copy(parent).invert().multiply(global)
   parent.copy(global)
  }
 }
 return (yaw,step,blend,t,mode,shaded,fast,e={},meal=-1)=>{
  const win=mode==='win'
  let leap=e.hop>=0?1:0,curl=e.curl||0, tap=e.play>=0?1:0, eating=win&&meal<3, free=(1-leap)*(1-curl)*(1-tap)*(1-eating)
  function set(n,weight,sec){
   const a=clips[n];a.setEffectiveWeight(weight);a.time=Math.min(a.getClip().duration-1e-5,Math.max(0,sec||0))
  }
  set('Walk',free*blend*(1-fast),(step%1)*clips.Walk.getClip().duration)
  set('Trot',free*blend*fast,(step%1)*clips.Trot.getClip().duration)
  set('Idle',free*(1-blend),t%clips.Idle.getClip().duration)
  set('Play',tap*(1-curl),e.play*clips.Play.getClip().duration)
  set('Hop',leap,e.hop*.9);set('Curl',curl,1.19)
  set('Eat',eating?1:0,meal)
  set('Blink',1,curl>0?.09*curl:e.blink<.247?e.blink:0)
  set('Lick',1,e.lick<.39?e.lick:0)
  model.scale.y=2.35*(1+.022*curl*Math.sin(2.3*t))
  mixer.update(0);model.rotation.y=yaw;key.intensity=shaded?2.1:3.35
  settle(curl)
  renderer.render(stage,cam)
  return {img:renderer.domElement,feet:feet.map(f=>{let p=f.getWorldPosition(new THREE.Vector3());return [p.x,p.z,p.y]})}
 }
}

const main=document.querySelector('canvas')
function make(w,h){let el=document.createElement('canvas');el.width=w;el.height=h;return el}
function read(data){return new Promise((ok,no)=>{let im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=data})}
let ac
function sound(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}}
function sfx(id,t,p){
 if(!ac||ac.state!=='running')return
 function play(hz,end,v,d,delay=0,type='sine'){
 let a=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime+delay;a.frequency.setValueAtTime(hz,now);a.frequency.exponentialRampToValueAtTime(end,now+d);a.type=type;a.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(v,now+.007);g.gain.exponentialRampToValueAtTime(.0001,now+d);a.start(now);a.stop(now+d+.02)}
 if(id==='alarm'){
  // Alternating two bells with inharmonic overtones and short hammer transients.
  for(let j=0;j<13;j++){
   const start=ac.currentTime+j*.086,base=j%2?1237:988
   for(let [partial,level,tail] of [[1,.091,.24],[1.53,.043,.144],[2.62,.026,.087],[3.94,.016,.032]]){
    const tone=ac.createOscillator(),volume=ac.createGain()
    tone.frequency.value=base*partial
    tone.connect(volume);volume.connect(ac.destination)
    volume.gain.setValueAtTime(.0001,start);volume.gain.exponentialRampToValueAtTime(level,start+.002)
    volume.gain.exponentialRampToValueAtTime(.0001,start+tail)
    tone.start(start);tone.stop(start+tail+.01)
   }
  }
 }
 if(id==='tick')play(1100,530,.037,.055)
 if(id==='tap')play(850,581,.052,.17)
 if(id==='turn'){play(322,66,.082,.13,0,'triangle');play(405,91,.06,.12,.12,'triangle');play(1250,1200,.018,.41,.36)}
 if(id==='step')play(181+29*Math.sin(17*t),86,.025,.083,0,'triangle')
 if(id==='win'||id==='safe'){play(1372,1368,.061,.78);play(2741,2738,.018,.53);if(id==='win')for(let j=0;j<9;j++)play(2096+Math.random()*1450,2580,.011,.38,.07*j)}
 if(id==='bark'){play(203,71,.08,.33,0,'triangle');play(232,61,.084,.3,.25,'triangle')}
}
export async function boot(){
 const [cat,room,...sheets]=await Promise.all([actor(),...asset.map(read)])
 const args=new URLSearchParams(location.search)
 const kitchen=args.get('oda')==='mutfak',preview=args.get('rehber')==='0'
 if(kitchen){
  document.title='Gece Mutfağı · Luna’nın Gölgesi'
  main.setAttribute('aria-label','Gece Mutfağı. Zil çalmadan mamaya ulaş.')
  sheets.push(...await Promise.all(['mutfak','fener','masa'].map(id=>read('./'+id+'.webp'))))
 }
 const visit=next=>{location.search=next==='mutfak'?'?oda=mutfak&v=gece1':'?v=gece1'}
 const game=Luna(main,room,cat,make,sfx,sheets,{visit,level:kitchen?'mutfak':1,preview,kitchen})
 let last=null,pointer=null,away=document.hidden
 const coords=e=>{
  const b=main.getBoundingClientRect()
  return [(e.clientX-b.left)*450/b.width,(e.clientY-b.top)*800/b.height]
 }
 function release(){
  const p=pointer
  pointer=null
  if(p&&main.hasPointerCapture?.(p.id))main.releasePointerCapture(p.id)
 }
 main.addEventListener('contextmenu',e=>e.preventDefault())
 main.addEventListener('pointerdown',e=>{
  if(away||e.isPrimary===false||e.button!==0)return
  if(pointer&&pointer.id!==e.pointerId)return
  e.preventDefault()
  const pos=coords(e),s=game.status()
  const pending=!s.paused&&s.mode==='play'&&game.pauseHit(pos)
  const move=!pending&&!s.paused&&s.mode==='play'&&game.pointerWalk(pos)&&!game.clockHit(pos)
  pointer={id:e.pointerId,pos,pending,move}
  if(main.setPointerCapture)try{main.setPointerCapture(e.pointerId)}catch{}
  sound()
  if(!pending)game.press(...pos)
 })
 main.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id||away)return
  const pos=coords(e)
  if(pointer.pending&&(!game.pauseHit(pos)||Math.hypot(pos[0]-pointer.pos[0],pos[1]-pointer.pos[1])>13))pointer.pending=false
  if(pointer.move&&pos[0]>=0&&pos[0]<=450&&game.pointerWalk(pos))game.press(...pos,true)
 })
 main.addEventListener('pointerup',e=>{
  if(!pointer||e.pointerId!==pointer.id)return
  const pos=coords(e),tap=pointer.pending&&game.pauseHit(pos)&&Math.hypot(pos[0]-pointer.pos[0],pos[1]-pointer.pos[1])<=13
  release()
  if(tap&&!away&&!game.status().paused&&game.status().mode==='play')game.press(...pos)
 })
 for(let type of ['pointercancel','lostpointercapture'])main.addEventListener(type,e=>{
  if(pointer&&e.pointerId===pointer.id)pointer=null
 })
 window.addEventListener('keydown',e=>{
  if(away||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft',' '].includes(e.key))e.preventDefault()
  if(!e.repeat){sound();game.key(e.key,true)}
 })
 window.addEventListener('keyup',e=>game.key(e.key,false))
 // An in-app browser can blur while the page is still visible.
 window.addEventListener('blur',()=>{game.clearKeys();if(pointer?.pending)release()})
 function suspend(hidden){
  away=hidden;last=null
  if(hidden){release();game.clearKeys()}
 }
 document.addEventListener('visibilitychange',()=>suspend(document.hidden))
 window.addEventListener('pagehide',()=>suspend(true))
 window.addEventListener('pageshow',()=>suspend(document.hidden))
 function frame(t){
  if(!away&&!document.hidden){
   let real=last===null?0:Math.max(0,(t-last)/1000),remain=Math.min(.084,real),extra=real-remain
   last=t
   while(remain>.00001){const dt=Math.min(remain,1/90);game.tick(dt,dt+extra);extra=0;remain-=dt}
   game.render()
  }else last=null
  requestAnimationFrame(frame)
 }
 game.render();document.querySelector('aside').hidden=true;requestAnimationFrame(frame)
}
