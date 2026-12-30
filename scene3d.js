/* ワンゲル花見騒動：夜9時の取材シーン（3D）
   Scene3D.play(opt) … 演出を再生し、選んだ結末のキー（never/sorry/excuse）を返す
   Scene3D.tick(dt)  … 毎フレーム呼ぶ
   Scene3D.tv(cv,k)  … 放送画面用に、いまの3D映像をキャンバスへ写す
   人物は2D側と同じ見た目データ（髪型・服・持ち物）から組み立てるため、誘った客がそのまま登場する */
window.Scene3D=(()=>{
let T,R,scene,cam,W=null,O,opt,chars=[],hero,rep,camn,mates=[],guests=[],active=false,tvMode=false,time=0,slow=1,world,gear,spot,lampGlow,petals,noise,slowFrames=0,frames=0,skip=false;
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=11;const sr=()=>(sd=(sd*16807)%2147483647)/2147483647;

/* ---------- 形状の部品 ---------- */
const col=h=>new T.Color(h);
function part(g,color,p=[0,0,0],r=[0,0,0],s=[1,1,1]){
 g=g.index?g.toNonIndexed():g;const m=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s));g.applyMatrix4(m);
 const c=col(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function merge(l){const o=new T.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['color',3]]){const n=l.reduce((a,g)=>a+g.attributes[k].array.length,0),a=new Float32Array(n);let i=0;for(const g of l){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new T.BufferAttribute(a,s))}return o}
const ball=(r,w=22,h=16)=>new T.SphereGeometry(r,w,h),box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=18)=>new T.CylinderGeometry(a,b,h,n),cap=(r,l)=>new T.CapsuleGeometry(r,l,6,14);
let toon,line,grad,kt;
function mats(){
 grad=new T.DataTexture(new Uint8Array([90,150,215,255]),4,1,T.RedFormat);grad.minFilter=grad.magFilter=T.NearestFilter;grad.needsUpdate=true;
 toon=new T.MeshToonMaterial({vertexColors:true,gradientMap:grad});
 line=new T.MeshBasicMaterial({color:'#24121f',side:T.BackSide});line.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*0.0085;')}}
function solid(g,o={}){const m=new T.Mesh(g,o.mat||toon);m.castShadow=!o.ns;m.receiveShadow=true;if(!o.nl)m.add(new T.Mesh(g,line));return m}
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const dk=(h,t=.3)=>'#'+col(h).lerp(col('#20102c'),t).getHexString();

/* ---------- 表情（テクスチャ） ---------- */
const faceCache={};
function faceTex(ex,open,blink,hair,shade,glass,lash){
 const k=[ex,open,blink,hair,shade,glass,lash].join();return faceCache[k]||(faceCache[k]=tex(512,512,c=>{
  c.scale(2,2);c.lineCap='round';c.lineJoin='round';const I='#2b1520',L=128-44,Rr=128+44,y=134;
  const st=(w,s=I)=>{c.lineWidth=w;c.strokeStyle=s},curve=(x0,y0,cx,cy,x1,y1)=>{c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(cx,cy,x1,y1);c.stroke()},el=(x,y,a,b,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fill()};
  const blush=ex==='laugh'||ex==='smile'||ex==='strain'?.6:.32;el(L-14,y+30,17,9,`rgba(238,110,105,${blush})`);el(Rr+14,y+30,17,9,`rgba(238,110,105,${blush})`);
  // 眉
  st(7,hair==='#fff'?'#999':hair);const B={normal:[0,0],smile:[-4,0],serious:[7,7],strain:[-5,-12],laugh:[-9,-3],shock:[-14,-2],sorry:[0,-13],wry:[-2,-9],stern:[7,10]}[ex]||[0,0];
  for(const s of[-1,1]){const x=s<0?L:Rr;curve(x-s*13,y-32+B[0]+B[1],x,y-38+B[0]+B[1]*.2,x+s*15,y-32+B[0]-B[1]*.5)}
  // 目
  for(const s of[-1,1]){const x=s<0?L:Rr;
   if(shade)continue;
   if(ex==='laugh'||ex==='strain'){st(6);if(ex==='laugh')curve(x-14,y+4,x,y-14,x+14,y+4);else{c.beginPath();c.moveTo(x-s*13,y);c.lineTo(x+s*6,y-8);c.moveTo(x-s*13,y);c.lineTo(x+s*6,y+8);c.stroke()}}
   else if(blink||ex==='sorry'){st(5.5);curve(x-14,y,x,y+(ex==='sorry'?8:5),x+14,y)}
   else{const big=ex==='shock'?1.25:1,h=ex==='serious'||ex==='stern'?.86:1,px=ex==='wry'?8:0;
    el(x,y,17*big,20*big,'#fffaf6');el(x+px,y+1,(ex==='shock'?7:12.5),(ex==='shock'?8:16)*h,'#4a2a2c');el(x+px,y+3,(ex==='shock'?4:7.5),(ex==='shock'?5:10)*h,'#1b0e16');el(x+px-4,y-6*h,4.2,5,'#fff');el(x+px+4,y+7*h,2.2,2.6,'#ffffffcc');
    st(lash?6.5:5.5);const d=ex==='serious'||ex==='stern'?-13:-20*big;curve(x-17*big,y+d+7,x,y+d-5,x+17*big,y+d+7);if(lash){curve(x+s*16,y+d+6,x+s*21,y+d+3,x+s*24,y+d-3)}}}
  if(shade){c.fillStyle='#1d1420';c.beginPath();c.roundRect(L-26,y-16,48,31,12);c.roundRect(Rr-22,y-16,48,31,12);c.fill();c.fillRect(L,y-12,88,6);el(L-10,y-7,8,3,'#ffffff55');el(Rr-6,y-7,8,3,'#ffffff55')}
  if(glass){st(4,'#4b4250');for(const x of[L,Rr]){c.beginPath();c.arc(x,y,26,0,7);c.stroke()}curve(L+26,y-3,128,y-9,Rr-26,y-3)}
  // 鼻と口
  st(3.5,'#d08a72');curve(125,y+24,129,y+28,133,y+24);const m=y+48;
  if(open||ex==='laugh'||ex==='shock'){const a=ex==='laugh'?25:ex==='shock'?10:13,b=ex==='laugh'?19:ex==='shock'?14:9;c.save();c.beginPath();if(ex==='laugh'){c.moveTo(128-a,m-8);c.quadraticCurveTo(128,m-3,128+a,m-8);c.quadraticCurveTo(128+a-4,m+b,128,m+b);c.quadraticCurveTo(128-a+4,m+b,128-a,m-8)}else c.ellipse(128,m,a,b,0,0,7);c.fillStyle='#7c2230';c.fill();c.clip();el(128,m+b,a*.7,b*.7,'#e8707a');if(ex!=='shock'){c.fillStyle='#fff';c.fillRect(100,m-b-6,56,ex==='laugh'?13:7)}c.restore();st(3.5);if(ex!=='laugh'){c.beginPath();c.ellipse(128,m,a,b,0,0,7);c.stroke()}}
  else{st(5,'#7c2a35');if(ex==='smile'||ex==='normal')curve(114,m-3,128,m+9,142,m-3);else if(ex==='strain'){c.beginPath();c.moveTo(108,m);for(let i=1;i<=6;i++)c.lineTo(108+i*6.7,m+(i%2?-5:5));c.stroke()}else if(ex==='wry')curve(114,m+4,130,m-3,144,m-5);else if(ex==='sorry')curve(114,m+6,128,m-5,142,m+6);else curve(115,m,128,m-1,141,m)}
  if(ex==='wry'||ex==='strain'||ex==='shock'){for(const[x,yy,s]of[[Rr+44,y-44,1],[L-46,y-22,.75]]){c.save();c.translate(x,yy);c.scale(s,s);c.fillStyle='#9edcff';c.strokeStyle='#3b7fb5';c.lineWidth=2.5;c.beginPath();c.moveTo(0,-17);c.bezierCurveTo(15,4,10,15,0,15);c.bezierCurveTo(-10,15,-15,4,0,-17);c.fill();c.stroke();c.restore()}}
 }))}

/* ---------- 人物 ---------- */
const P={idle:{a:[[.05,-.16,-.25],[.05,.16,-.25]],t:[0,0],h:[0,0,0]},sit:{a:[[-.35,-.12,-.9],[-.55,.12,-1.35]],t:[.04,0],h:[0,0,0]},hold:{a:[[.05,-.16,-.25],[-.5,.14,-1.45]],t:[0,0],h:[0,0,0]},cheer:{a:[[-.5,-.2,-.9],[-2.75,.28,-.25]],t:[-.08,0],h:[-.18,0,0]},wild:{a:[[-2.7,-.45,-.3],[-2.75,.4,-.3]],t:[-.12,0],h:[-.22,0,.1]},shield:{a:[[.1,-.2,-.3],[-1.75,-.42,-1.25]],t:[-.14,.1],h:[.12,-.15,0]},mic:{a:[[-1.62,.2,-.3],[-.2,.15,-1.2]],t:[.05,0],h:[0,0,0]},film:{a:[[-1.25,.1,-1.2],[-1.5,.05,-1.55]],t:[0,0],h:[0,0,0]},bow:{a:[[-.02,-.05,-.08],[-.02,.05,-.08]],t:[1.35,0],h:[.25,0,0]},sitbow:{a:[[-1.1,-.05,-.2],[-1.1,.05,-.2]],t:[.95,0],h:[.35,0,0]},scratch:{a:[[.05,-.16,-.25],[-2.5,.35,-1.75]],t:[-.05,0],h:[.05,.22,.12]},stiff:{a:[[0,-.06,-.04],[0,.06,-.04]],t:[-.03,0],h:[0,0,0]},phone:{a:[[-1.35,.1,-.75],[-1.35,-.1,-.75]],t:[0,0],h:[.05,0,0]}};
function person(o,{sit=false,can=false,star=false}={}){
 const root=new T.Group(),hips=new T.Group(),torso=new T.Group(),head=new T.Group();root.add(hips);hips.add(torso);torso.add(head);root.scale.setScalar(o.s||1);
 const sk=o.red?'#f4ae96':'#fbd3b4',top=o.coat||o.top,hy=sit?.13:.42;hips.position.y=hy;
 // 胴体
 const prof=[[.001,-.03],[.16,-.02],[.185,.04],[.178,.16],[.16,.3],[.12,.38],[.06,.42],[.001,.425]].map(p=>new T.Vector2(...p));
 const B=[];if(!o.check)B.push(part(new T.LatheGeometry(prof,24),top));
 B.push(part(cyl(.06,.07,.1),sk,[0,.42,0]));
 if(o.coat){B.push(part(cyl(.18,.25,sit?.12:.34,24),o.coat,[0,sit?-.02:-.12,0]));B.push(part(box(.07,.36,.02),o.top===o.coat?dk(o.coat):o.top,[0,.2,.172],[-.06,0,0]));for(const s of[-1,1])B.push(part(box(.075,.2,.022),dk(o.coat,.18),[s*.062,.29,.155],[-.22,0,s*.3]))}
 if(o.obi)B.push(part(cyl(.182,.192,.11,24),o.obi,[0,.12,0]));
 if(o.tie){B.push(part(box(.12,.12,.02),'#fff',[0,.35,.125],[-.45,0,.785]));B.push(part(box(.045,.2,.02),o.tie,[0,.24,.172],[-.1,0,0]))}
 if(o.vest){B.push(part(cyl(.186,.196,.05,24),'#f4dc3c',[0,.1,0]));for(const s of[-1,1])B.push(part(box(.05,.36,.03),'#f4dc3c',[s*.085,.22,.15],[-.13,0,0]))}
 if(o.pack){B.push(part(box(.3,.36,.17),o.pack,[0,.2,-.24]));B.push(part(box(.32,.1,.19),dk(o.pack,.2),[0,.38,-.24]));B.push(part(cyl(.06,.06,.36),'#5a8fc0',[0,.47,-.24],[0,0,1.57]));for(const s of[-1,1])B.push(part(box(.045,.34,.02),dk(o.pack),[s*.1,.24,.158],[-.2,0,0]))}
 if(o.inst){B.push(part(ball(.15),'#b5652b',[-.05,.08,.24],[0,0,-.5],[1,.8,.35]));B.push(part(cyl(.04,.04,.03),'#3a1c10',[-.05,.08,.29],[1.57,0,0]));B.push(part(box(.36,.045,.03),'#5e3218',[.2,.2,.24],[0,0,.5]))}
 if(o.cam&&!o.tvcam){B.push(part(box(.16,.11,.07),'#26222b',[0,.14,.21]));B.push(part(cyl(.045,.05,.08),'#4b5668',[0,.14,.27],[1.57,0,0]))}
 if(sit){for(const s of[-1,1]){B.push(part(cap(.085,.26),o.bot,[s*.15,-.05,.12],[1.35,0,s*.95]));B.push(part(cap(.075,.22),dk(o.bot,.12),[s*.05,-.07,.25],[1.57,0,-s*1.25]))}}
 torso.add(solid(merge(B)));
 if(o.check){const m=new T.MeshToonMaterial({gradientMap:grad,map:tex(256,256,(c,w,h)=>{c.fillStyle=o.top;c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.fillStyle='#4a0f1799';c.fillRect(i*32,0,12,h);c.fillRect(0,i*32,w,12);c.fillStyle='#ffd9b0aa';c.fillRect(i*32+20,0,2.5,h);c.fillRect(0,i*32+20,w,2.5)}})});m.map.wrapS=T.RepeatWrapping;m.map.repeat.set(2.5,1);const g=new T.LatheGeometry(prof,28);torso.add(solid(g,{mat:m}));const C=[];for(const s of[-1,1])C.push(part(box(.1,.045,.03),dk(o.top,.12),[s*.05,.385,.1],[-.4,0,s*-.55]));for(let i=0;i<3;i++)C.push(part(ball(.012,8,6),'#fff4e0',[0,.3-i*.09,.163+i*.007]));torso.add(solid(merge(C),{nl:1}))}
 // 腕（肩とひじ）
 const arms=[-1,1].map(s=>{const a=new T.Group(),e=new T.Group();a.position.set(s*.155,.345,0);const sl=o.check?dk(o.top,.06):top;a.add(solid(merge([part(ball(.068),sl),part(cap(.056,.13),sl,[0,-.09,0])])));e.position.y=-.19;
  const f=[part(cap(.05,.11),sl,[0,-.065,0]),part(ball(.056),sk,[0,-.17,0]),part(ball(.024),sk,[-s*.045,-.155,.025])];
  if(can&&s>0){f.push(part(cyl(.042,.042,.13),'#f5f5f2',[0,-.2,.07],[1.57,0,0]));f.push(part(cyl(.0435,.0435,.06),'#e0a02c',[0,-.2,.07],[1.57,0,0]))}
  if(o.mic&&s<0){f.push(part(cyl(.017,.02,.24),'#26222b',[0,-.25,0]));f.push(part(ball(.048),'#3b3742',[0,-.39,0]));f.push(part(box(.085,.07,.085),'#d42e2a',[0,-.31,0]));f.push(part(box(.09,.018,.09),'#fff',[0,-.31,0]))}
  if(o.phone&&s>0)f.push(part(box(.09,.17,.015),'#15131c',[-.12,-.2,.04],[1.4,0,0]));
  e.add(solid(merge(f)));a.add(e);torso.add(a);return[a,e]});
 // 脚
 const legs=sit?[]:[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.085,.42,0);g.add(solid(merge([part(cap(.076,.24),o.bot,[0,-.17,0]),part(ball(.085),'#3a2630',[0,-.375,.035],[0,0,0],[.9,.55,1.35])])));root.add(g);return g});
 // 頭
 head.position.y=.44;const r=.25,H=[part(ball(r,36,26),sk,[0,.2,0],[0,0,0],[1.02,.98,.98]),...(/bob|long/.test(o.hs)?[]:[-1,1].map(q=>part(ball(.05),sk,[q*.25,.17,0],[0,0,0],[.6,1,1])))],h=o.hair,hc=[0,.2,0];
 const shell=(k,th,rx)=>new T.SphereGeometry(r*k,34,20,0,6.2832,0,th).rotateX(rx);
 if(o.hs==='bald'){for(const s of[-1,1])H.push(part(ball(.07),h,[s*.225,.2,-.07],[0,0,0],[.5,1.1,1.3]));H.push(part(ball(.12),h,[0,.12,-.19],[0,0,0],[1.6,.8,.6]))}
 else{H.push(part(shell(1.09,1.62,-.52),h,hc));H.push(part(ball(.235),h,[0,.17,-.07],[0,0,0],[1.08,1,.9]));
  const n=o.hat?0:o.hs==='spiky'?6:5;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*1.75,x=Math.sin(a)*.215,z=Math.cos(a)*.2;H.push(part(new T.ConeGeometry(.066,.14,12),h,[x,.375-Math.abs(a)*.045,z+.008],[2.85,0,a*.75+(i%2?.22:-.12)],[1,1,.55]))}
  if(o.hs==='spiky')for(let i=0;i<13;i++){const a=i*2.4,q=.2+i*.075,x=Math.cos(a)*Math.sin(q),z=Math.sin(a)*Math.sin(q)-.12,y=Math.cos(q);const g=new T.ConeGeometry(.08,.17,14);g.translate(0,.09,0);const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,y,z).normalize()));g.applyMatrix4(m);H.push(part(g,h,[x*.22,.2+y*.22,z*.22]))}
  if(o.hs==='bob'||o.hs==='long'){for(const s of[-1,1])H.push(part(cap(.062,o.hs==='long'?.3:.13),h,[s*.225,o.hs==='long'?.05:.11,.03],[0,0,s*.06],[.8,1,1.35]));H.push(part(cap(.19,o.hs==='long'?.32:.05),h,[0,o.hs==='long'?0:.1,-.1],[0,0,0],[1.12,1,.65]))}
  if(o.hs==='pony'){H.push(part(ball(.05),'#d8433f',[0,.3,-.27]));H.push(part(cap(.075,.2),h,[0,.15,-.34],[.35,0,0]))}
  if(o.hs==='bun')H.push(part(ball(.1),h,[0,.45,-.13]))}
 if(o.hat){H.push(part(shell(1.16,1.3,-.24),o.hat,hc));H.push(part(cyl(.17,.17,.022,24),dk(o.hat,.15),[0,.325,.225],[.1,0,0],[1,1,.8]));H.push(part(ball(.02),dk(o.hat),[0,.49,-.04]))}
 if(o.hachi){H.push(part(new T.TorusGeometry(.243,.024,8,36),'#fff',[0,.29,0],[1.5,0,0]));H.push(part(ball(.03),'#d42e2a',[0,.31,.235],[0,0,0],[1,1,.4]))}
 head.add(solid(merge(H)));
 const fg=new T.SphereGeometry(r*1.036,30,24,Math.PI/2-.95,1.9,.75,1.6),fm=new T.MeshBasicMaterial({transparent:true,color:'#e9dce2'}),fc=new T.Mesh(fg,fm);fc.position.y=.2;fc.scale.set(1.02,.98,.98);fc.renderOrder=2;head.add(fc);
 if(o.tvcam){const C=[part(box(.17,.19,.44),'#2b2b34',[.2,.46,.08]),part(cyl(.075,.085,.18),'#191920',[.2,.46,.38],[1.57,0,0]),part(cyl(.062,.062,.012),'#8fc8ff',[.2,.46,.476],[1.57,0,0]),part(box(.2,.09,.06),'#3a3a45',[.2,.62,.24]),part(box(.18,.07,.012),'#fffbe8',[.2,.62,.275])];torso.add(solid(merge(C)))}
 let kira=null;if(o.kira){const st=kt||(kt=tex(64,64,c=>{c.fillStyle='#fff';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?5:31;c.lineTo(32+Math.cos(a)*q,32+Math.sin(a)*q)}c.fill()}));kira=Array.from({length:12},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map:st,color:['#fff','#ffe28a','#ff9fd6'][i%3],blending:T.AdditiveBlending,depthWrite:false,fog:false}));root.add(m);return m})}
 const p={kira,o,root,hips,torso,head,arms,legs,fm,sit,hy,pose:JSON.parse(JSON.stringify(P.idle)),to:sit?P.sit:P.idle,ex:sit?'smile':'normal',talk:0,ph:rnd(0,9),walk:0,sh:0,hop:0,yaw:0,look:null,sp:7};
 chars.push(p);world.add(root);return p}
const put=(p,x,z,yaw)=>{p.root.position.set(x,p.sit?.06:0,z);p.yaw=yaw;p.root.rotation.y=yaw;return p};
const V=()=>new T.Vector3();let v1,v2;
function animate(p,dt){
 const k=1-Math.exp(-p.sp*dt),q=p.pose,t=p.to,l=(a,b)=>a+(b-a)*k,s=Math.sin(time*2.1+p.ph);
 for(const i of[0,1])for(const j of[0,1,2])q.a[i][j]=l(q.a[i][j],t.a[i][j]);q.t[0]=l(q.t[0],t.t[0]);q.t[1]=l(q.t[1],t.t[1]);
 let hx=t.h[0],hy=t.h[1];if(p.look){p.head.getWorldPosition(v1);const a=Math.atan2(p.look.x-v1.x,p.look.z-v1.z)-p.root.rotation.y;hy+=cl(Math.atan2(Math.sin(a),Math.cos(a)),-1.05,1.05);hx+=cl(-Math.atan2(p.look.y-v1.y,Math.hypot(p.look.x-v1.x,p.look.z-v1.z)),-.4,.4)}
 q.h[0]=l(q.h[0],hx);q.h[1]=l(q.h[1],hy);q.h[2]=l(q.h[2],t.h[2]);
 const w=p.walk?Math.sin(time*9.5+p.ph)*.62:0,sh=p.sh?Math.sin(time*46)*p.sh:0;
 p.arms.forEach(([a,e],i)=>{a.rotation.set(q.a[i][0]+(p.walk&&!(p.o.mic||p.o.tvcam)?(i?w:-w)*.8:0)+s*.018,0,q.a[i][1]);e.rotation.x=q.a[i][2]});
 p.legs.forEach((g,i)=>g.rotation.x=i?-w:w);
 p.torso.rotation.set(q.t[0]+s*.008,q.t[1],sh);p.head.rotation.set(q.h[0]+(p.nod?Math.sin(time*7)*.14*p.nod:0),q.h[1],q.h[2]+sh);
 p.hips.position.y=p.hy+Math.abs(w)*.05+s*.003+(p.hop?Math.abs(Math.sin(time*8+p.ph))*.07*p.hop:0);
 let d=p.yaw-p.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.root.rotation.y+=d*k;
 if(p.kira)p.kira.forEach((m,i)=>{const u=time*.6+i*.37,f=u%1,a=i*2.4+Math.floor(u)*1.7;m.position.set(Math.cos(a)*(.3+i%4*.05),.35+((i*.618+Math.floor(u)*.3)%1)*1.05+f*.12,Math.sin(a)*.3+.12);m.scale.setScalar(Math.sin(f*Math.PI)*(i%3?.12:.21)+.001)});
 const op=p.talk&&Math.sin(time*31+p.ph)>-.1,bl=Math.sin(time*.83+p.ph*3)>.991&&p.ex!=='shock';
 const m=faceTex(p.ex,!!op,bl,p.o.hs==='bald'?'#8a8580':p.o.hair,!!p.o.shade,!!p.o.glass,/long|bob|pony|bun/.test(p.o.hs));if(p.fm.map!==m){p.fm.map=m;p.fm.needsUpdate=true}}

/* ---------- 夜桜の並木 ---------- */
const glowTex=()=>tex(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,210,150,1)');g.addColorStop(.25,'rgba(255,140,90,.45)');g.addColorStop(1,'rgba(255,90,80,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
function buildWorld(){
 W=new T.Group();scene.add(W);
 scene.background=tex(16,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0c0b2a');g.addColorStop(.5,'#2a1c55');g.addColorStop(.78,'#6b3a78');g.addColorStop(1,'#a85a7c');c.fillStyle=g;c.fillRect(0,0,w,h)});scene.fog=new T.Fog('#3a2358',11,34);
 // 地面
 const gt=tex(1024,1024,(c,w)=>{c.fillStyle='#6f6552';c.fillRect(0,0,w,w);c.fillStyle='#8d7c74';c.fillRect(0,540,w,260);sd=5;for(let i=0;i<2600;i++){c.fillStyle=['#5d5446','#81755e','#7d6f66'][i%3];c.globalAlpha=.35;c.fillRect(sr()*w,sr()*w,2+sr()*7,2+sr()*3)}c.globalAlpha=.35;for(let i=0;i<3000;i++){c.fillStyle=['#f7b9cb','#e79bb3','#ffdbe5'][i%3];c.beginPath();c.ellipse(sr()*w,sr()*w,2.6,1.5,sr()*3,0,7);c.fill()}});
 const gr=new T.Mesh(new T.PlaneGeometry(44,34),new T.MeshToonMaterial({map:gt,gradientMap:grad}));gr.rotation.x=-Math.PI/2;gr.position.z=1;gr.receiveShadow=true;W.add(gr);
 // 桜
 sd=23;const blobs=[],wood=[],T0=[];for(const[z,o]of[[-4.6,0],[-8.4,2.2],[11.5,1]])for(let x=-13;x<=13;x+=4.6)T0.push([x+o+sr()*1-.5,z+sr()*.8]);
 for(const[x,z]of T0){const h=2.5+sr()*.5,lean=(sr()-.5)*.6;const tube=(p,r)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q))),10,r,9),'#4a2d33');
  wood.push(tube([[x,-.1,z],[x+lean*.4,h*.5,z],[x+lean,h,z]],.2));for(let i=0;i<4;i++){const a=i*1.57+sr(),d=1.2+sr()*.6;wood.push(tube([[x+lean*.8,h*.75,z],[x+lean+Math.cos(a)*d*.5,h+.35,z+Math.sin(a)*d*.5],[x+lean+Math.cos(a)*d,h+.8,z+Math.sin(a)*d]],.085))}
  for(let i=0;i<22;i++){const a=sr()*6.283,q=Math.sqrt(sr())*2.05;blobs.push([x+lean+Math.cos(a)*q,h+.55+(1-q/2.3)*1.5*sr()+sr()*.35,z+Math.sin(a)*q*.85,.55+sr()*.45])}}
 const wm=solid(merge(wood),{ns:1,nl:1});W.add(wm);
 const im=new T.InstancedMesh(new T.IcosahedronGeometry(1,3),new T.MeshToonMaterial({gradientMap:grad,emissive:'#7a2b4c',emissiveIntensity:.55}),blobs.length),M=new T.Matrix4(),q0=new T.Quaternion(),c0=col('#f5a5be');
 blobs.forEach((b,i)=>{M.compose(new T.Vector3(b[0],b[1],b[2]),q0,new T.Vector3(b[3],b[3]*.8,b[3]));im.setMatrixAt(i,M);im.setColorAt(i,c0.set(['#f3a2bc','#f8b6c9','#ee94b1'][i%3]).lerp(col('#ffd9c4'),cl((3.6-b[1])*.35,0,.45)))});im.frustumCulled=false;W.add(im);
 const sh=new T.Shape();for(let i=0;i<=50;i++){const a=i/50*6.2832,r=.045*(.55+.45*Math.abs(Math.cos(a*2.5))**.6);i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
 const N=6500,fl=new T.InstancedMesh(new T.ShapeGeometry(sh,1),new T.MeshBasicMaterial({side:T.DoubleSide}),N),n=V(),z1=new T.Vector3(0,0,1);
 for(let i=0;i<N;i++){const b=blobs[Math.floor(sr()*blobs.length*(i%3?.34:1))];n.set(sr()*2-1,sr()*1.5-1,sr()*2-1).normalize();const s=1.1+sr()*1.7;q0.setFromUnitVectors(z1,n);M.compose(new T.Vector3(b[0]+n.x*b[3]*1.02,b[1]+n.y*b[3]*.83,b[2]+n.z*b[3]*1.02),q0,new T.Vector3(s,s,s));fl.setMatrixAt(i,M);fl.setColorAt(i,c0.set(['#ffd3de','#f6a9c0','#ffeef2','#e58aa8'][i%4]).multiplyScalar(.78))}fl.frustumCulled=false;W.add(fl);
 // 提灯
 const lt=tex(256,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d8402c');g.addColorStop(.5,'#ff9a5e');g.addColorStop(1,'#e04a30');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#7a1f1666';c.lineWidth=4;for(let y=14;y<h;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}c.fillStyle='#4a0e12';c.font='900 96px "Dela Gothic One","Noto Sans JP",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('花',64,130);c.fillText('見',192,130)});
 const pos=[];for(const z of[-2.7,8.2])for(let x=-11;x<=11;x+=1.55)pos.push([x,2.55+Math.sin(x*1.02)*.16,z]);
 const lg=new T.LatheGeometry([[.09,-.2],[.16,-.14],[.185,0],[.16,.14],[.09,.2]].map(p=>new T.Vector2(...p)),18),li=new T.InstancedMesh(lg,new T.MeshBasicMaterial({map:lt}),pos.length),ci=new T.InstancedMesh(cyl(.1,.1,.05),new T.MeshBasicMaterial({color:'#1c0f18'}),pos.length*2);
 lampGlow=[];const gx=glowTex();pos.forEach((p,i)=>{const r=new T.Matrix4().makeRotationY(p[2]>0?2.4:-.75);r.setPosition(...p);li.setMatrixAt(i,r);for(const s of[0,1]){M.makeTranslation(p[0],p[1]+(s?.21:-.21),p[2]);ci.setMatrixAt(i*2+s,M)}const sp=new T.Sprite(new T.SpriteMaterial({map:gx,blending:T.AdditiveBlending,depthWrite:false,opacity:.6,fog:false}));sp.position.set(...p);sp.scale.setScalar(1.35);W.add(sp);lampGlow.push(sp)});W.add(li,ci);
 for(const z of[-2.7,8.2])W.add(new T.Line(new T.BufferGeometry().setFromPoints(pos.filter(p=>p[2]===z).map(p=>new T.Vector3(p[0],p[1]+.24,z))),new T.LineBasicMaterial({color:'#1c0f18'})));
 // 遠くの街明かり（玉ぼけ）
 const bt=tex(64,64,c=>{c.fillStyle='#ffffff66';c.beginPath();c.arc(32,32,28,0,7);c.fill();c.strokeStyle='#ffffffaa';c.lineWidth=2;c.stroke()});
 for(let i=0;i<46;i++){const s=new T.Sprite(new T.SpriteMaterial({map:bt,color:['#ffb36b','#ff7f8e','#ffd98a','#8fa8ff'][i%4],transparent:true,opacity:.5,depthWrite:false,fog:false,blending:T.AdditiveBlending}));const back=i%3;s.position.set(sr()*36-18,.6+sr()*2.6,back?-13-sr()*4:17+sr()*3);s.scale.setScalar(.35+sr()*.75);W.add(s)}
 // 光
 scene.add(new T.HemisphereLight('#a690e8','#6d3b46',1.75));const moon=new T.DirectionalLight('#9db4ff',1.5);moon.position.set(-4,6,-7);scene.add(moon);const warm=new T.DirectionalLight('#ffb27a',1.15);warm.position.set(5,4,2);scene.add(warm);
 spot=new T.SpotLight('#fff6e4',0,14,.62,.55,1.4);spot.position.set(.9,2.3,5.4);spot.target.position.set(0,.8,1.7);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0015;spot.shadow.normalBias=.03;spot.shadow.camera.near=.5;spot.shadow.camera.far=13;scene.add(spot,spot.target);const fill=new T.PointLight('#ffe2cc',5,5,1.5);fill.position.set(-.7,1.75,1);scene.add(fill);
 // 花びら
 const ps=new T.Shape();ps.moveTo(0,0);ps.quadraticCurveTo(.035,.03,.012,.07);ps.lineTo(0,.058);ps.lineTo(-.012,.07);ps.quadraticCurveTo(-.035,.03,0,0);petals=new T.InstancedMesh(new T.ShapeGeometry(ps,4),new T.MeshBasicMaterial({color:'#ffc9d8',side:T.DoubleSide}),190);petals.d=Array.from({length:190},()=>[rnd(-6,6),rnd(0,4.5),rnd(-3,6.5),rnd(0,6),rnd(.18,.42)]);petals.frustumCulled=false;W.add(petals);
 const gp=new T.InstancedMesh(petals.geometry,new T.MeshToonMaterial({gradientMap:grad,side:T.DoubleSide}),2200);for(let i=0;i<2200;i++){q0.setFromEuler(new T.Euler(-1.57+(sr()-.5)*.3,(sr()-.5)*.3,sr()*6.28));const k=.7+sr()*.5;M.compose(new T.Vector3(sr()*16-8,.012+(sr()*.01),sr()*11-3.5),q0,new T.Vector3(k,k,k));gp.setMatrixAt(i,M);gp.setColorAt(i,c0.set(['#ffc4d4','#f39fb9','#ffe3ea'][i%3]))}gp.receiveShadow=true;gp.frustumCulled=false;W.add(gp);
}
function buildGear(){
 const g=new T.Group(),sheet=(w,d,x,z,f,y=.02)=>{const m=new T.Mesh(box(w,.025,d),new T.MeshToonMaterial({gradientMap:grad,map:tex(512,320,(c,W,H)=>{c.fillStyle=f;c.fillRect(0,0,W,H);c.strokeStyle='#ffffff1e';c.lineWidth=2;for(let i=0;i<W;i+=10){c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.stroke()}for(let i=0;i<H;i+=10){c.beginPath();c.moveTo(0,i);c.lineTo(W,i);c.stroke()}c.strokeStyle='#ffffff66';c.lineWidth=5;c.strokeRect(9,9,W-18,H-18);c.strokeStyle='#00000022';c.lineWidth=6;c.beginPath();c.moveTo(W/2,0);c.lineTo(W/2+6,H);c.moveTo(0,H/2);c.lineTo(W,H/2-4);c.stroke()})}));m.position.set(x,y,z);m.receiveShadow=true;return m};
 const mine=new T.Group();mine.add(sheet(5.6,3.5,0,-.12,'#2272d8'));
 const F=[];const beer=(x,z,lie)=>{F.push(part(cyl(.045,.045,.14),'#f5f5f2',[x,lie?.08:.11,z],lie?[1.57,0,lie]:[0,0,0]));F.push(part(cyl(.047,.047,.065),'#e0a02c',[x,lie?.08:.11,z],lie?[1.57,0,lie]:[0,0,0]))};
 for(const[x,z]of[[-.28,.42],[.3,.3]]){F.push(part(box(.46,.08,.3),'#6e1f2b',[x,.08,z]));['#f5cd4c','#a85a2a','#fff','#6fae5a','#e8604c','#f5cd4c'].forEach((k,i)=>F.push(part(i%2?ball(.055,12,9):box(.1,.07,.09),k,[x-.14+(i%3)*.14,.14,z-.07+Math.floor(i/3)*.14])))}
 for(const a of[[-.62,.75],[-.05,.72],[.55,.62],[.1,.05],[-1.1,.4],[1.12,.38],[-.5,.1],[.72,.05]])beer(...a);beer(1.7,.9,.6);beer(-1.75,.75,1.2);
 // コッヘルとバーナー、ザック
 F.push(part(cyl(.07,.08,.12),'#3f8a5e',[0,.09,-.28]));F.push(part(cyl(.13,.11,.13),'#c9ced6',[0,.23,-.28]));F.push(part(cyl(.115,.115,.02),'#e39a4a',[0,.29,-.28]));F.push(part(box(.2,.02,.03),'#8b909a',[.2,.27,-.28]));
 for(const[x,z,k]of[[-2.35,1.15,'#d8572f'],[2.35,1.1,'#3f8a62']]){F.push(part(cap(.2,.3),k,[x,.36,z]));F.push(part(cap(.13,.12),dk(k,.15),[x,.3,z+.17]));F.push(part(cyl(.09,.09,.44),'#5f9ad0',[x,.72,z],[0,0,1.57]))}
 mine.add(solid(merge(F)));g.add(mine);g.mine=mine;
 g.add(sheet(3,2,-5.6,-.7,'#5aa877'),sheet(3,2,5.8,-.8,'#d98a4e'));return g}

/* ---------- カメラ ---------- */
const S={t:null,az:0,el:0,w:2,h:2,push:0,sway:0,orb:0,hand:.3,shake:0};let from=null,mvT=1,mvD=1;
function shot(t,az,el,w,o={}){ // o.move 秒数をかけて移動 / push 1秒あたりの寄り / orb 1秒あたりの回り込み
 from=o.move?{t:S.t.clone(),az:S.az,el:S.el,w:S.w}:null;mvT=0;mvD=o.move||1;S.to={t:new T.Vector3(...t),az,el,w};S.push=o.push||0;S.orb=o.orb||0;S.hand=o.hand??.3;S.follow=o.follow||null;if(!from)Object.assign(S,{t:S.to.t.clone(),az,el,w})}
function camera(dt){
 if(from){mvT=Math.min(1,mvT+dt/mvD);const e=mvT<.5?4*mvT**3:1-((-2*mvT+2)**3)/2;S.t.lerpVectors(from.t,S.to.t,e);for(const k of['az','el','w'])S[k]=from[k]+(S.to[k]-from[k])*e;if(mvT>=1)from=null}
 S.w*=1-S.push*dt;S.az+=S.orb*dt;if(S.follow){S.follow.head.getWorldPosition(v2);S.t.x+=(v2.x-S.t.x)*Math.min(1,dt*7);S.t.z+=(v2.z-S.t.z)*Math.min(1,dt*7)}
 const a=cam.aspect,tv=Math.tan(cam.fov*Math.PI/360),d=Math.max(S.w/(2*tv*a),S.w*.98/(2*tv)),n=S.hand*.012,x=Math.sin(time*1.3)*n+Math.sin(time*2.9)*n*.5,y=Math.sin(time*1.7+1)*n;S.shake*=Math.exp(-5*dt);const k=S.shake;
 const az=S.az+x,el=S.el+y;cam.position.set(S.t.x+d*Math.sin(az)*Math.cos(el)+rnd(-k,k),Math.max(.18,S.t.y+d*Math.sin(el)+rnd(-k,k)),S.t.z+d*Math.cos(az)*Math.cos(el));cam.lookAt(S.t)}
function resize(){if(!R)return;if(tvMode==='small'){R.setPixelRatio(1);R.setSize(960,540,false);cam.aspect=16/9;cam.fov=34;cam.clearViewOffset()}else{const w=innerWidth,h=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,S.lo?1.1:2));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?52:36;const up=tvMode==='full'?.13:O.dataset.ui==='1'?.215:.05;cam.setViewOffset(w,h,0,h*up,w,h)}cam.updateProjectionMatrix()}
addEventListener('resize',()=>active&&resize());

/* ---------- 音 ---------- */
const beep=(...a)=>opt.tone(...a);
function hiss(d,f,v,w=0){const A=opt.ac();if(!A||!opt.snd())return;if(!noise){noise=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const b=noise.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}const s=A.createBufferSource(),q=A.createBiquadFilter(),g=A.createGain(),t=A.currentTime+w;s.buffer=noise;q.type='bandpass';q.frequency.value=f;q.Q.value=.8;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(q).connect(g).connect(A.destination);s.start(t);s.stop(t+d)}
const fx={light:()=>{hiss(.12,900,.3);beep(90,.25,0,'square',.09);beep(3200,.5,.05,'sine',.02)},beat:()=>{beep(58,.16,0,'sine',.32);beep(50,.2,.2,'sine',.24)},can:()=>{hiss(.05,3500,.35);hiss(.5,6000,.18,.05);beep(1500,.05,0,'square',.05)},step:()=>hiss(.07,300,.16),snort:()=>hiss(.35,1100,.35),flash:()=>{hiss(.2,4200,.22);beep(1900,.08,0,'square',.03)},boom:()=>{beep(46,1.4,0,'sine',.36);beep(69,1.2,0,'triangle',.12);hiss(.9,160,.24)},cheer:()=>{for(let i=0;i<9;i++)beep(rnd(260,620),.35,i*.05,'triangle',.05);hiss(1.3,1200,.12)},slide:()=>hiss(.25,2200,.12)};

/* ---------- 字幕と操作 ---------- */
let tapCb=null;
const wait=s=>new Promise(r=>{if(skip)s=Math.min(s,.05);const e=time0+s;waits.push([e,r])});let waits=[],time0=0;
function ui(on){O.dataset.ui=on?'1':'0';resize()}
function say(who,text,o={}){ // 1文字ずつ表示。タップで全文→次へ。放っておいても進む
 const b=O.q('.sub');b.hidden=false;b.className='sub'+(o.big?' big':'')+(o.th?' th':'');O.q('.who').textContent=who||'';O.q('.who').hidden=!who;const x=O.q('.tx');x.textContent='';
 const p=o.p;if(p)p.talk=1;let i=0,done=false;const f=o.f||300;
 return new Promise(res=>{const end=()=>{if(done)return;done=true;clearInterval(iv);if(p)p.talk=0;tapCb=null;res()};
  const full=()=>{i=text.length;x.textContent=text;if(p)p.talk=0;clearInterval(iv);auto()};let to;const auto=()=>{to=setTimeout(end,skip?30:(o.hold??(900+text.length*55)))};
  const iv=setInterval(()=>{if(i>=text.length)return full();const ch=text[i++];x.textContent=text.slice(0,i);if(!/[「」、。…？！（）\s]/.test(ch)&&i%2)beep(f*rnd(.92,1.12),.05,0,'triangle',.05)},o.sp||46);
  tapCb=()=>{if(i<text.length)full();else{clearTimeout(to);end()}};if(skip)full()})}
const hush=()=>{O.q('.sub').hidden=true};
const flash=(c='#fff',d=.35)=>{const f=O.q('.fl');f.style.transition='none';f.style.background=c;f.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition=`opacity ${d}s`;f.style.opacity=0}))};
const fade=(a,d=.4)=>{const f=O.q('.fl');f.style.background='#07050f';f.style.transition=`opacity ${d}s`;f.style.opacity=a;return wait(d)};
const caption=(t,s=1.6)=>{const c=O.q('.cap');c.textContent=t;c.hidden=false;return wait(s).then(()=>c.hidden=true)};

/* ---------- 演出の本編 ---------- */
const rest=p=>p.sit?P.sit:P.hold,bowed=p=>p.sit?P.sitbow:P.bow;
const all=()=>[...mates,...guests],everyone=(f)=>all().forEach(f);
async function intro(){
 const L=opt.lvl,at=new T.Vector3(0,1,1.9);
 everyone((p,i)=>{p.to=p.sit?(i%3?P.sit:P.cheer):i%2?P.wild:P.cheer;p.ex=i%4?'laugh':'smile';p.hop=p.sit?(i%3?0:.5):1.5});put(hero,0,1.9,-2.6);hero.to=P.cheer;hero.ex='laugh';put(rep,7.6,3.6,-1.57);put(camn,8.5,4,-1.57);rep.walk=camn.walk=0;spot.intensity=0;
 shot([0,1.2,.4],-.6,.2,4.4,{push:.05,orb:.05});opt.bgm('night');await fade(0,.9);O.q('.rec').hidden=true;
 await caption('21:05　上野公園',2.3);
 // 取材班の足音
 rep.to=P.idle;rep.ex='serious';camn.to=P.film;camn.ex='serious';rep.walk=camn.walk=1;fx.boom();
 shot([7.6,.5,3.7],-1.25,.02,1.7,{follow:rep,hand:.8});let gone=false;const goal=[.74,2.42],g2=[1.7,3.7];const v=1.75;
 const moving=new Promise(r=>{let st=0;movers.push(dt=>{let fin=0;for(const[p,[x,z]]of[[rep,goal],[camn,g2]]){const q=p.root.position,dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz);if(d>.05){const s=Math.min(d,v*dt);q.x+=dx/d*s;q.z+=dz/d*s;p.yaw=Math.atan2(dx,dz)}else{p.walk=0;fin++}}if((st+=dt)>.33){st=0;if(fin<2)fx.step()}if(fin===2){r();return true}})});
 await wait(1.7);shot([5,.95,3.6],-1.32,.03,1.35,{follow:rep,hand:.7});
 await say('',L===3?'騒ぎを聞きつけて、カメラがまっすぐ向かってくる。':L===2?'にぎやかな声をたどって、カメラがやって来る。':'シートを一枚ずつ、カメラが回ってくる。',{hold:900});hush();
 if(skip){rep.root.position.set(goal[0],0,goal[1]);camn.root.position.set(g2[0],0,g2[1])}await moving;
 rep.yaw=-2.4;camn.yaw=Math.atan2(-1.7,1.9-3.7);rep.to=P.mic;
 // ライト点灯：全員が固まる
 shot([.05,.98,1.6],.16,.1,2.5,{hand:.5});await wait(.35);opt.bgm('off');fx.light();flash('#fffbe9',.5);spot.intensity=17;S.shake=.03;
 hero.yaw=.38;hero.sp=11;hero.to=P.shield;hero.ex='shock';everyone(p=>{p.to=rest(p);p.hop=0;p.ex='shock';p.look=new T.Vector3(1.5,1.7,4.6);p.sp=12});O.q('.rec').hidden=false;
 await wait(1.1);shot([0,.62,.5],-.5,.2,3,{push:.05});await say('部員一同','（……テレビだ）',{hold:900});hush();
 // レポーター
 hero.to=P.stiff;rep.ex=L===3?'stern':'normal';rep.look=hero.lookAt=at.clone();rep.look.y=1.08;hero.look=new T.Vector3(.74,1.12,2.42);
 shot([.72,1.03,2.42],-2.72,.02,.98,{push:.02});
 await say('レポーター',L===3?'「ニュース花道です。周りの方から、苦情も出ているそうですが」':L===2?'「ニュース花道です。だいぶ、盛り上がっていますね」':'「ニュース花道です。少し、お話よろしいですか」',{p:rep,f:190});
 rep.ex='stern';shot([.72,1.05,2.42],-2.72,.0,.74,{push:.035});
 await say('レポーター','「夜9時以降、花見は禁止なんですが……」',{p:rep,f:190});
 shot([.7,1.08,2.42],-2.72,-.02,.56,{push:.03});await say('レポーター','「ご存じでしたか？」',{p:rep,f:190,big:1,sp:95,hold:900});hush();
}
const w0=()=>innerWidth<innerHeight?1.15:1.3;
async function choose(){
 // 時間がほぼ止まる
 fx.boom();slow=.12;ui(true);hero.ex='wry';shot([.06,1.0,1.95],.2,.02,w0(),{push:.012,hand:.15});O.classList.add('tense');
 const box=O.q('.ch');box.replaceChildren($('h2','','究極の三択'));const sil=$('div','sil','沈黙 0.0秒');box.append(sil);
 const pick=new Promise(r=>[['「聞いたことないです」','真顔で押し切る','never'],['「すみませんでした」','いさぎよく謝る','sorry'],['「いま帰るところで……」','言い訳する','excuse']].forEach(([t,s,k],i)=>{const b=$('button','',t);b.append($('small','',s));b.style.animationDelay=.25+i*.13+'s';b.onclick=e=>{e.stopPropagation();r(k)};box.append(b);setTimeout(()=>fx.slide(),250+i*130)}));
 box.hidden=false;const t0=performance.now(),iv=setInterval(()=>sil.textContent=`沈黙 ${((performance.now()-t0)/1000).toFixed(1)}秒`,90),hb=setInterval(()=>{fx.beat();S.shake=.006},950);
 const k=await pick;clearInterval(iv);clearInterval(hb);box.hidden=true;slow=1;O.classList.remove('tense');opt.sfx.tap();return k}
async function never(){
 // 一拍おいて、真顔で言い切る
 ui(false);hero.ex='wry';shot([.03,1.07,1.95],.24,0,.78,{push:.03,hand:.2});await wait(.9);
  hero.sh=0;hero.ex='serious';hero.to=P.stiff;fx.boom();S.shake=.02;shot([.02,1.08,1.95],.28,0,.56,{push:.03,hand:.08});
  await say('','「いや、聞いたことないです」',{p:hero,f:230,big:1,sp:85,hold:1100});hush();
  mates.forEach(m=>{m.ex='serious';m.sh=0;m.look=new T.Vector3(.7,1.2,3)});guests.forEach(m=>m.ex='serious');
  shot([-.85,.72,.8],.2,.05,1.15,{hand:.1});await wait(.12);shot([.9,.72,.75],.66,.05,1.15,{move:1.9,hand:.1});everyone(m=>m.nod=1);await say('部員一同','（深くうなずく）',{hold:900});everyone(m=>m.nod=0);hush();
  rep.ex='shock';rep.to=P.idle;shot([.72,1.05,2.42],-2.72,0,.78,{push:-.02});await wait(1.1);rep.ex='wry';await say('レポーター','「……そ、そうですか」',{p:rep,f:190,hold:1100});hush();
  shot([.05,.95,1.5],.12,.08,2.3,{push:.05});hero.ex='serious';rep.ex='wry';await wait(1.5);return'never'}
async function sorry(){
 ui(false);hero.ex='serious';hero.to=P.stiff;hero.sp=9;shot([.03,1.05,1.95],.2,0,.8);await wait(.7);
 shot([0,.8,1.7],-.95,.08,2.5,{hand:.1});await wait(.25);hero.ex='sorry';hero.look=null;hero.to=P.bow;hero.yaw=.5;await wait(.18);fx.boom();S.shake=.045;await say('','「すみませんでした！」',{p:hero,f:230,big:1,sp:55,hold:700});hush();
 shot([0,.5,.5],-.4,.42,3.3,{push:.05});let i=0;for(const m of all()){m.look=null;m.ex='sorry';m.sp=10;m.to=bowed(m);if(i++<9){beep(200+i*26,.12,0,'triangle',.08);await wait(.1)}}await wait(.5);await say('一同','「すみませんでしたー！」',{f:280,hold:900});hush();
 // 5分後：跡形もなく片づく
 for(let j=0;j<3;j++){flash('#fff',.16);fx.slide();gear.mine.scale.set(1-j*.3,1,1-j*.3);guests.concat(mates).forEach((m,q)=>{if(q%3===j)m.root.visible=false});await wait(.24)}
 await fade(1,.12);gear.mine.visible=false;everyone(m=>m.root.visible=false);hero.root.visible=true;hero.to=P.stiff;hero.ex='smile';put(hero,0,1.7,.2);
 const line=opt.looks.mates.map((o,n)=>put(Object.assign(person({...o,pack:['#d8572f','#3f8a62','#4a78c0','#c9872c'][n]}),{to:P.stiff,ex:'smile',stand:1}),[-1.25,-.65,.65,1.25][n],1.35,[.25,.12,-.02,-.1][n]));
 shot([0,.85,1.5],.1,.07,3.1,{push:.04});await fade(0,.25);opt.sfx.good();await caption('5分後',1.7);
 rep.ex='shock';shot([.72,1.05,2.42],-2.72,0,.82);await say('レポーター','「……は、早いですね」',{p:rep,f:190});hush();rep.ex='smile';
 shot([0,.86,1.5],.05,.05,2.8,{push:.03});line.concat(hero).forEach(m=>m.ex='smile');await say('一同','「撤収だけは、得意なんです」',{p:hero,f:250,hold:1200});hush();[hero,...line].forEach(m=>{m.to=P.bow;m.ex='sorry'});await wait(1.1);return'sorry'}
async function excuse(){
 ui(false);hero.ex='wry';hero.to=P.scratch;shot([.03,1.05,1.95],.22,.02,.86,{push:.02,hand:.6});await say('','「いや、ちょうど、いま帰るところで……」',{p:hero,f:250,big:1,sp:62,hold:900});hush();
 mates[2].ex='smile';mates[2].look=null;shot([.82,.7,.75],.35,.08,.95,{hand:.1});await wait(.6);fx.can();mates[2].to=P.cheer;S.shake=.015;await say('','プシュッ',{hold:650,th:1});hush();
 fx.cheer();opt.sfx.kan();everyone((m,i)=>{m.look=null;m.ex='laugh';m.to=i%4===3?P.wild:P.cheer;m.hop=.7});shot([0,.75,.3],-.3,.24,3.4,{push:.07,hand:.7});S.shake=.05;await say('部員一同','「かんぱーい！」',{f:330,big:1,hold:1200});hush();
 hero.ex='shock';hero.to=P.stiff;shot([.03,1.06,1.95],.22,0,.78);await wait(1.1);rep.ex='stern';shot([.72,1.05,2.42],-2.72,0,.76,{push:.03});await say('レポーター','「いま、乾杯って聞こえましたが」',{p:rep,f:190});hush();
 hero.ex='wry';hero.to=P.scratch;shot([.05,1,1.7],.16,.04,1.8,{push:.04});await say('','「……乾杯で、締めるところでした」',{p:hero,f:250,hold:1300});hush();return'excuse'}

/* ---------- 公開関数 ---------- */
let movers=[];
function setup(o){
 T=window.THREE;opt=o;const cv=document.getElementById('g3');
 if(!R){R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;scene=new T.Scene();cam=new T.PerspectiveCamera(50,1,.05,60);v1=V();v2=V();mats();buildWorld()}
 if(world)scene.remove(world);world=new T.Group();scene.add(world);chars=[];movers=[];waits=[];time0=0;tvMode=false;slow=1;skip=false;frames=slowFrames=0;S.t=new T.Vector3(0,1,1);
 gear=buildGear();world.add(gear);
 O=document.getElementById('o3');O.q=s=>O.querySelector(s);O.hidden=cv.hidden=false;O.className='';for(const s of['.sub','.ch','.cap','.rec'])O.q(s).hidden=true;O.dataset.ui='0';O.onclick=()=>tapCb?.();O.q('.skip').onclick=e=>{e.stopPropagation();skip=true;for(const x of waits)x[0]=Math.min(x[0],time0);tapCb?.();tapCb?.()};O.q('.fl').style.cssText='background:#07050f;opacity:1';
 const L=o.looks;hero=person(L.hero,{star:1});rep=person(L.crew[0]);camn=person(L.crew[1]);
 const mp=[[-.8,.85,.35],[-1.45,.2,.6],[.85,.8,-.2],[1.5,.15,-.55]];mates=L.mates.map((m,i)=>put(person(m,{sit:1,can:1}),...mp[i]));
 const gp=[];for(let i=0;i<7;i++)gp.push([(i%2?1:-1)*Math.ceil(i/2)*.62,-.72]);for(let i=0;i<8;i++)gp.push([(i%2?1:-1)*(Math.floor(i/2)+.5)*.62,-1.42]);for(let i=0;i<5;i++)gp.push([(i%2?1:-1)*Math.ceil(i/2)*.7,-2.05]);gp.push([-2.3,.35],[2.3,.35],[-2.45,-.35],[2.45,-.35]);
 guests=L.guests.slice(0,gp.length).map((g,i)=>put(person(g,{sit:0,can:(g.s||1)>.8&&!g.inst&&!g.dog}),gp[i][0],gp[i][1],-gp[i][0]*.22));
 L.others.slice(0,7).forEach((g,i)=>{const p=put(person({...g,phone:i%2===0}),[-3.7,3.6,-4.5,4.9,3.1,2.2,4.1][i],[2.4,.7,1.5,.9,6.1,5.9,5.8][i],0);p.root.rotation.y=p.yaw=Math.atan2(-p.root.position.x,1.9-p.root.position.z);p.to=i%2?P.idle:P.phone;p.look=new T.Vector3(0,1,1.9);p.ex=i%3?'normal':'shock'});
 active=true;resize();R.compile(scene,cam)}
async function play(o){
 setup(o);const seen=o.seen;O.q('.skip').hidden=!seen;await intro();skip=false;O.q('.skip').hidden=true;const k=await choose();
 if(seen){O.q('.skip').hidden=false}const r=await({never,sorry,excuse})[k]();fx.flash();flash('#fff',.5);O.q('.skip').hidden=true;await wait(.12);
 tvMode='full';skip=false;slow=1;O.hidden=true;resize();S.hand=.5;
 // 放送用の構図：主人公の顔を大きく。謝罪は本人だけ顔を上げ、後ろは頭を下げたまま
 if(r==='sorry'){hero.to=P.stiff;hero.ex='sorry';hero.yaw=.3}
 const w=innerWidth<innerHeight?1:1.35;shot(r==='sorry'?[.1,1,1.7]:[.04,1.02,1.9],.17,.02,({sorry:1.45,excuse:1.25,never:1.1})[r]*w,{push:.012});return r}
function small(){ // 結果画面の小さなテレビ用に16:9へ切り替える
 tvMode='small';document.getElementById('g3').hidden=true;resize();shot([.22,1,1.7],.15,.04,2.3)}
function tick(dt){
 if(!active)return;time0+=dt;const d=dt*slow;time+=d;waits=waits.filter(w=>w[0]>time0||(w[1](),false));movers=movers.filter(m=>!m(d));
 for(const p of chars)if(p.root.visible)animate(p,d);
 const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1),ps=v2;petals.d.forEach((p,i)=>{p[1]-=p[4]*d;p[0]+=(Math.sin(time+p[3])*.3-.22)*d;if(p[1]<.02){p[1]=4.4;p[0]=rnd(-5,7)}q.setFromEuler(e.set(time*1.3+p[3],time+p[3]*2,p[3]));M.compose(ps.set(p[0],p[1],p[2]),q,one);petals.setMatrixAt(i,M)});petals.instanceMatrix.needsUpdate=true;
 for(let i=0;i<lampGlow.length;i++)lampGlow[i].material.opacity=.52+Math.sin(time*2.2+i*1.7)*.07;
 camera(d||.0001);R.render(scene,cam);
 if(!tvMode&&!S.lo&&++frames>20){if(dt>.034)slowFrames++;if(frames>80){if(slowFrames>35){S.lo=1;spot.castShadow=false;resize()}frames=21;slowFrames=0}}}
// 主人公の顔の位置を画面座標（0〜1）で返す
function face(){v1.set(0,.2,0);hero.head.updateWorldMatrix(true,false);hero.head.localToWorld(v1);const q=v1.clone().project(cam),h=.31/(Math.tan(cam.fov*Math.PI/360)*cam.position.distanceTo(v1))/2;return{x:(q.x+1)/2,y:(1-q.y)/2,rh:h*.95,rw:h/cam.aspect}}
function crop(m){const src=R.domElement,f=face(),x=m.getContext('2d');m.width=9;m.height=9;x.imageSmoothingQuality='high';x.drawImage(src,(f.x-f.rw)*src.width,(f.y-f.rh)*src.height,f.rw*2*src.width,f.rh*2*src.height,0,0,9,9);return f}
function mosaic(m){const f=crop(m);m.style.cssText=`left:${(f.x-f.rw)*100}%;top:${(f.y-f.rh)*100}%;width:${f.rw*200}%;height:${f.rh*200}%`}
function tv(cv){const x=cv.getContext('2d'),w=cv.width,h=cv.height;x.drawImage(R.domElement,0,0,w,h);const m=tv.m||(tv.m=document.createElement('canvas')),f=crop(m);x.imageSmoothingEnabled=false;x.drawImage(m,(f.x-f.rw)*w,(f.y-f.rh)*h,f.rw*2*w,f.rh*2*h);x.imageSmoothingEnabled=true}
const stop=()=>{active=false;tvMode=false;const g=document.getElementById('g3');g.hidden=true;if(O)O.hidden=true};
return{play,tick,tv,mosaic,small,stop,get active(){return active},_d:{setup:o=>setup(o),shot:(...a)=>shot(...a),get chars(){return{hero,rep,camn,mates,guests}},P,spot:()=>spot,skip:()=>{skip=true}}}})();
