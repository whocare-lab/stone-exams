// 五折長地圖引擎：像手風琴一樣往右展開的厚紙長卷。每一折有自己的畫稿圖集與紙片，之後可以只算看得到的幾折。
import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,PlaneGeometry,BufferGeometry,BufferAttribute,MeshLambertMaterial,DirectionalLight,HemisphereLight,CanvasTexture,Color,Vector3,
  NoToneMapping,LinearSRGBColorSpace,SRGBColorSpace,PCFShadowMap} from './three.min.js';
import {V,clamp,lerp,smooth,ramp,rng,Cut,fibreTexture,paperMaterial,part,curve} from './paper.js';
import {Press,Sheet} from './print.js';
import {GROWTH} from './garden.js';
import {makeLens} from './lens.js';

/** 一折的寬、半深、折痕高低差、紙板厚度 */
export const FW=8.8, FD=5.7, RISE=.9, TH=.13, FOLDS=5;
/** 由左到右五折，各自對應原本的成長時程（題數規則不變） */
export const ORDER=[0,1,4,2,3];
/** 紙面高度：山折、谷折交錯，靠近折痕處有圓弧。X 為從最左邊算起的距離 */
export const ground=X=>{const u=clamp(X/FW,0,FOLDS),i=Math.min(FOLDS-1,Math.floor(u)),f=u-i,a=i%2?1:0,e=lerp(a,1-a,f),d=(1-Math.abs(e*2-1))*FW/2,s=e>.5?1:-1,end=(i===0&&f<.5)||(i===FOLDS-1&&f>.5);return RISE*(.16+.68*e)+(end?0:s*(s>0?.55:.42)*Math.exp(-d/.62))+.3};

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}

/** book 為長地圖畫稿；q 題數；view：'fold' 看一折、'all' 看整張；fold 指定第幾折 */
export async function drawMap(el,book,{q=20,view='all',fold=2,lift=0,yaw=0,el:tiltTo,samples=20,density,fov,turn:turnTo}={}){
  if(fov)book={...book,fov:()=>fov};const renderer=new WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.toneMapping=NoToneMapping;renderer.outputColorSpace=LinearSRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const cv=renderer.domElement;cv.style.cssText='display:block;width:100%;height:100%';el.appendChild(cv);
  const w=el.clientWidth,h=el.clientHeight,dpr=Math.min(devicePixelRatio||1,2),upright=w<h*1.1,mood=book.mood,scene=new Scene,cam=new PerspectiveCamera(book.fov?.(view,upright,q)||26,w/h,1,400),fibre=fibreTexture(),lens=makeLens(renderer,mood);
  scene.background=new Color(mood.fog);renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);lens.size(Math.round(w*dpr),Math.round(h*dpr));
  const open=q>=90?5:q>20?ORDER.findIndex((g,i)=>i>2&&q<GROWTH[g].full)+1||5:q>=15?3:q>=10?2:1; // 目前展開幾折
  const MID=FW*FOLDS/2,wx=X=>X-MID;
  // 要算哪幾折：看單折時只算前後相鄰的
  if(turnTo!==undefined)book={...book,turn:()=>turnTo};const near=view==='fold'?[Math.ceil(fold)-1,Math.floor(fold),Math.floor(fold)+1].filter((k,i,a)=>a.indexOf(k)===i):[0,1,2,3,4],live=near.filter(k=>k>=0&&k<open);

  // 燈光：左前上方的暖光，影子範圍只包住看得到的部分
  const L=mood.lamp,sun=new DirectionalLight(L.color,L.power),x0=view==='fold'?wx(FW*(fold-.45)):-MID-3,x1=view==='fold'?wx(FW*(fold+1.45)):wx(FW*Math.min(5,open+1))+3,cx=(x0+x1)/2,half=(x1-x0)/2;
  const from=V(...L.from),base=from.clone().add(V(cx,0,0));sun.target.position.set(cx,0,-.5);sun.castShadow=true;sun.shadow.mapSize.set(view==='fold'?3072:4096,view==='fold'?3072:2048);Object.assign(sun.shadow.camera,{left:-half-2,right:half+2,top:9.5,bottom:-9.5,near:1,far:60});sun.shadow.bias=-.0009;sun.shadow.normalBias=.03;sun.shadow.radius=1.5;sun.shadow.intensity=.84;scene.add(sun,sun.target,new HemisphereLight(mood.sky,mood.bounce,mood.skyPower));

  // 桌面
  {const T=new Color(mood.table),m=new Mesh(new PlaneGeometry(1200,1200),new MeshLambertMaterial({color:T.clone().multiplyScalar(.5),emissive:T.clone().multiplyScalar(.5)}));m.material.onBeforeCompile=s=>{s.uniforms.uF={value:fibre};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=position.xy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vT;uniform sampler2D uF;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.74+.34*texture2D(uF,vT*.6).r;')};m.rotation.x=-Math.PI/2;m.position.y=-.42;m.receiveShadow=true;scene.add(m)}

  // 厚紙板：頂面印刷、白色切邊；第 k 折可以整片翻起
  const S=density||(view==='fold'?(upright?130:150):78),mats={paper:paperMaterial(fibre,{through:0,rough:1})},tex=[];
  const board=(k,print,{back}={})=>{const c=new Cut(),N=36,X=i=>k*FW+i/N*FW,g=new Group;for(let i=0;i<N;i++){const a=X(i),b=X(i+1),ya=ground(a),yb=ground(b);for(const z of[-FD,FD])c.quad(V(wx(a),ya-TH,z),V(wx(b),yb-TH,z),V(wx(b),yb,z),V(wx(a),ya,z),[1,.96,.88],1,V(0,0,Math.sign(z)));c.quad(V(wx(a),ya-TH,-FD),V(wx(b),yb-TH,-FD),V(wx(b),yb-TH,FD),V(wx(a),ya-TH,FD),back||[.86,.78,.66],1,V(0,-1,0))}
    for(const s of[0,1]){const x=(k+s)*FW,y=ground(x);c.quad(V(wx(x),y-TH,-FD),V(wx(x),y,-FD),V(wx(x),y,FD),V(wx(x),y-TH,FD),[1,.96,.88],1,V(s?1:-1,0,0))}
    g.add(part(c.geo(),mats.paper));
    const[cv2,x]=canvas(Math.round(FW*S),Math.round(FD*2*S));x.setTransform(S,0,0,-S,-k*FW*S,FD*S);print(new Press(x,book.ink,{seed:k+1}));const t=new CanvasTexture(cv2);t.colorSpace=SRGBColorSpace;t.anisotropy=8;tex.push(t);
    const pg=new PlaneGeometry(FW,FD*2,N,2);pg.rotateX(-Math.PI/2);const p=pg.attributes.position;for(let i=0;i<p.count;i++){const XX=p.getX(i)+k*FW+FW/2;p.setXYZ(i,wx(XX),ground(XX)+.004,p.getZ(i))}pg.computeVertexNormals();
    const m=new MeshLambertMaterial({map:t});m.onBeforeCompile=s=>{s.uniforms.uF={value:fibre};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position.xz;');
      // 折痕：壓線的亮邊與暗邊
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vG;uniform sampler2D uF;').replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=mix(1.,texture2D(uF,vG*1.4).r*1.11,.5);float cr=(vG.x+${MID.toFixed(3)})/${FW.toFixed(3)},cd=(fract(cr+.5)-.5)*${FW.toFixed(3)};if(cr>.4&&cr<4.6)diffuseColor.rgb*=1.-.20*exp(-cd*cd*900.)+.10*exp(-(cd-.05)*(cd-.05)*1400.);`)};
    const q2=new Mesh(pg,m);q2.receiveShadow=true;g.add(q2);scene.add(g);return g};
  // 正在翻開的那一折：繞著左邊的折痕抬起，紙片跟著慢慢立起來
  const hinge=(k,o)=>{if(!lift||k!==Math.floor(fold)+1)return o;const x=wx(k*FW),y=ground(k*FW),a=new Group,b=new Group;a.position.set(x,y,0);b.position.set(-x,-y,0);a.rotation.z=lift;a.add(b);b.add(o);scene.add(a);return a};
  for(const k of near)if(k>=0&&k<open)hinge(k,board(k,p=>book.map(p,k,{color:true,q})));

  // 封面硬板：最左邊與最後一折下面
  {const c=new Cut(),cr=new Color(mood.cover),gd=new Color(mood.gold),slab=(a,b,k,y,th,col)=>{const o=[],W=(b-a)/2,D=FD+k;for(const[sx,sz,a0]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=5;i++){const t=(a0+i/5)*Math.PI/2;o.push([sx*(W-.16)+Math.cos(t)*.16,sz*(D-.16)+Math.sin(t)*.16])}c.slab(o,y,th,col,{ox:wx((a+b)/2),wall:[cr.r*.8,cr.g*.8,cr.b*.8]})};
    const ends=[[-.45,FW]];if(open===5)ends.push([4*FW,5*FW+.45]);else ends.push([open*FW-.0,(open+1)*FW+.45]);
    for(const[a,b]of ends){slab(a,b,.45,-.41,.13,mood.cover);slab(a+.13,b-.13,.32,-.285,.01,mood.gold);slab(a+.17,b-.17,.28,-.28,.01,mood.cover)}
    scene.add(part(c.geo(),paperMaterial(fibre,{edge:[-2,-1],grain:2.4,strength:.8,through:0,rough:1})))}

  // 還沒展開的部分：下一折平放著白色線稿，再下一折像蓋子一樣闔在上面、微微翹起
  if(open<5){const k=open;if(view==='all'||Math.abs(k-fold)<2){board(k,p=>book.map(p,k,{color:false,q}));if(k<4){const g=new Group,c=new Cut(),W=FW,t=.11,n=4-k,lay=(y,col,wall)=>{const pts=[];for(const[sx,sz,a0]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=4;i++){const a=(a0+i/4)*Math.PI/2;pts.push([sx*(W/2-.06)+Math.cos(a)*.06,sz*(FD-.06)+Math.sin(a)*.06])}c.slab(pts,y,t,col,{ox:-W/2,wall})};
      for(let i=0;i<n;i++)lay(i*.16,i===n-1?mood.cover:'#efe4cd',[.98,.93,.84]);const m=part(c.geo(),mats.paper);g.add(m);
      const un=new Mesh(new PlaneGeometry(FW-.1,FD*2-.1),new MeshLambertMaterial({color:'#efe6d2',emissive:'#8d8472'}));un.rotation.x=Math.PI/2;un.position.set(-FW/2,-.006,0);g.add(un);
      const[c3,x3]=canvas(Math.round(FW*S),Math.round(FD*2*S));x3.setTransform(S,0,0,-S,0,FD*S);book.back(new Press(x3,book.ink),FW,FD);const t3=new CanvasTexture(c3);t3.colorSpace=SRGBColorSpace;t3.anisotropy=8;tex.push(t3);const pm=new Mesh(new PlaneGeometry(FW-.05,FD*2-.05),new MeshLambertMaterial({map:t3}));pm.rotation.x=-Math.PI/2;pm.position.set(-FW/2,(n-1)*.16+t+.006,0);pm.receiveShadow=true;pm.castShadow=false;g.add(pm);
      g.position.set(wx((k+1)*FW),ground((k+.86)*FW)+.05,0);g.rotation.z=-book.lid;scene.add(g)}}}

  // 每一折的紙片，各自一張圖集
  const presses=[];for(const k of live){const pr=new Sheet(book.ink,density||(view==='fold'?(upright?125:150):95),upright?book.lean[0]:book.lean[1],90);book.arts(pr,k);const X0=k*FW+FW/2;
    const turn=book.turn?.(view,yaw)||0,wide=n=>{const b=pr.arts[n].box;return b[2]-b[0]},put=(n,o)=>{if(turn&&!o.flat&&!o.fixed)o={...o,turn:turn*(o.face??clamp(3.2/Math.max(3.2,wide(n)*(o.s||1)*(o.base||o.pivot?.45:1))))};const X=X0+o.x;pr.put(n,{...o,x:wx(X),y:(o.level?0:ground(X))+(o.y||0),pivot:o.pivot&&[wx(X0+o.pivot[0]),ground(X0+o.pivot[0]),o.pivot[2]],base:o.base&&[wx(X0+o.base[0]),(o.level?0:ground(X0+o.base[0]))+(o.base[1]||0),o.base[2]],r:k})};
    book.folds[k]({k,put,r:rng(book.seed*10+k),X0,upright,view});presses.push(pr)}
  for(const pr of presses){const t=await pr.print(view==='fold'?4096:4096,async()=>{});tex.push(t);const M=pr.mesh(fibre);scene.add(M);hinge(live[presses.indexOf(pr)],M);if(lift&&live[presses.indexOf(pr)]===Math.floor(fold)+1)pr.open=clamp(1-lift*.62);const Q=[0,1,2,3,4,5].map(()=>q);pr.update(Q)}

  // 鏡頭：把看得到的範圍剛好放進畫面
  const Y=view==='fold'?0:yaw,frame=book.frame(view,{el:tiltTo,yaw,fold,open,upright,FW,FD,wx}),el2=frame.el,dir=V(Math.sin(Y)*Math.cos(el2),Math.sin(el2),Math.cos(Y)*Math.cos(el2)),right=V(Math.cos(Y),0,-Math.sin(Y)),up=V().crossVectors(dir,right),ty=Math.tan(cam.fov*Math.PI/360),tx=ty*w/h;
  let lo=6,hi=300,cX=0,cY=0,mid=frame.pts.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/frame.pts.length);const span=d=>{let ax=0,by=0;cX=mid.dot(right);cY=mid.dot(up);const D=d+mid.dot(dir);for(let it=0;it<14;it++){let l=9,r=-9,t=-9,b=9;for(const p of frame.pts){const z=D-p.dot(dir);if(z<1){return[9,9]}const x=(p.dot(right)-cX)/z/tx,y=(p.dot(up)-cY)/z/ty;l=Math.min(l,x);r=Math.max(r,x);t=Math.max(t,y);b=Math.min(b,y)}cX+=(l+r)/2*tx*d*.8;cY+=(t+b)/2*ty*d*.8;ax=Math.max(r,-l);by=Math.max(t,-b)}return[ax,by]};
  for(let i=0;i<30;i++){const m=(lo+hi)/2,[a,b]=span(m);a<frame.fill[0]&&b<frame.fill[1]?hi=m:lo=m}span(hi);const D=hi+mid.dot(dir);
  cam.position.copy(right).multiplyScalar(cX).addScaledVector(up,cY).addScaledVector(dir,D);cam.up.copy(up);cam.lookAt(cam.position.clone().sub(dir));cam.near=Math.max(1,hi*.25);cam.far=hi*3+60;cam.updateProjectionMatrix();cam.updateMatrixWorld();lens.focus.set(hi,frame.depth||hi*.9);lens.fogD.set(hi*2.4,hi*4);
  for(let i=0;i<samples;i++){const R=i?Math.sqrt((i+.5)/samples)*.95:0,A=i*2.39996;sun.position.copy(base).add(V(Math.cos(A)*R,Math.sin(A)*R*.6,Math.sin(A)*R));renderer.shadowMap.needsUpdate=true;lens.shoot(scene,cam,i);if(i%4===3)await new Promise(r=>setTimeout(r))}
  cv.dataset.ready=q;return{info:{calls:renderer.info.render.calls,atlas:presses.map(p=>[p.W,p.H,Math.round(p.S),p.items.length])},destroy(){lens.dispose();tex.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();cv.remove()}}}
