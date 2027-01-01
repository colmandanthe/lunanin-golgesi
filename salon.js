import * as THREE from './three.js'
import {GLTFLoader} from './loader.js'
const asset=['./room0.webp?v=2','./bed.webp?v=2','./yarn.webp','./room1.webp?v=2','./clock.webp','./puppy.webp?v=2','./esyalar.webp']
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

function Luna(screen,room,sheets,canvas,sfx=()=>{},decor=[],initial=0){
const guided=false,timeLimit=30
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
const dish=[389.5,156],dishScale=.90,feedingSpot=[342,162],approach=[315,162]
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
const bed=[68,428],gate=[76,504],ball=[169,541],initialSpot=[126,542]
let sleep,pet,petAt,ballAt,lickAt,nextBlink,blinkAt,wasClose,aimPet,queued,hop,lift,roll,travel,vx,vy,contact,drift,hit,playSpot,apex
const bedDist=p=>hypot((p[0]-bed[0])/66,(p[1]-bed[1])/54)
function clearPet(){
 sleep=lift=roll=travel=vx=vy=drift=apex=0;hop=-1;pet=aimPet='';queued=null;wasClose=hit=false;petAt=ballAt=lickAt=blinkAt=-10;nextBlink=25+Math.random()*25
 ball[0]=169;ball[1]=541;playSpot=initialSpot.slice();contact=0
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
 if(level===8&&!inside()&&aimPet==='bed'&&!points.length&&!manual&&dist([x,y],gate)<4){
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
function petTick(dt,walking){
 let d=dist([x,y],ball)
 if(walking||mode!=='play'){if(pet==='yarn'&&!hit)ballAt=-10;pet=''}
 if(level===2&&shot&& !walking&&mode==='play'&&!pet&&d<53&&hypot(vx,vy)<5&&(aimPet==='yarn'||(t-ballAt>3&&d<45))){
  enter('yarn');ballAt=-10;hit=false;aimPet=''
 }
 if(pet==='yarn'){
  if(!hit){
   const a=atan2((y-ball[1])/.62,ball[0]-x)
   dir+=clamp(diff(a,dir),-dt*8.2,dt*8.2)
   if(abs(diff(a,dir))<.06&&ballAt<0)ballAt=t
   if(ballAt>=0&&t-ballAt>=.306){
    hit=true;contact=t;travel=0
    vx=shot[0];vy=shot[1];shot=null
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
const trials=[
 ['Esinti','Perde gölgeleri değiştiriyor.','Gölge yaklaşınca ilerle, uzaklaşınca','taburenin ya da saksının yanında bekle.','Zamanlama'],
 ['Yumak Bilardosu','Yumaktan yıldıza doğru kaydır.','Luna yumağa pati atacak. Düğmeye','isabet ettir, sonra mamaya git.','Nişan'],
 ['Çıngırak','Yere basılı tutarak sessiz yürü.','Çıngırakların yanında koşarsan','köpeğin uyanabilir.','Sessizlik'],
 ['Ay Mürekkebi','Luna’dan mamaya bir yol çiz.','İki mürekkep şişesine de uğra.','Eşyaların etrafından dolaş.','Çizim'],
 ['Karton Kale','Işık geçerken kutuya saklan.','Kutuya dokunarak içine gir ve çık.','Saklanırken yürüyemezsin.','Saklanma'],
 ['Kıpırdama!','Köpek gözlerini açınca dur.','Luna’ya dokunup onu durdur.','Köpek uyuduğunda yola devam et.','Refleks'],
 ['Ateşböcekleri','Üç ateşböceğini yakala.','Luna’yı uçacakları yere götür.','Yaklaşınca onları kendi yakalar.','Av'],
 ['Ay Uykusu','Yatağa dokunup uykuya dal.','Üç ayı topla ve yatağa dön.','Kâbusa yakalanırsan 3 saniye gider.','Rüya'],
 ['Ay Aynaları','Aynalara dokunup ışığı çevir.','Işığı ay düğmesine ulaştır.','Sonra Luna’yı mamaya götür.','Bulmaca'],
 ['Gölge İkizi','Önce yıldızın üzerinde dur.','Gölgen aynı yolu tekrar ederken','ay düğmesine bas ve orada kal.','İş birliği']
]
let level=0,view='menu',page=0,hold=false,drawing=false,trailLength,ink,stroke,blocked,reason,shot,launching,charged,aim,hide,flies,collected,dream,spirit,dest,ghostImage,mirrors,record,echo,replay,padTime,stageTime,flash,menuCache
const sun=[259,474],moon=[199,245],bottles=[[260,475],[217,269]],bells=[[191,500],[271,364],[252,222]]
const getList=key=>{try{return new Set(JSON.parse(localStorage.getItem('luna.salon.'+key)||'[]'))}catch{return new Set()}}
const fav=getList('fav'),won=getList('won')
function remember(k,set){try{localStorage.setItem('luna.salon.'+k,JSON.stringify([...set]))}catch{}menuCache=null}
function favorite(n){if(fav.has(n))fav.delete(n);else fav.add(n);remember('fav',fav);fx('tap')}
function food(){return ![7,8,10].includes(level)}
function pause(){paused=!paused;hold=drawing=false;keys={};stop()}
function stop(){points=[];goal=null;speed=0;keys={}}
function menu(){view='menu';menuCache=null;paused=false;hold=drawing=false;keys={}}
function detail(n){level=n;view='card';paused=false;hold=drawing=false;menuCache=null}
function launch(n){
 level=n;view='game';remaining=timeLimit;started=alarm=barked=false;canNap=true
 clearPet(); x=77;y=535;fast=0;dir=-1.19;step=0;speed=0;t=0;phase=0;lamp=0;angle=0;mode='play';points=[];goal=null;tapTime=-3;tapPoint=null;hint=3.5;wake=0;last=0;foot=0;trail=[];best=0;notice='';noticeAt=-8;paused=false;done=0;walkBlend=0;keys={};fadeOut=0
 stageTime=flash=trailLength=0;reason='';hold=drawing=hide=dream=charged=launching=blocked=false;aim=shot=echo=ghostImage=null
 ink=[false,false];stroke=[];collected=new Set();flies=[];mirrors=[1,3,1];record=[];padTime=0;replay=0
 if(level!==2){ball[0]=-500;ball[1]=-500}
 if(level===2){ball[0]=161;ball[1]=539}
 if(level===8){spirit=[68,428];dest=spirit.slice()}
}
launch(0);menu()
if(initial>=1&&initial<=10)detail(initial)
function fx(id){if(!mute)sfx(id,t,(x-225)/225)}
function message(s){notice=s;noticeAt=t}
function seg(p,a,b){let dx=b[0]-a[0],dy=b[1]-a[1],v=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy));return hypot(p[0]-a[0]-dx*v,p[1]-a[1]-dy*v)}
function near(p,path){let r=999;for(let i=1;i<path.length;i++)r=min(r,seg(p,path[i-1],path[i]));return r}
function safe(p){
 if(level===1)return dist(p,nodes[1])<51||dist(p,nodes[2])<51||dist(p,bed)<55||(angle<.52?min(near(p,A),near(p,C))<47:near(p,B)<45)
 return min(near(p,A),near(p,B),near(p,C),dist(p,bed))<48
}
const clockX=345,clockY=460
const clockFoot=[clockX,clockY+27,42,39]
const clockHit=([X,Y])=>hypot(X-clockX,(Y-clockY)/1.06)<37||(abs(X-clockX)<36&&abs(Y-clockY-48)<13)
const pauseHit=([X,Y])=>hypot(X-31,Y-31)<=25
function allowed([X,Y]){return dishDistance([X,Y])>1&&bedDist([X,Y])>1&&X>=33&&X<=412&&Y>=115&&Y<=567&&((X-clockFoot[0])/clockFoot[2])**2+((Y-clockFoot[1])/clockFoot[3])**2>1&&((X-192)/70)**2+((Y-372)/75)**2>1&&((X-96)/74)**2+((Y-224)/83)**2>1&&((X-405)/105)**2+((Y-369)/117)**2>1&&((X-254)/73)**2+((Y-613)/74)**2>1}
function reachable(a,b,shade=false){
 for(let [cx,cy,w,h] of [dishBarrier,clockFoot,[68,428,66,54],[192,372,70,75],[96,224,74,83],[405,369,105,117],[254,613,73,74]]){
 let p=[(a[0]-cx)/w,(a[1]-cy)/h],q=[(b[0]-cx)/w,(b[1]-cy)/h]
 if(dist(p,q)>.01&&seg([0,0],p,q)<1.00005)return false
 }
 let n=Math.ceil(dist(a,b)/5);for(let j=1;j<=n;j++){let p=[mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)];if(!allowed(p)||shade&&!safe(p))return false}return true}
const pins=[gate,[130,461],[140,431],[136,414],[116,474],[112,486],[160,453],[47,347],[126,452],[89,412],[149,321],[176,295],[195,278],[267,296],[278,363],[278,420],[305,466],[324,491],[235,463],[294,234],[147,119],[237,536],[72,456],...A,...B,...C,...nodes].filter(allowed)
function route(to){
 let p=[x,y];if(reachable(p,to,true))return [to]
 let q=[p,...pins,to],cost=q.map(()=>1e6),via=[],used=new Set();cost[0]=0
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
function say(m){notice=m;noticeAt=t}
function press(X,Y,drag=false){
 const p=[X,Y]
 if(view!=='game'||mode!=='play'||paused){if(!drag)panelPress(X,Y);return}
 if(!drag){
  if(pauseHit(p)){pause();return}
  if(dist(p,[31,765])<31||dist(p,[417,32])<27){menu();return}
  if(dist(p,[411,764])<30){favorite(level);return}
  if(level===5&&dist(p,[358,643])<54){hide=!hide;if(hide)speed=0;fx('tap');started=true;return}
  if(level===6&&dist([x,y-19],p)<45){stop();fx('tap');return}
 }
 if(level===8&&dream){
  if(Y<90||Y>600)return
  dest=[clamp(X,35,413),clamp(Y,120,560)]
  return
 }
 if(level===8){
  if(inside()||drag)return
  if(!bedTapAt(p)){say('Önce yatağa dokun');return}
  started=true;aimPet='bed';goal=gate;points=route(gate);return
 }
 if(level===2&&!charged){
  if(launching||Y>600)return
  if(!drag&&dist(p,[ball[0],ball[1]-12])<48){aim=p;drawing=true;started=true}
  if(drawing)aim=p
  return
 }
 if(level===4){
  if(launching)return
  if(!drag){
   if(dist(p,[x,y-16])>50){say('Luna’dan başlayarak çiz');return}
   drawing=started=true;stroke=[[x,y]];ink=[false,false];trailLength=0;blocked=false
   return
  }
  if(!drawing||blocked)return
  const a=stroke.at(-1),b=dishDistance(p)<1.07?feedingSpot:p
  if(dist(a,b)<3)return
  if(!reachable(a,b)||trailLength+dist(a,b)>805){if(dist(a,b)<11)return;blocked=true;say('Yol kapalı, tekrar çiz');return}
  bottles.forEach((v,i)=>{if(!ink[i]&&seg(v,a,b)<32){ink[i]=true;fx('safe')}})
  trailLength+=dist(a,b);stroke.push(b)
  return
 }
 if(level===9&&!charged){
  if(drag)return
  const i=glass.findIndex(v=>dist(p,[v[0],v[1]-12])<40)
  if(i!==-1){started=true;mirrors[i]=(mirrors[i]+1)%4;fx('turn');if(ray().lit){charged=true;fx('safe');flash=.8}}
  return
 }
 if(level===5&&hide)return
 if(Y>588||Y<96||clockHit(p))return
 if(!drag){hold=true;fx('tap')}
 if(level===6&&drag)return
 let q=p
 if(dishDistance(q)<1.11&&food())q=feedingSpot
 else {
  q=[clamp(X,34,410),clamp(Y,116,566)]
  if(level===10&&dist(p,sun)<33)q=sun
  if(level===10&&dist(p,moon)<33)q=moon
  if(!allowed(q)){
   const choices=pins.filter(v=>dist(v,p)<72).sort((a,b)=>dist(a,p)-dist(b,p))
   if(!choices.length)return
   q=choices[0]
  }
 }
 if(drag&&goal&&dist(q,goal)<8)return
 let path=route(q)
 if(!path.length)return
 if(q===feedingSpot&&x<approach[0]-5){const pre=route(approach);if(pre.length)path=[...pre,feedingSpot]}
 started=true;points=path;goal=q;last=t
}
function bedTapAt(p){return bedDist([p[0],p[1]+9])<1.3}
function release(cancel=false){
 hold=false
 if(!drawing)return
 drawing=false
 if(cancel){aim=null;stroke=[];return}
 if(level===2&&aim){
  let v=[aim[0]-ball[0],aim[1]-ball[1]+12],d=hypot(...v)
  aim=null
  if(d<22){say('Yumaktan yıldıza kaydır');return}
  shot=v.map(k=>k/d*278);launching=true;pet='';hit=false;aimPet='yarn';playSpot=[120,539];points=route(playSpot);goal=playSpot
 }
 if(level===4){
  if(blocked||stroke.length<2||!ink.every(Boolean)||dist(stroke.at(-1),feedingSpot)>8){
   if(!blocked)say(!ink.every(Boolean)?'İki şişeye de uğra':'Çizgiyi mamaya uzat')
   return
  }
  launching=true;points=stroke.slice(1);goal=feedingSpot
  if(dist(points.at(-1),feedingSpot)>.1)points.push(feedingSpot)
 }
}
function key(k,down){
 k=k.toLowerCase();if(!down){keys[k]=false;return}
 if(k==='escape'||k==='p'){if(view==='game'&&mode==='play')pause();else menu();return}
 if(k==='r'&&view==='game'){launch(level);return}
 if(k===' '&&level===5){hide=!hide;return}
 if(view==='game'&&!paused&&mode==='play'&&![2,4,8,9].includes(level))keys[k]=true
}
function tick(dt,elapsed=dt){
 if(view!=='game'||paused)return
 t+=dt
 if(mode==='play')pre(dt)
 if(mode==='fail'&&!barked&&t-done>=.31){fx('bark');barked=true}
 if(mode==='play'&&started){
   const prev=Math.ceil(remaining)
   remaining=max(0,remaining-elapsed)
   if(remaining<1e-7){
    remaining=0;alarm=true;mode='fail';done=t;keys={};points=[];goal=null;fx('alarm');return
   }
   if(Math.ceil(remaining)<prev&&remaining<=5)fx('tick')
 }
 if(mode==='win'&&food()){
  const u=ease((t-done)/.19)
  x=mix(x,feedingSpot[0],u);y=mix(y,feedingSpot[1],u)
  petTick(dt,false);dir+=clamp(diff(t-done>2.9?-1.41:.015,dir),-dt*6.7,dt*6.7)
 }if(mode!=='play'){walkBlend=max(0,walkBlend-dt*5);speed=0;return}
 let dx=+!!(keys.arrowright||keys.d)-!!(keys.arrowleft||keys.a),dy=+!!(keys.arrowdown||keys.s)-!!(keys.arrowup||keys.w),manual=dx||dy
 if(level===2)rollYarn(dt)
 if(manual){started=true;aimPet='';goal=null;points=[];last=t}
 while(points.length&&dist(points[0],[x,y])<(points.length>1?.02:2.2))points.shift()
 if(level===8&&bedMotion(dt,manual))return
 let aim=manual?[x+dx*100,y+dy*100]:points[0]
 let len=aim?dist(aim,[x,y]):0
 if(aim){let a=atan2((y-aim[1])/.62,aim[0]-x);dir+=clamp(diff(a,dir),-6.7*dt,6.7*dt)}
 let vmax=(level===3&&hold?49:level===5&&hide?0:96)*(.82+y*.00037),move=aim?min(vmax,points.length<=1?len*6.5:vmax):0
 speed+=clamp(move-speed,-dt*630,dt*465)
 let D=0
 if(aim&&len>.005){let s=min(len,speed*dt*clamp(1.18-abs(diff(atan2((y-aim[1])/.62,aim[0]-x),dir))*.72,0,1)),X=mix(x,aim[0],s/len),Y=mix(y,aim[1],s/len)
 if(level===8&&manual&&canNap&&bedDist([X,Y])<=1.28){keys={};points=route(gate);aimPet="bed"}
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
 post(dt,D)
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
 let frame=level===6&&mode==="play"&&peek()?24:clamp(floor(age*24),0,24)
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
 }else if(level===6&&peek()){text("!",348,218,28,"#ffdf88")}else if(wake<=.05){
  for(let i=0;i<3;i++){let v=(i/3+t*.36)%1;fade(sin(v*P)*.84,()=>at(352-16*sin(P*v),Y-48-v*52,()=>text('z',0,0,14+7*v,snow),.25*sin(t+i)))}
 }else{
  box(321,252,95,23,12,'#301735d9','#ffd9a5a0',1.1)
  box(328,260,81*clamp(wake),7,3,wake<.6?'#ffcf60':'#ff6659')
 }
}
function cat(){
 const sz=scale(),a=dir,k=sz*4.35
 at(x,y+3-(inside()?10*clamp(lift/10):0),()=>radial(0,0,1,'#130a1b',.82-.63*apex),atan2(-sin(a)*.62,cos(a)),sz*1.27,sz*.54)
 const pose=sheets(a,step,walkBlend,t,mode==="win"&&!food()?"play":mode,safe([x,y]),fast,expression(),mode==="win"?t-done:-1)
 if(!inside())for(let [xx,zz,height] of pose.feet){
  at(x+xx*sz,y+zz*.62*sz,()=>radial(0,0,1,'#100820',clamp(.9-4*(height-.109))),0,sz*.27,sz*.16)
 }
 if(level===8&&dream)ghostImage=pose.img
 let jump=lift
 c.drawImage(pose.img,x-k/2,y-.75*sz-k/2-jump,k,k)
}
const glass=[[132,504],[278,504],[278,333]],source=[132,622],receiver=[197,242]
function rayAngle(i){
 const a=glass[i],b=glass[i+1]||receiver
 return atan2(b[1]-a[1],b[0]-a[0])+(mirrors[i]-[3,2,3][i])*P/2
}
function ray(){
 const path=[source,glass[0]]
 for(let i=0;i<3;i++){
  let a=glass[i],b=glass[i+1]||receiver,rot=(mirrors[i]-[3,2,3][i])*P/2
  const d=rayAngle(i)
  if(rot){path.push([a[0]+89*cos(d),a[1]+89*sin(d)]);return {path,lit:false}}
  path.push(b)
 }
 return {path,lit:true}
}
function peek(){return started&&stageTime%4.2>2.92}
function band(){return 334+212*sin(stageTime*1.28-.65)}
function win(){
 if(mode!=='play')return
 mode='win';done=t;stop();fx('win');won.add(level);remember('won',won)
}
function lose(m){reason=m;mode='fail';done=t;stop()}
function rollYarn(dt){
 if(!hit||!launching)return
 const prev=ball.slice()
 const k=exp(-1.4*dt)
 ball[0]+=vx*(1-k)/1.4;ball[1]+=vy*(1-k)/1.4;vx*=k;vy*=k
 roll+=dist(prev,ball)/17
 if(seg(sun,prev,ball)<28){
  charged=true;launching=false;flash=1;fx('safe');ball.splice(0,2,...sun);vx=vy=0;return
 }
 if(ball[0]<96||ball[0]>299||ball[1]<443||ball[1]>572||t-contact>1.25){
  launching=hit=false;pet='';ballAt=-10;aimPet='';ball.splice(0,2,161,539);say('Bir pati daha!');vx=vy=0
 }
}
function pre(dt){
 if(started)stageTime+=dt
 flash=max(0,flash-dt)
 const u=stageTime
 if(level===1){
  const a=u%9
  angle=ease((a-3.6)/.82)*ease((8.65-a)/.84)
 }else if([2,9].includes(level)){
  angle+=clamp((charged&&y>277?1:0)-angle,-dt*2,dt*2)
 }else if(level===7){
  flies=[[277+40*sin(1.57*u),498+22*cos(1.7*u)],[77+28*cos(u*1.7),342+23*sin(u*1.93)],[239+53*cos(1.31*u),167+37*sin(u*1.53)]]
 }else if(level===8){
  flies=[[70+13*sin(t),165],[367,222+15*cos(2*t)],[282+15*sin(t),503]]
  if(!dream&&sleep>.75){dream=true;fx('safe');flash=1}
  if(dream&&mode==='play'){
   const d=dist(spirit,dest)
   if(d>0)spirit=spirit.map((v,i)=>mix(v,dest[i],min(1,dt*146/d)))
   collect(spirit)
   if(dist(spirit,[218+98*sin(t*1.07),342+90*cos(t*1.31)])<38&&flash<.01){
    remaining=max(0,remaining-3);flash=1.4;say('Kâbus  −3 sn');fx('tick')
   }
   if(collected.size===3&&dist(spirit,bed)<33)win()
  }
 }else if(level===10&&echo){
  replay+=dt
  while(echo.index+1<record.length&&record[echo.index+1][0]<=replay)echo.index++
  echo.pos=record[echo.index].slice(1)
  if(replay>record.at(-1)[0]+5.2&&padTime<.85)lose('Gölgenin süresi doldu.')
 }
}
function collect(p){
 flies.forEach((v,i)=>{if(!collected.has(i)&&dist(v,p)<(level===8?36:34)){
  collected.add(i);fx('safe');flash=.45
 }})
}
function post(dt,D){
 const p=[x,y]
 if(!started)return
 let danger=false,warning='',rate=1.2
 switch(level){
  case 1: danger=!safe(p);warning='Gölgenin dışında kaldın.';rate=1.03;break
  case 2: if(!charged)return;break
  case 3:{
   const byBell=bells.some(b=>dist(p,b)<66)
   danger=!hold&&D/dt>49&&byBell
   if(danger&&wake===0)fx('tick')
   rate=1.56;}warning='Çıngırak sesi köpeği uyandırdı.';break
  case 4: if(!launching)return;break
  case 5: danger=!hide&&abs(y-band())<11+x*.119;rate=5.4;warning='Işık Luna’yı yakaladı.';break
  case 6: danger=peek()&&D/dt>8;rate=3.1;warning='Köpek hareketi fark etti.';break
  case 7: collect(p);if(collected.size===3)win();return
  case 8: return
  case 9: if(!charged)return;break
  case 10:{
   if(!echo){
    record.push([stageTime,x,y,dir,step])
    if(dist(p,sun)<18){
     echo={pos:record[0].slice(1),index:0};replay=0;fx('safe');flash=.75
     x=77;y=535;dir=-1.19;stop();walkBlend=0
    }
   }else{
    padTime=dist(p,moon)<25&&dist(echo.pos,sun)<22?padTime+dt:0
    if(padTime>=.85)win()
   }
   return
  }
 }
 wake=clamp(wake+dt*(danger?rate:-1.12))
 if(wake>=1){lose(warning);return}
 if(dist(p,feedingSpot)<2.3)win()
}
function art(i,X,Y,w,h=w,rot=0){
 const sheet=decor[5],k=sheet.width/4,off=i>=8?-4:0
 at(X,Y,()=>c.drawImage(sheet,i%4*k+1,floor(i/4)*k+off+1,k-2,k-3,-w/2,-h/2,w,h),rot)
}
function glowPath(path,col,weight){
 if(path.length<2)return
 c.save();c.shadowColor=col;c.shadowBlur=11
 line(path,col,weight);c.restore()
}
function mood(){
 shade()
 if(level===1){
  const v=sin(t*2.4)*3+angle*23
  c.save();c.beginPath();c.moveTo(108,0)
  c.bezierCurveTo(109,43,99+v,78,102+v,102)
  c.bezierCurveTo(121+v,126,140+v,97,142+v,95)
  c.quadraticCurveTo(129+v,61,143,0);c.closePath()
  const g=c.createLinearGradient(104+v,0,145+v,0)
  ;['#441734','#973553','#bd5165','#8c304c','#4e1838'].forEach((col,i)=>g.addColorStop(i*.25,col))
  c.fillStyle=g;c.fill();c.restore()
  for(let i=0;i<4;i++){const z=(t*.41+i*.25)%1;fade(.65*sin(z*P),()=>art(0,75+200*z,114+155*z+28*sin(i+z*5),20+i*3,24,z*3.7))}
 }
 if(level===2){
  radial(...sun,42,charged?'#84ffe9':'#ffbe56',.55);art(10,259,468,56,50)
  if(aim){
   let a=[ball[0],ball[1]-12];glowPath([a,aim],'#ffca86',2.3);dot(...aim,5,snow)
  }
 }
 if(level===3){
  for(let [X,Y] of bells){
   const loud=!hold&&dist([x,y],[X,Y])<66&&speed>48
   if(loud)dot(X,Y,14+t*33%28,null,'#ffc464',1.4)
   ground(X,Y,20,8);art(2,X,Y-11,35,35,loud?.46*sin(t*34):.1)
  }
 }
 if(level===4){
  if(stroke.length>1){line(stroke,'#260e3b9e',32);glowPath(stroke,blocked?'#ff786a':'#be98f7',3.2)}
  bottles.forEach(([X,Y],i)=>{if(!ink[i]){radial(X,Y,34,'#b779ff',.7);art(3,X,Y-10,45)}else star(X,Y,8)})
 }
 if(level===5){
  const Y=band()
  c.save();c.beginPath();c.moveTo(0,Y-11);c.lineTo(450,Y-67);c.lineTo(450,Y+67);c.lineTo(0,Y+11);c.closePath()
  const beam=c.createLinearGradient(0,Y-65,0,Y+65)
  ;['#ff9f4400','#ffcf4388','#fff8adce','#ffb83a99','#ffac3200'].forEach((col,i)=>beam.addColorStop(i/4,col))
  c.fillStyle=beam;c.fill();c.restore()
  radial(10,Y,44,'#fff3b8',.86)
 }
 if(level===7||level===8&&dream){
  fade(level===8?.47:.2,()=>box(0,73,450,727,0,gradient(73,727,'#17104a00','#151244')))
  for(let i=0;i<23;i++){const u=(i*.732+t*.09)%1;fade(.5*sin(P*u),()=>star(29+i*119%400,584-u*463,2+i%3))}
 }
 if(level===9){
  const {path,lit}=ray()
  c.save();c.beginPath();c.rect(0,83,450,565);c.clip()
  glowPath(path,lit?'#7cfff2':'#ffc95b',6);line(path,snow,1.6)
  c.restore()
  art(11,...receiver,55);if(lit)radial(...receiver,50,aqua,.9)
  radial(...source,35,'#ffde75');star(...source,15)
  glass.forEach(([X,Y],i)=>{
   ground(X,Y+10,30,10);art(8,X,Y-13,63,66,(mirrors[i]-1.5)*.24)
   const theta=rayAngle(i)
   at(X,Y-14,()=>{line([[-6,0],[7,0]],'#3a3556',2.8);line([[3,-4],[8,0],[3,4]],'#3a3556',2.8)},theta)
  })
 }
 if(level===10){
  for(let [i,p] of [sun,moon].entries()){
   const on=i?dist([x,y],moon)<25:echo&&dist(echo.pos,sun)<22
   if(on)radial(...p,53,aqua,.9)
   ground(p[0],p[1]+6,31,11);art(10+i,...p,62,on?42:53)
  }
 }
}
function ground(X,Y,w,h){at(X,Y,()=>radial(0,0,1,'#170a21',.9),0,w,h)}
function ghost(X,Y,yaw,walk,b){
 const k=(32.3+.019*Y)*4.35
 const pose=sheets(yaw,walk,b,t,'play',true,0,{hop:-1,curl:0,blink:2,play:-1,lick:2},-1)
 radial(X,Y-14,53,'#60edff',.68)
 c.save();c.globalAlpha=.78;c.shadowColor='#7ceaff';c.shadowBlur=16;c.drawImage(pose.img,X-k/2,Y-.69*k,k,k);c.restore()
}
function render(){
 if(view!=='game'){selection();return}
 c.save();c.scale(screen.width/W,screen.height/H);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.lineJoin=c.lineCap='round'
 mood();dog();clock()
 const behind=!inside()&&y<bed[1]-18&&x<139
 if(!behind)paintBed(false)
 if(level===2&&y>=ball[1])paintBall()
 if(level===5&&hide){
  ground(x,y+3,52,17);art(4,x,y-20,91,91,.03*sin(t*3))
 }else cat()
 if(behind)paintBed(false)
 paintBed(true)
 if(level===2&&y<ball[1])paintBall()
 if(level===7||level===8&&dream){
  flies.forEach(([X,Y],i)=>{
   if(collected.has(i))return
   radial(X,Y,38+sin(t*5+i)*7,'#ffda54',.86);art(level===7?6:7,X,Y+3*sin(t*5+i),level===7?39:48,42,.17*sin(t*5))
  })
  if(dream)at(218+98*sin(t*1.07),342+90*cos(t*1.31),()=>{
   radial(0,0,52,'#fa3456',.8)
   for(let j=0;j<7;j++)dot(14*cos(t*1.6+j*T/7),11*sin(t*1.6+j*T/7),12+2*sin(j+t),'#371835')
   oval(0,0,19,14,'#351230');for(let i of [-1,1])at(i*7,-2,()=>oval(0,0,4,2.1,'#ff8969'),-.5*i)
  })
  if(dream)ghost(spirit[0],spirit[1],atan2(spirit[1]-dest[1],dest[0]-spirit[0]),t*1.8,dist(spirit,dest)>2?1:0)
 }
 if(echo){const [X,Y,r,u]=echo.pos;ghost(X,Y,r,u,echo.index+1<record.length?1:0)}
 if(flash>0)fade(flash,()=>radial(x,y-24,72,'#a1f9fc',.5))
 if(mode==='win'){
  for(let i=0;i<15;i++){
   const v=(t-done-i*.039)/1.4
   if(v>0&&v<1)star(x+cos(i*2.4)*(24+64*v),y-20+sin(i*2.4)*55*v-v*46,(5+i%6)*sin(P*v),i%2?glint:snow)
  }
 }
 hud()
 c.restore()
}
function heart(X,Y,on,r=1){
 at(X,Y,()=>{
  c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-22,-4,-7,-16,0,-7);c.bezierCurveTo(7,-16,22,-4,0,9);c.closePath()
  draw(on?'#ff8085':'#36243b',on?'#ffb58a':'#f3ceb0',1.7)
 },0,r)
}
function gradient(y,h,a,b){
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g
}
function button(X,Y,w,label,hot=false){
 box(X-w/2,Y-22,w,49,23,'#1b10258f')
 box(X-w/2,Y-23,w,46,23,hot?gradient(Y-23,46,'#ffe9a7','#ffbc64'):'#4b3655',hot?'#fff0c5':'#885c74',1)
 text(label,X,Y,17,hot?'#48293a':snow)
}
function heading(str,Y,size){
 c.font='bold '+size+'px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=snow;c.fillText(str,225,Y)
}
function selection(){
 const tag=[view,level,page].join('/')
 if(menuCache===tag)return
 menuCache=tag;c.save();c.scale(screen.width/W,screen.height/H)
 c.drawImage(room,-55,-85,560,996)
 box(0,0,W,H,0,gradient(0,800,'#190f25e8','#2c1829ec'))
 for(let i=0;i<42;i++)star(i*97%433+8,i*183%780+9,1.5+i%4,'#f0ad7455')
 if(view==='menu'){
  text('L U N A ’ N I N   G Ö L G E S İ',225,28,12,'#f9c48a',800)
  heading('Salon',64,39)
  star(153,64,6,glint);star(297,64,6,glint)
  box(52,99,346,40,20,'#201326','#78516b')
  box(page?225:55,102,170,34,17,'#67425e')
  text('Tümü  ·  10',138,119,15,page?'#cbaec1':snow)
  text('Favoriler  ·  '+fav.size,310,119,15,page?snow:'#cbaec1')
  const list=trials.map((_,i)=>i+1).filter(n=>!page||fav.has(n))
  if(!list.length){heart(225,342,true,2);heading('Henüz favorin yok',398,24);text('Sevdiğin bölümlerde kalbe dokun.',225,437,16,'#e8ced4',500)}
  list.forEach((n,i)=>{
   const X=i%2?231:15,Y=155+floor(i/2)*118
   const cols=['#39526d','#693448','#5c4252','#473e75','#754738','#573b63','#345764','#434478','#355065','#573963']
   box(X,Y+4,204,108,19,'#170d1ca6')
   box(X,Y,204,108,19,gradient(Y,112,cols[n-1],'#301e36'),'#c992757d',1.3)
   text(String(n).padStart(2,'0'),X+23,Y+20,12,'#f5c49e')
   if(won.has(n)){dot(X+20,Y+47,9,'#82d4bc');line([[X+16,Y+47],[X+19,Y+50],[X+25,Y+44]],'#274242',2)}
   heart(X+181,Y+22,fav.has(n),.97)
   radial(X+102,Y+43,51,'#f7b65e',.25)
   art(n-1,X+102,Y+39,77)
   text(trials[n-1][0],X+102,Y+87,16.6,snow,700)
  })
  text(won.size+' / 10 tamamlandı',225,770,14,'#e7bea2',600)
 }else{
  box(31,115,388,574,35,gradient(115,574,'#573858','#27192f'),'#dfaa78',1.5)
  const row=trials[level-1]
  text('SALON   /   '+String(level).padStart(2,'0'),225,155,13,glint)
  heart(378,154,fav.has(level),1.2)
  radial(225,263,128,'#ffb95e',.27);art(level-1,225,261,169)
  heading(row[0],373,29)
  text(row[4]+'   ·   30 sn',225,410,15,glint)
  row.slice(1,4).forEach((s,i)=>text(s,225,459+25*i,16,snow,500))
  button(225,576,275,'Oyna',true);button(225,634,275,'Bölümlere dön')
 }
 c.restore()
}
function statusText(){
 if(t-noticeAt<1.65)return notice
 switch(level){
  case 1:return angle>.52?'Perde açıldı':'Rüzgâr esiyor'
  case 2:return charged?'Düğme basılı':aim?'Bırak ve vur':'Yumağı fırlat'
  case 3:return hold?'Sessiz adımlar':wake>.1?'Çıngırak çalıyor':'Basılı tut'
  case 4:return launching?'Mürekkep yolu':ink.filter(Boolean).length+' / 2 şişe'
  case 5:return hide?'Saklandın':'Işığa dikkat'
  case 6:return peek()?'Kıpırdama!':stageTime%4.2>2.15?'Uyanıyor…':'Derin uykuda'
  case 7:return collected.size+' / 3 ateşböceği'
  case 8:return dream?collected.size===3?'Yatağa dön':collected.size+' / 3 ay':'Uyku vakti'
  case 9:return charged?'Ay parlıyor':'Aynaları çevir'
  case 10:return echo?'Ayda bekle  ·  '+Math.ceil(max(0,record.at(-1)[0]+5.2-replay)):'Yıldıza ulaş'
 }
}
function ready(){return mode==='win'?(food()?3.75:1.12):1.31}
function hud(){
 const title=trials[level-1][0]
 if(!food()){
  box(145,8,160,52,25,'#2c1d38','#edc18a',1.7)
  art(level-1,178,34,43)
  text(level===10?(echo?'1 / 2':'0 / 2'):collected.size+' / 3',243,34,19)
 }
 dot(417,32,21,'#35243c','#b58672',1.3)
 for(let a of [-1,1])for(let b of [-1,1])box(417+5*a-3.5,32+5*b-3.5,7,7,2,snow)
 dot(411,764,24,'#32203a','#b18b84',1.4);heart(411,764,fav.has(level),1.1)
 if(mode==='play'){
  box(14,609,189,67,22,'#27172fef','#d89f7b',1.1)
  text(title,108,629,16.5,snow)
  text(statusText(),108,653,14,glint,600)
  let amount=level===1?stageTime%4.5/4.5:level===3?wake:level===4?1-trailLength/805:level===6?stageTime%4.2/4.2:level===10?padTime/.85:0
  if(amount>0)box(38,667,140*clamp(amount),3,1.5,wake>.2?'#ff8167':'#ffdf9e')
  if(level===5){dot(358,643,43,'#30182eef',hide?aqua:'#ffc486',2);art(4,358,641,72)}
 }
 if(paused||mode!=='play'&&t-done>=ready()){
  const ok=mode==='win'
  box(0,0,450,800,0,'#160b23ab');box(46,193,358,420,28,'#2a1c35','#ffc784',1.6)
  art(level-1,225,218,92);heart(365,234,fav.has(level),1.18)
  heading(paused?title:ok?'Başardın!':alarm?'Süre doldu':'Köpek uyandı',290,27)
  text(paused?trials[level-1][1]:ok?title:alarm?'Zil çaldı.':reason,225,329,15.3,'#fce3cc',500)
  button(225,389,262,paused?'Devam et':ok&&level<10?'Sonraki bölüm':'Tekrar oyna',true)
  button(225,448,262,paused?'Yeniden başla':ok&&level<10?'Tekrar oyna':'Bölümü incele')
  button(225,507,262,'Bölümler')
  text(mute?'Sesi aç':'Sesi kapat',225,568,16,'#f5cca5')
 }
}
function panelPress(X,Y){
 if(view==='menu'){
  if(Y>=95&&Y<=146){page=X>225?1:0;menuCache=null;return}
  if(Y<155||Y>=745)return
  const i=floor((Y-155)/118)*2+(X>225?1:0),n=trials.map((_,j)=>j+1).filter(n=>!page||fav.has(n))[i]
  if(!n)return
  if(dist([X,Y],[i%2?412:196,177+floor(i/2)*118])<25)favorite(n)
  else{detail(n);fx('tap')}
  return
 }
 if(view==='card'){
  if(dist([X,Y],[378,154])<28)favorite(level)
  if(abs(X-225)<143&&abs(Y-576)<26){launch(level);fx('tap')}
  if(abs(X-225)<143&&abs(Y-634)<26)menu()
  return
 }
 if(!paused&&t-done<ready())return
 if(dist([X,Y],[365,234])<30){favorite(level);return}
 if(abs(X-225)>135)return
 const next=mode==='win'&&level<10
 if(abs(Y-389)<26){if(paused)pause();else if(next)detail(level+1);else launch(level)}
 else if(abs(Y-448)<26){if(paused||next)launch(level);else detail(level)}
 else if(abs(Y-507)<26)menu()
 else if(abs(Y-568)<24)mute=!mute
}
return {press,release,render,key,tick,launch,menu,detail,pauseHit,clockHit,clearKeys(){keys={}},status:()=>({view,level,mode,x,y,t,step,dir,started,angle,paused,remaining,goal,alarm,wake,charged,reason,ball:ball.slice(),ink,stroke,pet,stageTime,hold,hide,echo,record:record.length,mirrors,dream,collected:collected.size,spirit,fav:[...fav],won:[...won],tip:statusText()})}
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
 const num=Number(new URLSearchParams(location.search).get('dene'))
 const game=Luna(main,room,cat,make,sfx,sheets,Number.isInteger(num)?num:0)
 let pointer=null,last=null,away=document.hidden
 function pos(e){const r=main.getBoundingClientRect();return [(e.clientX-r.left)*450/r.width,(e.clientY-r.top)*800/r.height]}
 main.oncontextmenu=e=>e.preventDefault()
 main.addEventListener('pointerdown',e=>{
  if(pointer||away||e.isPrimary===false||e.button!==0)return
  e.preventDefault();sound()
  const [x,y]=pos(e),s=game.status(),walk=s.mode==='play'&&!s.paused&&s.view==='game'&&y>=90&&y<=590&&!game.clockHit([x,y])
  pointer={id:e.pointerId,x,y,walk,cancel:false}
  try{main.setPointerCapture(e.pointerId)}catch{}
  if(walk)game.press(x,y)
 })
 main.addEventListener('pointermove',e=>{
  if(!pointer||pointer.id!==e.pointerId||away)return
  const [x,y]=pos(e)
  if(pointer.walk&&y>83&&y<600&&x>0&&x<450)game.press(x,y,true)
  if(!pointer.walk&&Math.hypot(x-pointer.x,y-pointer.y)>15)pointer.cancel=true
 })
 function finish(e,cancel){
  if(!pointer||e&&pointer.id!==e.pointerId)return
  const p=pointer;pointer=null
  if(!cancel&&!p.cancel&&!p.walk&&Math.hypot(...pos(e).map((v,i)=>v-[p.x,p.y][i]))<16)game.press(p.x,p.y)
  if(!cancel&&p.walk&&[2,4].includes(game.status().level))game.press(...pos(e),true)
  game.release(cancel)
  try{if(main.hasPointerCapture(p.id))main.releasePointerCapture(p.id)}catch{}
 }
 for(let type of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(type,e=>finish(e,type!=='pointerup'))
 window.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.repeat)return;sound();game.key(e.key,true)})
 window.addEventListener('keyup',e=>game.key(e.key,false))
 function suspend(v){away=v;last=null;game.clearKeys();finish(null,true)}
 document.addEventListener('visibilitychange',()=>suspend(document.hidden))
 window.addEventListener('pagehide',()=>suspend(true));window.addEventListener('pageshow',()=>suspend(document.hidden))
 window.addEventListener('blur',()=>{game.clearKeys();finish(null,true)})
 function frame(now){
  if(!away&&!document.hidden){
   const seconds=last===null?0:(now-last)/1000
   last=now
   let delta=Math.min(.1,seconds),skip=seconds-delta
   while(delta>.00001){const d=Math.min(delta,1/90);game.tick(d,d+skip);skip=0;delta-=d}
   game.render()
  }
  requestAnimationFrame(frame)
 }
 game.render();document.querySelector('aside').hidden=true;requestAnimationFrame(frame)
}
