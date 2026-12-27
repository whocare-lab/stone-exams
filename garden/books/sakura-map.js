// 櫻前線・長地圖：東京 → 京都 → 富士山 → 函館 → 富良野，一折一個地方。
// 遠山、河、海、道路與鐵道都用「從最左邊算起的距離 X」畫成連續曲線，再切成五折，所以會跨過折痕連成一片。
import {V,lerp,clamp,smooth,ramp,rng,blob,curve} from '../paper.js';
import {cloud} from '../print.js';
import base,{CLOUDS,TRUNKS,VIEW,INK,KRAFT,PLACE,drawCloud,drawTrunk,leaf,bg} from './sakura.js';
import T from './sakura-type.js';
import {ground} from '../map.js';

const FW=8.8, FD=5.7, W5=FW*5, flat=(p,q,k,l='indigo')=>{p.fill(q,k,{reg:0});if(p.ghost)p.line(q,l);return p};
const SEA='#5b8a9c', DEEP='#2f5a78';

// ── 跨越全長的曲線 ──
const far=X=>2.55+.75*Math.sin(X*.42+1.2)+.5*Math.sin(X*.97+.4)+.22*Math.sin(X*2.3);
const mid=X=>1.55+.42*Math.sin(X*.6+2.1)+.24*Math.sin(X*1.7+.6);
const low=X=>.72+.2*Math.sin(X*.8+.3)+.09*Math.sin(X*2.6);
const RIVER=[[24.6,-5.8],[24.0,-4.2],[23.6,-2.4],[21.9,-.9],[19.6,.55],[17.2,1.35],[14.8,.7],[12.6,.35],[10.4,1.5],[8.4,2.7],[6.0,2.1],[3.7,2.7],[1.4,3.9],[-1.5,4.6]];
const RIVER2=[[43.2,-5.8],[41.6,-3.6],[39.2,-1.7],[37.0,-.5],[34.6,.75],[32.2,.55],[30.2,1.5],[28.0,2.0]];
const ROAD=[[3.9,4.45],[6.2,4.75],[8.8,4.25],[11.4,3.5],[14.0,4.1],[16.8,4.45],[19.4,3.6],[21.9,3.15],[24.2,3.75],[25.4,3.5],[29.7,3.35],[32.2,3.95],[35.2,4.3],[38.0,3.5],[40.6,3.9],[42.3,3.7]];
const RAIL=[[-1,-1.5],[3,-1.7],[6.5,-1.2],[9.5,-1.75],[13,-1.55],[16.5,-2.5],[20,-3.0],[24,-2.9],[27.4,-2.2],[31,-2.6],[35.5,-1.75],[39,-2.4],[45,-2.2]];
/** 津輕海峽：由後往前穿過第三、四折之間 */
const STRAIT=[[25.0,-5.9],[25.5,-3.6],[24.95,-1.2],[25.6,1.0],[25.2,3.2],[25.9,5.9],[29.4,5.9],[29.8,4.0],[29.0,2.5],[29.9,1.2],[29.2,-.6],[28.3,-2.4],[28.9,-4.2],[28.5,-5.9]];
const STOP=[[3.9,4.45],[12.6,3.7],[21.6,3.2],[31.0,3.6],[40.6,3.9]];
const up=a=>a.map(([x,z])=>[x,-z]);
const sample=(a,n=200)=>curve(a.map(([x,z])=>V(x,0,z)),n);
const LR=sample(RIVER),LR2=sample(RIVER2),LD=sample(ROAD),near=(L,X,z)=>{let m=99;for(const p of L)m=Math.min(m,Math.hypot(p.x-X,p.z-z));return m};
const inSea=(X,z)=>{let c=false;for(let i=0,j=STRAIT.length-1;i<STRAIT.length;j=i++){const[a,b]=STRAIT[i],[d,e]=STRAIT[j];if((b>z)!==(e>z)&&X<(d-a)*(z-b)/(e-b)+a)c=!c}return c||Math.hypot((X+.4)/3.2,(z-5.4)/2.2)<1};
/** 小學生走到的地方：依題數停在各站之間 */
const REACH=[[0,3.9],[8,3.9],[10,8.2],[12.5,12.6],[15,17.6],[19,21.6],[27,31.0],[46,31.0],[53,40.6],[90,41.6]];
const reach=q=>{for(let i=1;i<REACH.length;i++)if(q<=REACH[i][0])return lerp(REACH[i-1][1],REACH[i][1],(q-REACH[i-1][0])/(REACH[i][0]-REACH[i-1][0]));return 41.6};

/** 一折的地圖印刷 */
function map(p,k,{color,q}){const x0=k*FW,x1=x0+FW,all=bg(p,x0-.1,-FD,x1+.1,FD),r=rng(k*17+3),line=(a,n=90)=>p.open(up(a),n);
  p.fill(all,color?KRAFT:'#f5eddc',{reg:0});
  if(color){for(let i=0;i<120;i++){const x=r.in(x0-.6,x1+.6),y=r.in(-FD,FD),b=p.soft(blob(r.in(.5,1.8),r.in(.25,.9),i+k*9,.2).pts(18).map(([a,c])=>[x+a,y+c]));p.c.globalAlpha=.10;p.c.fillStyle=r()<.5?p.ink.gold:p.ink.cream;p.c.fill(b);p.c.globalAlpha=1}
    // 草地：大塊連續的綠，貼著山腳與路邊
    const g=[[2.2,-3.4,2.9,1.5],[6.4,-2.9,2.6,1.6],[7.6,.3,2.0,1.0],[2.9,.3,1.9,.8],[10.6,-3.1,2.7,1.7],[15.0,-2.4,2.8,1.8],[15.6,2.6,1.9,.9],[11.0,5.0,2.4,.7],[20.0,-2.6,2.9,1.6],[22.7,1.4,2.2,1.2],[17.7,3.1,1.5,.8],[21.5,5.0,2.6,.7],[32.2,-2.6,3.0,1.9],[34.4,2.3,1.9,1.0],[31.4,5.0,2.0,.7],[38.4,-3.3,3.6,1.9],[41.8,-.4,2.4,1.7],[37.6,1.7,2.2,1.0],[41.6,5.1,2.4,.7],[36.6,5.1,1.9,.6]];
    g.forEach(([X,z,a,b],i)=>{if(X+a*1.3<x0||X-a*1.3>x1)return;const m=p.soft(blob(a,b,i+60,.10).pts(48).map(([u,v])=>[X+u,-z+v]));p.c.globalAlpha=.82;p.fill(m,i%4===1?'#94a05a':'moss',{reg:0});p.c.globalAlpha=1;p.dots(m,'pine',[X-a*1.3,-z-b*1.3,X+a*1.3,-z+b*1.3],(x,y)=>.55*clamp(.3+(x-X)/a*.4-(y+z)/b*.4),{al:.42,s:.05})});
    for(let i=0;i<150;i++){const x=r.in(x0,x1),y=r.in(-FD,FD);p.line(p.poly([[x-.035,y+.08],[x,y],[x+.035,y+.09]],false),i%3?'moss':'pine',.016,.6)}}
  // 方格、等高線
  for(let x=Math.ceil(x0/2.2)*2.2;x<=x1;x+=2.2)p.line(p.poly([[x,-FD],[x,FD]],false),'indigo',.009,.12);for(let y=-4.4;y<=4.5;y+=2.2)p.line(p.poly([[x0,y],[x1,y]],false),'indigo',.009,.12);
  for(const[X,y,a,b,s]of[[6,4.4,2,1.3,3],[17,-4.4,2.4,1.1,5],[21.5,3.2,3.6,2.0,7],[33,3.4,2.4,1.6,8],[36,-3.9,2.2,1.2,9],[10,-1.9,1.8,1.1,11],[43,2,2.2,1.8,12]])for(let j=2;j<8;j++)p.line(p.soft(blob(a*j*.2,b*j*.2,s,.09).pts(40).map(([u,v])=>[X+u,y+v])),'indigo',.012,.2);
  // 海峽與東京灣
  const seas=[p.soft(STRAIT.map(([x,z])=>[x,-z])),p.circle(-.4,-5.4,3.2,2.2)];for(const s of seas){if(color){p.line(s,'cream',.34);p.fill(s,SEA,{reg:0});p.clip(s,()=>{p.c.globalAlpha=.4;p.fill(p.circle(27.2,0,1.25,6),DEEP,{reg:0});p.fill(p.circle(-.6,-6,2.4,1.5),DEEP,{reg:0});p.c.globalAlpha=1;for(let i=0;i<120;i++){const x=r.in(x0-1,x1+1),y=r.in(-FD,FD),d=r.in(.1,.2);p.line(p.open([[x-d,y],[x-d*.4,y+.05],[x,y],[x+d*.6,y+.05],[x+d,y]],8),'cream',.02,.6)}})}else{p.fill(s,'#e3e2da',{reg:0});p.line(s,'indigo',.022,.45)}}
  // 河
  for(const[R,w]of[[RIVER,1.0],[RIVER2,.84]]){const l=line(R,120);if(color){p.line(l,'cream',w+.18);p.line(l,'indigo',w);p.line(l,SEA,w-.12);p.line(l,'#86a9b0',w*.45,.65);for(const o of[-.28,-.1,.1,.27]){p.c.setLineDash([.45,.28,.16,.4]);p.line(line(R.map(([x,z])=>[x+o*w*.4,z+o*w])),'cream',.024,.72)}p.c.setLineDash([])}else{p.line(l,'#9aa7b4',w+.05,.5);p.line(l,'#e8e4d8',w)}}
  // 湖：富士山腳下，倒映山影
  if(k===2||k===1){const o=p.soft(blob(2.0,.62,91,.07).pts(50).map(([u,v])=>[19.4+u,-.15+v]));if(color){p.line(o,'cream',.2);p.fill(o,SEA,{reg:0});p.clip(o,()=>{p.fill(p.poly([[18.2,.5],[19.6,-.62],[21.0,.5]]),'indigo',{reg:0});p.fill(p.poly([[19.2,-.3],[19.6,-.62],[20.0,-.3],[19.75,-.36],[19.6,-.26],[19.42,-.36]]),'cream',{reg:0});for(let i=0;i<9;i++)p.line(p.poly([[17.6+i*.42,-.5+(i%4)*.26],[18.0+i*.42,-.5+(i%4)*.26]],false),'cream',.02,.6)})}else{p.fill(o,'#e8e4d8',{reg:0});p.line(o,'indigo',.024,.5)}}
  // 鐵道
  {const l=line(RAIL,160);if(color){p.line(l,'cream',.30);p.line(l,'indigo',.20,.85);p.line(l,'cream',.13);p.c.setLineDash([.05,.14]);p.line(l,'indigo',.24,.85);p.c.setLineDash([])}else{p.c.setLineDash([.05,.14]);p.line(l,'indigo',.2,.45);p.c.setLineDash([])}}
  // 路與驛站
  {const l=line(ROAD,160);if(color){p.line(l,'rose',.60,.25);p.line(l,'cream',.52)}p.c.setLineDash([.18,.18]);p.line(l,'indigo',.024,.5);p.c.setLineDash([])}
  for(const[X,z]of STOP){const o=p.circle(X,-z,.62,.52);if(color){p.fill(o,'cream',{reg:0});p.line(o,'rose',.07);p.line(p.circle(X,-z,.48,.40),'rose',.02)}else{p.c.setLineDash([.12,.09]);p.line(o,'indigo',.024,.55);p.c.setLineDash([])}}
  // 上下燙金邊，左右折痕不畫，讓長卷連成一片
  for(const[m,w]of[[.18,.035],[.28,.013]])for(const s of[-1,1])p.line(p.poly([[k?x0-.1:m,s*(FD-m)],[k<4?x1+.1:W5-m,s*(FD-m)]],false),'gold',w,.95);if(!k)for(const[m,w]of[[.18,.035],[.28,.013]])p.line(p.poly([[m,-FD+m],[m,FD-m]],false),'gold',w,.95);if(k===4)for(const[m,w]of[[.18,.035],[.28,.013]])p.line(p.poly([[W5-m,-FD+m],[W5-m,FD-m]],false),'gold',w,.95);
  if(!color){const gh=Object.assign(Object.create(Object.getPrototypeOf(p)),p,{ghost:{paper:'#fbf6ea',line:'#5c6f90'},lw:.03}),at=(x,y,s,f)=>{p.c.save();p.c.translate(x,y);p.c.scale(s,s*.8);f();p.c.restore()};if(k===3){at(x0+5.2,1.7,1.6,()=>VIEW.hakodate[1](gh));at(x0+2.9,1.6,1.1,()=>VIEW.firework[1](gh));p.text(T,'函館',x0+4.6,-1.6,1.0,'#8794a8',.3);p.text(T,'未開拓',x0+4.6,-2.5,.42,'rose',.3)}}}

/** 封底：還闔著的那幾折 */
function back(p,w,d){const all=bg(p,0,-d,w,d);p.fill(all,'#28503f',{reg:0});p.tone(all,'indigo',0,d,0,-d,.35);const c=[w/2,0];for(let i=1;i<10;i++)p.line(p.soft(blob(w*.09*i,d*.17*i,4,.08).pts(50).map(([x,y])=>[c[0]+x,c[1]+y])),'gold',.018,.25);for(const[m,l]of[[.34,.05],[.46,.016]])p.line(bg(p,m,-d+m,w-m,d-m),'gold',l);for(const x of[.34,w-.34])for(const y of[-d+.34,d-.34])p.blossom(x,y,.28,.3,'gold',null,'#28503f');
  p.blossom(c[0],c[1]+.9,1.25,.94,'gold',null,'#28503f');p.line(p.circle(c[0],c[1]+.9,1.75),'gold',.035);p.text(T,'未開拓',c[0],c[1]-2.6,.95,'cream',.4);const r=rng(5);for(let i=0;i<18;i++)p.petal(r.in(.8,w-.8),r.in(-d+.8,d-.8),r.in(.16,.26),r()*6,r.pick(['pink','cream','rose']))}

// ── 新畫稿 ──
function arts(S,k){base.arts(S);const A=(n,b,f,o)=>S.art(n,b,f,o),x0=k*FW,H=FW/2,X=x=>x+x0+H;
  /** 連續長帶的其中一段：畫超出左右邊，折痕處就不會有白邊 */
  const band=(n,h,f)=>A(n,[-H,0,H,h],p=>{p.c.save();p.c.translate(-x0-H,0);f(p,x0-.4,x0+FW+.4);p.c.restore()},{th:.06});
  const hill=(p,f,a,b,col,tone,lines,al=.55)=>{const q=[[a,-.3]];for(let x=a;x<=b+.01;x+=.1)q.push([x,f(x)]);q.push([b,-.3]);const o=p.poly(q);flat(p,o,col);p.tone(o,tone,0,.3,0,3.2,al);p.clip(o,()=>{for(let j=1;j<lines;j++)p.line(p.poly(q.slice(1,-1).map(([x,y])=>[x,y-j*.19]),false),'cream',.014,.28)});return o};
  band('far',4.2,(p,a,b)=>{hill(p,far,a,b,'#5f7a92','cream',10,.35);const o=p.poly([[a,-1],[b,-1],[b,4.2],[a,4.2]]);p.dots(o,'cream',[a,0,b,1.6],(x,y)=>.7*clamp(1-y/1.5),{al:.3,s:.05})});
  band('mid',2.6,(p,a,b)=>{const r=rng(k+20);for(let x=Math.ceil(a/.34)*.34;x<b;x+=.34){const h=.34+.2*Math.abs(Math.sin(x*7.3)),y=mid(x)-.06;flat(p,p.poly([[x-h*.32,y],[x,y+h],[x+h*.32,y]]),'pine')}hill(p,mid,a,b,'pine','indigo',7,.5)});
  band('low',1.7,(p,a,b)=>{for(let x=Math.ceil(a/.52)*.52;x<b;x+=.52){const s=Math.sin(x*5.1);if(s<-.35)continue;const h=.42+.22*s,y=low(x)-.05;flat(p,p.poly([[x-h*.3,y],[x,y+h],[x+h*.3,y]]),'pine')}const o=hill(p,low,a,b,'moss','pine',4,.7);p.clip(o,()=>{for(let i=0;i<140;i++){const x=lerp(a,b,(i*.618)%1),y=(i*.37)%1*.8;p.line(p.poly([[x,y],[x+.04,y+.11]],false),'cream',.012,.3)}})});
  const edge=(a,b,f)=>{const q=[];for(let x=a;x<=b+.01;x+=.05)q.push([x,ground(x)+f(x)]);for(let x=b;x>=a-.01;x-=.05)q.push([x,ground(x)-.04]);return q};
  band('frontA',2.4,(p,a,b)=>{const q=edge(a,b,x=>.26+.26*Math.abs(Math.sin(x*1.9+.7))+.07*Math.sin(x*.7));const o=p.poly(q);flat(p,o,'pine');p.tone(o,'indigo',0,1.4,0,.2,.5)});
  band('frontB',2.2,(p,a,b)=>{const q=edge(a,b,x=>.14+.13*Math.abs(Math.sin(x*3.1))+.03*Math.sin(x));const o=p.poly(q);flat(p,o,'moss');p.tone(o,'pine',0,1.3,0,.2,.6);const K=['pink','cream','pink','rose'];for(let i=Math.ceil(a/.27);i*.27<b;i++)p.blossom(i*.27,ground(i*.27)+.06+.08*Math.abs(Math.sin(i*2.1)),.05+.03*Math.abs(Math.sin(i*1.3)),i,K[(i%4+4)%4],null,'rose')});
  // 繪卷的霞：橫向的雲帶
  for(const[n,L]of[['mistA',[[0,0,3.4],[.7,.26,2.5],[-.9,.5,1.7]]],['mistB',[[0,0,2.7],[-.6,.25,1.9]]]])A(n,[-2.1,-.02,2.1,.86],p=>{const o=new Path2D;for(const[x,y,w]of L){o.moveTo(x-w/2+.15,y+.02);o.arc(x+w/2,y+.17,.15,-Math.PI/2,Math.PI/2);o.arc(x-w/2,y+.17,.15,Math.PI/2,Math.PI*1.5);o.closePath()}p.fill(o,'#fbf3e0',{reg:0});p.tone(o,'gold',0,.8,0,0,.35);for(const[x,y,w]of L)p.line(p.poly([[x-w/2+.05,y+.10],[x+w/2-.3,y+.10]],false),'gold',.018,.7)},{th:.04});
  // 天際線（較長、兩層）
  A('skyline',[-4.2,0,4.2,2.6],p=>{const r=rng(41);for(const[n,hh,ks]of[[15,[1.2,2.5],['#7f93a3','#93a4ab','#6d8496']],[17,[.55,1.5],['indigo','cream','gold','rose','indigo','cream']]]){const w=8.2/n;for(let i=0;i<n;i++){const x=-4.1+i*w,h=r.in(...hh),c=r.pick(ks),o=bg(p,x,0,x+w*r.in(.84,1),h);flat(p,o,c);p.tone(o,'indigo',0,h,0,-.1,.35);if(r()<.35)flat(p,bg(p,x+w*.35,h-.02,x+w*.5,h+.16),c);const f=c==='indigo'?'gold':c==='cream'?'indigo':'cream';if(n===17)for(let a=0;a<3;a++)for(let b=0;b<Math.floor((h-.12)/.15);b++)if(r()<.72)p.fill(bg(p,x+.06+a*.13,.08+b*.15,x+.13+a*.13,.17+b*.15),f,{reg:0});else;else for(let b=0;b<Math.floor(h/.16);b++)p.line(p.poly([[x+.04,b*.16+.08],[x+w*.8,b*.16+.08]],false),'cream',.012,.35)}}},{th:.06});
  // 吊橋
  A('span',[-3.1,0,3.1,2.35],p=>{const t=[-1.75,1.75],cab=x=>{const a=Math.abs(x);return a<1.75?.82+1.32*(a/1.75)**2:lerp(2.14,.66,(a-1.75)/1.3)};for(const x of t){for(const d of[-.12,.12])flat(p,bg(p,x+d-.045,0,x+d+.045,2.2),'cream');for(const y of[.9,1.5,2.05])flat(p,bg(p,x-.15,y,x+.15,y+.07),'cream')}const xs=Array.from({length:62},(_,i)=>-3.05+i*.1);p.line(p.poly(xs.map(x=>[x,cab(x)]),false),'cream',.05);for(let x=-2.9;x<3;x+=.17)p.line(p.poly([[x,.62],[x,cab(x)]],false),'cream',.016,.95);flat(p,bg(p,-3.05,.5,3.05,.66),'rose');p.line(p.poly([[-3.05,.58],[3.05,.58]],false),'cream',.022);for(let i=0;i<7;i++){const x=-2.6+i*.82;flat(p,bg(p,x,.66,x+.2,.76),['gold','cream','indigo'][i%3])}},{th:.05});
  // 大燈籠山門
  A('gate',[-1.5,0,1.5,2.25],p=>{for(const x of[-1.05,-.45,.45,1.05])flat(p,bg(p,x-.09,0,x+.09,1.35),'rose');flat(p,bg(p,-1.2,1.1,1.2,1.3),'rose');const l=p.soft([[-.3,.42],[-.36,.72],[-.3,1.05],[.3,1.05],[.36,.72],[.3,.42]]);flat(p,l,'#c9433f');for(const y of[.55,.68,.81,.94])p.line(p.open([[-.35,y],[0,y-.03],[.35,y]],8),'indigo',.012,.6);flat(p,bg(p,-.22,1.03,.22,1.11),'indigo');flat(p,bg(p,-.22,.37,.22,.44),'indigo');p.blossom(0,.73,.17,.3,'gold',null,'rose');const roof=(y,w,h,t)=>{const q=new Path2D;q.moveTo(-w,y+.1);q.quadraticCurveTo(-w*.6,y,0,y);q.quadraticCurveTo(w*.6,y,w,y+.1);q.quadraticCurveTo(w*.7,y+h*.5,t,y+h);q.lineTo(-t,y+h);q.quadraticCurveTo(-w*.7,y+h*.5,-w,y+.1);flat(p,q,'indigo');p.tone(q,'pine',0,y+h,0,y,.7);p.clip(q,()=>{for(let i=-14;i<15;i++)p.line(p.poly([[i*w*.07,y-.02],[i*t*.07,y+h]],false),'cream',.01,.4)})};roof(1.3,1.45,.34,1.0);flat(p,bg(p,-.85,1.62,.85,1.76),'cream');for(let i=0;i<9;i++)flat(p,bg(p,-.8+i*.19,1.62,-.74+i*.19,1.76),'rose');roof(1.74,1.2,.42,.66)},{th:.07});
  A('yaka',[-.95,0,.95,.72],p=>{flat(p,p.poly([[-.92,.22],[.92,.26],[.66,0],[-.7,0]]),'indigo');flat(p,bg(p,-.6,.22,.58,.46),'cream');for(let i=0;i<6;i++)flat(p,bg(p,-.55+i*.19,.26,-.42+i*.19,.42),'gold');const q=p.poly([[-.72,.45],[.7,.45],[.56,.6],[-.58,.6]]);flat(p,q,'rose');for(let i=0;i<7;i++)flat(p,p.circle(-.6+i*.2,.41,.035,.045),'rose')},{m:.028,th:.045});
  // 舞台造的大殿
  A('hall',[-2.4,0,2.4,3.05],p=>{for(let i=0;i<9;i++){const x=-1.9+i*.475;flat(p,bg(p,x-.045,0,x+.045,1.15),'#7d5a48')}for(const y of[.32,.7])flat(p,bg(p,-2.0,y,2.0,y+.07),'#7d5a48');flat(p,bg(p,-2.25,1.12,2.25,1.26),'#8f6a52');for(let i=0;i<19;i++)p.line(p.poly([[-2.2+i*.245,1.26],[-2.2+i*.245,1.45]],false),'rose',.03);p.line(p.poly([[-2.25,1.45],[2.25,1.45]],false),'rose',.045);flat(p,bg(p,-1.6,1.26,1.6,1.95),'cream');for(let i=0;i<9;i++)flat(p,bg(p,-1.58+i*.385,1.26,-1.51+i*.385,1.95),'rose');for(let i=0;i<4;i++)flat(p,bg(p,-1.42+i*.77,1.3,-1.18+i*.77,1.8),'gold');
    const q=new Path2D;q.moveTo(-2.35,1.98);q.quadraticCurveTo(-1.5,1.86,0,1.86);q.quadraticCurveTo(1.5,1.86,2.35,1.98);q.quadraticCurveTo(1.7,2.3,1.35,2.92);q.quadraticCurveTo(0,2.80,-1.35,2.92);q.quadraticCurveTo(-1.7,2.3,-2.35,1.98);flat(p,q,'#6b4a3e');p.tone(q,'indigo',0,2.9,0,1.8,.6);p.clip(q,()=>{for(let i=-16;i<17;i++)p.line(p.poly([[i*.15,1.85],[i*.088,2.95]],false),'cream',.012,.35)});p.line(p.open([[-1.42,2.99],[0,2.84],[1.42,2.99]],12),'gold',.05)},{th:.07});
  A('machiya',[-2.1,0,2.1,1.15],p=>{const c=['#8f6a52','cream','#7d5a48','#a98262'];for(let i=0;i<4;i++){const x=-2.05+i*1.03;flat(p,bg(p,x,0,x+.99,.72),c[i]);for(let j=0;j<7;j++)p.line(p.poly([[x+.1+j*.07,.06],[x+.1+j*.07,.36]],false),i===1?'#7d5a48':'cream',.02,.8);flat(p,bg(p,x+.64,0,x+.86,.4),['indigo','rose','pine','indigo'][i]);flat(p,bg(p,x+.12,.48,x+.8,.62),'gold');for(let j=1;j<6;j++)p.line(p.poly([[x+.12+j*.113,.48],[x+.12+j*.113,.62]],false),'#7d5a48',.018);const q=p.poly([[x-.06,.7],[x+1.05,.7],[x+.95,1.0],[x+.04,1.0]]);flat(p,q,'indigo');p.tone(q,'pine',0,1,0,.65,.6);p.clip(q,()=>{for(let j=0;j<13;j++)p.line(p.poly([[x+j*.085,.68],[x+.05+j*.075,1.02]],false),'cream',.01,.4)});flat(p,p.circle(x+.55,.42,.05,.07),'rose')}},{th:.06});
  A('grove',[-1.3,0,1.3,2.6],p=>{const r=rng(12);for(let i=0;i<15;i++){const x=-1.15+i*.165,h=r.in(1.7,2.45),b=r.in(-.12,.12),c=i%3?'moss':'#9aa65c';p.line(p.open([[x,0],[x+b*.4,h*.5],[x+b,h]],10),c,.07);for(let y=.25;y<h;y+=.28)p.line(p.poly([[x+b*y/h*.7-.035,y],[x+b*y/h*.7+.035,y]],false),'pine',.016);for(let j=0;j<7;j++){const y=h-j*.13;leaf(p,x+b,y,.26,j%2?.3+j*.08:2.8-j*.08,j%3?'pine':'moss')}}},{m:.028,th:.05});
  // 列車、纜車、渡輪、倉庫
  A('train',[-2.7,0,2.7,.72],p=>{const b=p.soft([[-2.66,.10],[-2.6,.24],[-2.1,.52],[-1.7,.60],[2.55,.60],[2.64,.5],[2.64,.12],[2.5,.07],[-2.5,.07]]);flat(p,b,'cream');p.clip(b,()=>{flat(p,bg(p,-2.7,.20,2.7,.29),'indigo');flat(p,bg(p,-2.7,.14,2.7,.17),'rose')});flat(p,p.poly([[-2.28,.40],[-2.02,.51],[-1.84,.51],[-1.84,.40]]),'indigo');for(let i=0;i<18;i++)flat(p,bg(p,-1.62+i*.235,.38,-1.48+i*.235,.49),'indigo');for(const x of[-.35,1.15])p.line(p.poly([[x,.08],[x,.60]],false),'indigo',.016,.6);p.tone(b,'indigo',0,.35,0,0,.3)},{m:.03,th:.06});
  A('ropeway',[-2.6,0,2.6,2.7],p=>{p.line(p.open([[-2.5,2.6],[-.8,1.62],[1.0,.95],[2.5,.62]],20),'indigo',.034);for(const[x,y]of[[-1.55,2.04],[.35,1.2]]){p.line(p.poly([[x,y],[x,y-.16]],false),'indigo',.022);const c=p.soft([[x-.26,y-.2],[x-.26,y-.48],[x-.18,y-.54],[x+.18,y-.54],[x+.26,y-.48],[x+.26,y-.2],[x+.2,y-.16],[x-.2,y-.16]]);flat(p,c,'gold');flat(p,bg(p,x-.2,y-.36,x+.2,y-.22),'indigo')}flat(p,bg(p,2.34,0,2.56,.62),'cream');flat(p,bg(p,2.25,.58,2.6,.68),'rose')},{m:.026,th:.035});
  A('ferry',[-1.35,0,1.35,1.25],p=>{flat(p,p.poly([[-1.3,.42],[1.25,.42],[1.0,0],[-1.05,0]]),'indigo');p.line(p.poly([[-1.22,.31],[1.2,.31]],false),'rose',.06);flat(p,bg(p,-1.0,.42,.95,.64),'cream');flat(p,bg(p,-.75,.64,.65,.83),'cream');for(let i=0;i<9;i++)flat(p,p.circle(-.86+i*.2,.53,.045),'indigo');for(let i=0;i<6;i++)flat(p,bg(p,-.66+i*.21,.69,-.54+i*.21,.78),'gold');flat(p,p.poly([[.0,.83],[.34,.83],[.30,1.16],[.04,1.16]]),'rose');flat(p,bg(p,.03,1.06,.31,1.17),'indigo');p.line(p.poly([[-.55,.83],[-.55,1.15]],false),'indigo',.025);flat(p,p.poly([[-.55,1.15],[-.27,1.07],[-.55,.99]]),'gold');p.line(p.open([[-1.3,.03],[-.6,.09],[.1,.02],[.7,.09],[1.25,.03]],16),'cream',.06)},{m:.03,th:.05});
  A('ware',[-2.6,0,2.6,1.35],p=>{for(let i=0;i<5;i++){const x=-2.55+i*1.03,o=p.poly([[x,0],[x+.98,0],[x+.98,.78],[x+.49,1.24],[x,.78]]);flat(p,o,i%2?'#a34a43':'rose');p.tone(o,'indigo',0,.9,0,-.1,.4);p.clip(o,()=>{for(let y=.08;y<1.2;y+=.1)p.line(p.poly([[x,y],[x+1,y]],false),'cream',.008,.35)});p.line(p.poly([[x-.03,.76],[x+.49,1.27],[x+1.01,.76]],false),'indigo',.07);flat(p,bg(p,x+.33,0,x+.65,.42),'indigo');for(const d of[.12,.72])flat(p,bg(p,x+d,.18,x+d+.14,.42),'gold');flat(p,p.circle(x+.49,.82,.10),'gold');p.line(p.circle(x+.49,.82,.10),'indigo',.018)}},{th:.06});
  A('boatS',[-.55,0,.55,.85],p=>{flat(p,p.poly([[-.5,.22],[.52,.26],[.34,0],[-.36,0]]),'rose');flat(p,p.poly([[.02,.28],[.02,.82],[-.38,.3]]),'cream');flat(p,p.poly([[.08,.3],[.08,.72],[.36,.32]]),'gold');p.line(p.poly([[.05,.2],[.05,.84]],false),'indigo',.024)},{m:.026,th:.04});
  // 花田：三層滾動的彩色丘陵
  if(k===4){const F=[['fieldC',2.7,x=>1.9+.42*Math.sin(x*.75+.4)*smooth(ramp(x,35.4,38)),['pine','moss','#8f86b5','pink','moss','gold']],['fieldB',2.1,x=>1.28+.32*Math.sin(x*.95+2.2),['#6d6aa0','cream','rose','gold','pine','pink','#8f86b5']],['fieldA',1.5,x=>.78+.24*Math.sin(x*1.15+.8),['rose','#8f86b5','cream','pink','gold','moss','#6d6aa0','rose']]];
    for(let[n,h,f0,cs]of F){const f=x=>f0(x)*(.55+.45*smooth(ramp(x,35.2,37.4)))+ground(x);h+=1.1;band(n,h,(p,a,b)=>{const q=[[a,-.3]];for(let x=a;x<=b+.01;x+=.1)q.push([x,f(x)]);q.push([b,-.3]);const o=p.poly(q);flat(p,o,cs[0]);p.clip(o,()=>{const vx=40.2,N=26;for(let i=-N;i<N;i++){const u=i/N,w=.5/N;const s=p.poly([[vx+(u-w)*17,-.3],[vx+(u+w)*17,-.3],[vx+(u+w)*7.5,h],[vx+(u-w)*7.5,h]]);p.fill(s,cs[((i%cs.length)+cs.length)%cs.length],{reg:0});for(let j=0;j<9;j++){const y=j/9*h,X1=vx+u*lerp(17,7.5,j/9);p.fill(p.circle(X1,y,.05,.03),'cream',{reg:0})}}});p.tone(o,'pine',0,h*.5,0,-.2,.5);p.tone(o,'cream',0,h*.5,0,h,.25)})}
    A('barn',[-.95,0,.95,1.5],p=>{flat(p,p.poly([[-.6,0],[.6,0],[.6,.72],[.32,1.12],[-.32,1.12],[-.6,.72]]),'rose');p.line(p.poly([[-.68,.70],[-.36,1.16],[.36,1.16],[.68,.70]],false),'indigo',.1);flat(p,bg(p,-.24,0,.24,.5),'cream');p.line(p.poly([[-.24,0],[.24,.5]],false),'rose',.035).line(p.poly([[.24,0],[-.24,.5]],false),'rose',.035);flat(p,bg(p,-.11,.7,.11,.9),'cream');flat(p,bg(p,.66,0,.92,.95),'cream');flat(p,p.poly([[.62,.95],[.79,1.25],[.96,.95]]),'indigo')},{th:.06});
    A('poplars',[-.75,0,.75,2.05],p=>{for(const[x,h]of[[-.5,1.5],[-.16,1.95],[.2,1.7],[.54,1.35]]){p.line(p.poly([[x,0],[x,.4]],false),'#7d5a48',.05);const o=p.circle(x,h*.55,.17,h*.44);flat(p,o,'pine');p.tone(o,'moss',x-.1,h,x+.12,.2,.8);p.line(o,'cream',.01,.3)}},{m:.03,th:.05})}
  A('tower2',[-1.05,0,1.05,4.6],p=>{const hw=y=>.06+.86*Math.pow(clamp(1-y/3.8),2.25),seg=(a,b)=>{const q=[];for(let i=0;i<=8;i++){const y=lerp(a,b,i/8);q.push([-hw(y),y])}for(let i=8;i>=0;i--){const y=lerp(a,b,i/8);q.push([hw(y),y])}return p.poly(q)};
      for(const[a,b,c,n]of[[0,.7,'rose',2],[.7,1.3,'rose',2],[1.3,1.72,'cream',2],[1.95,2.3,'rose',1],[2.3,2.66,'cream',1],[2.66,2.95,'rose',1],[3.12,3.42,'cream',1],[3.42,3.8,'rose',1]]){const s=seg(a,b),l=c==='rose'?'cream':'rose';flat(p,s,c);p.line(s,l,.02,.9);for(let i=0;i<n;i++){const y=lerp(a,b,i/n),z=lerp(a,b,(i+1)/n),m=(y+z)/2;p.line(p.poly([[-hw(y),y],[0,m],[hw(y),y]],false),l,.02,.85).line(p.poly([[-hw(z),z],[0,m],[hw(z),z]],false),l,.02,.85).line(p.poly([[-hw(z),z],[hw(z),z]],false),l,.02,.85)}}
      const arch=new Path2D;arch.ellipse(0,0,.52,.52,0,0,Math.PI);arch.closePath();flat(p,arch,'indigo');p.line(arch,'cream',.03);for(const[y,w,h]of[[1.7,.38,.27],[2.94,.18,.19]]){flat(p,bg(p,-w,y,w,y+h),'cream');flat(p,bg(p,-w+.04,y+h*.32,w-.04,y+h*.74),'indigo');p.line(bg(p,-w,y,w,y+h),'rose',.02)}flat(p,bg(p,-.05,3.8,.05,4.15),'cream');flat(p,bg(p,-.035,4.15,.035,4.55),'rose')},{th:.07});
  // 樹牌：直式小木牌。上古神樹的牌子加上屋簷，樹幹另繫注連繩與紙垂
  [...PLACE.map(a=>a[0]).slice(0,4),'上古神樹'].forEach((n,i)=>{const god=i===4,s=god?.36:.27,h=n.length*s+.2,w=s+.2;A('tag'+i,[-w/2-.14,0,w/2+.14,h+.62],p=>{flat(p,bg(p,-.035,0,.035,.4),'gold');const o=bg(p,-w/2,.3,w/2,.3+h);flat(p,o,god?'rose':'cream');p.line(bg(p,-w/2+.045,.345,w/2-.045,.255+h),god?'gold':['rose','pine','indigo','pine'][i],.018);[...n].forEach((c,j)=>p.text(T,c,0,.3+h-.1-s*(j+1)+s*.12,s*.92,god?'cream':'indigo'));if(god){const q=p.poly([[-w/2-.12,.3+h],[0,.3+h+.24],[w/2+.12,.3+h],[w/2+.06,.24+h],[0,.46+h],[-w/2-.06,.24+h]]);flat(p,q,'indigo')}},{m:.03,th:.05})});
  A('rope',[-.78,-.62,.78,.24],p=>{const c=x=>.10-.13*(1-(x/.74)**2);for(let i=0;i<4;i++){const x=-.48+i*.32,y=c(x)-.04,z=p.poly([[x-.05,y],[x+.09,y],[x+.09,y-.14],[x+.02,y-.14],[x+.13,y-.30],[x+.05,y-.30],[x+.15,y-.50],[x-.05,y-.26],[x+.03,y-.26],[x-.08,y-.12],[x-.02,y-.12]]);flat(p,z,'#fffaf0');p.line(z,'indigo',.008,.35)}const X=Array.from({length:41},(_,i)=>-.74+i*.037);p.line(p.poly(X.map(x=>[x,c(x)]),false),'gold',.19);for(let i=0;i<15;i++){const x=-.70+i*.1;p.line(p.poly([[x-.05,c(x)-.08],[x+.05,c(x)+.08]],false),'cream',.022,.8)}for(let i=0;i<3;i++){const x=-.32+i*.32;for(const d of[-.03,0,.03])p.line(p.poly([[x+d*.5,c(x)-.08],[x+d*1.6,c(x)-.27]],false),'gold',.026)}},{m:.026,th:.05});
  // 木牌：地名
  PLACE.forEach(([tree,en,zh],i)=>{const w=Math.max(1.75,zh.length*.52+.75),h=1.08;A('plate'+i,[-w/2-.12,0,w/2+.12,2.35],p=>{for(const x of[-w*.3,w*.3])flat(p,bg(p,x-.04,0,x+.04,1.4),'gold');const y=1.2,o=p.poly([[-w/2-.1,y],[w/2+.1,y],[w/2,y+h/2],[w/2+.1,y+h],[-w/2-.1,y+h],[-w/2,y+h/2]]),c=['rose','pine','indigo','pine','rose'][i];flat(p,o,'cream');for(const Y of[y+.07,y+h-.07])p.line(p.poly([[-w/2,Y],[w/2,Y]],false),c,.04);p.text(T,zh,0,y+.46,.52,'indigo',.08);p.text(T,en,0,y+.17,.175,c,.14)},{th:.05})});
}

// ── 擺放 ──
const DYE=[[0,10],[10,15],[15,90],[20,45],[45,75]], RISE=[5,13,20,30,60], FULL=[10,15,90,45,75];
/** 每一折共用的工具與長帶 */
function stage(c){const{k,put,r,X0}=c,t={
    s(n,x,z,o={}){put(n,{x,y:-.005,z,...o});if(o.tab!==0)put('tab'+(o.tab||'S'),{x,y:.01,z:z+.08*(o.s||1),flat:true,s:Math.min(1.6,o.s||1),b:o.b});return t},
    /** 一棵大樹 */
    tree(x,z,trunk,parts,sc,o={}){const pv=[x,0,z];put('t-'+trunk,{x,y:-.005,z,s:sc,tilt:-.05,pivot:pv,...o});put(trunk==='mini'?'tabS':'tabL',{x,y:.01,z:z+.1,flat:true,s:trunk==='mini'?1:sc,...o});for(const[n,dx,dy,dz,q={}]of parts){put(n,{x:x+dx*sc,y:dy*sc,z:z+dz*sc,s:sc,tilt:-.05,base:pv,...o,...q});const C=CLOUDS[n];if(!C||C[0]<1.4)continue;const g=cloud(C[0],C[1],C[2]),R=rng(C[2]+5+k);g.C.forEach(([a,b,e])=>{if(R()<.66||b<C[1]*.3)return;const A=Math.atan2(b-C[1]*.42,a)+R.in(-.3,.3);put('bloom'+(C[3]==='pink'?1:0),{x:x+(dx+a+Math.cos(A)*e*.78)*sc,y:(dy+b+Math.sin(A)*e*.78)*sc,z:z+dz*sc+.14,s:R.in(.9,1.3)*Math.sqrt(sc),tilt:R.in(-.5,.15),ry:R.in(-.45,.45),rz:R()*6,base:pv,...o,...q})})}return t},
    small(x,z,cl,s=1,o={}){return t.tree(x,z,'mini',[[cl,0,.6,.09]],s,o)},
    hang(n,x,y,z,o={}){const b=[x,0,z];put('stick',{x,y:-.02,z,sy:y,tilt:0,...o,s:1,base:b});put(n,{x,y,z:z+.05,...o,base:b});return t},
    /** 花草隨機撒：避開水、路、鐵道與已經有東西的地方 */
    flora(list,n,keep,[b0,b1],late=0){const P=[];let g=0;while(P.length<n&&g++<n*40){const x=r.in(-FW/2+.3,FW/2-.3),z=r.in(-2.6,5.0),X=X0+x;if(near(LD,X,z)<.55||near(LR,X,z)<.75||near(LR2,X,z)<.68||inSea(X,z)||Math.hypot((X-19.4)/2.3,(z-.15)/.9)<1)continue;if(keep.some(([a,b,c,d=c])=>((x-a)/c)**2+((z-b)/d)**2<1)||P.some(p=>Math.hypot(p[0]-x,p[1]-z)<.42))continue;P.push([x,z]);const i=P.length;t.s(r.pick(list),x,z,{b:late&&i%3===0?r.in(b1,late):r.in(b0,b1),w:.8,s:r.in(1.0,1.3),flip:r()<.5})}return t}};
  // 長帶：後方三層山、前方兩層花草
  const Z=[['far',-5.45],['mid',-5.15],['low',-4.8]];for(const[n,z]of Z)put(n,{x:0,y:-.1,z,level:true,tilt:0,fixed:true});
  put('frontA',{x:0,y:0,z:5.22,tilt:0,level:true,fixed:true});put('frontB',{x:0,y:0,z:5.42,tilt:0,level:true,fixed:true});
  put('plate'+[0,1,4,2,3][k],{x:[1.75,-3.1,-3.1,.15,-1.7][k],y:-.005,z:[5.0,4.75,4.75,4.75,4.75][k],s:1.02,tilt:-.03});for(const d of[-.5,.5])put('tabS',{x:[1.75,-3.1,-3.1,.15,-1.7][k]+d,y:.01,z:[5.08,4.85,4.85,4.85,4.85][k],flat:true});
  // 桌面上零星的花瓣
  for(let i=0;i<16;i++)put('petal'+i%3,{x:r.in(-FW/2,FW/2),y:-.405,z:i%4?r.in(6.9,13):r.in(-9,-6.6),flat:true,level:true,ry:r()*6,s:r.in(1.2,2.1),b:r.in(5,19)});
  return t}
/** 道路上的金線：走到哪縫到哪 */
function thread(c){const L=LD;let run=0,next=.2;for(let i=1;i<L.length;i++){run+=L[i].distanceTo(L[i-1]);if(run<next)continue;next+=.40;const X=L[i].x;if(X<c.X0-FW/2||X>=c.X0+FW/2)continue;let b=90;for(let q=0;q<=90;q+=.5)if(reach(q)>=X){b=q;break}const d=V().subVectors(L[i],L[i-1]);c.put('stitch',{x:X-c.X0,y:.012,z:L[i].z,flat:true,s:1.5,ry:Math.atan2(-d.z,d.x),b})}}
function kid(c,q){const X=reach(q);if(X<c.X0-FW/2||X>=c.X0+FW/2)return;const p=LD.reduce((a,b)=>Math.abs(b.x-X)<Math.abs(a.x-X)?b:a);c.put('kid',{x:X-c.X0,y:0,z:p.z+.12,s:1.55,tilt:-.05});c.put('tabS',{x:X-c.X0,y:.012,z:p.z+.25,flat:true})}
const petals=(c,n,b)=>{for(let i=0;i<n;i++){const x=c.r.in(-FW/2+.2,FW/2-.2),z=c.r.in(-2.5,5.0);c.put('petal'+[0,0,1,2][i%4],{x,y:.014,z,flat:true,ry:c.r()*6,s:c.r.in(.9,1.5),b:c.r.in(...b)})}for(const L of[LR,LR2])for(const p of L){if(Math.abs(p.x-c.X0)>FW/2||c.r()<.35)continue;c.put('petal'+(c.r()*3|0),{x:p.x-c.X0+c.r.in(-.3,.3),y:.016,z:p.z+c.r.in(-.3,.3),flat:true,ry:c.r()*6,s:c.r.in(.9,1.5),b:c.r.in(...b)})}};
const FLORA=['daisy0','daisy1','phlox0','phlox1','phlox2','bun','bun','grass0','grass1','tulip0','tulip1','tulip2','forget0','forget1','stoneB','stoneA'];

let NOW=20;
const folds=[
 c=>{const t=stage(c),f=1; // 東京
  t.s('skyline',-.2,-4.35,{s:1.12,tab:0}).s('mistA',-2.7,-4.1,{s:1.15,tab:0,y:1.0}).s('mistB',3.3,-4.05,{s:1.1,tab:0,y:1.5});
  t.s('tower2',1.55,-3.0,{s:1.42,tab:'L'}).s('mistB',.6,-2.75,{s:.95,tab:0,y:.55});
  t.s('gate',-2.45,-2.35,{s:1.18,tab:'L'});
  t.tree(-.75,-.35,'somei',[['someiBack',0,1.42,-.2],['someiL',-.68,1.28,-.09],['someiR',.72,1.42,.12],['someiTop',0,2.05,.24]],1.5);t.s('tag0',.55,.2,{s:1.1});
  t.tree(3.35,-.95,'somei',[['someiBack',0,1.42,-.2],['someiL',-.68,1.28,-.09],['someiR',.72,1.42,.12]],1.08);
  t.s('span',-1.95,3.15,{s:.76,tab:0,face:.35});
  for(const[x,z,n,s]of[[-3.7,-.75,'miniA',1.5],[-2.75,.25,'miniB',1.35],[1.85,.95,'miniB',1.4],[2.35,1.15,'miniA',1.35],[3.75,1.05,'miniB',1.25],[-3.75,-3.1,'miniB',1.3],[3.9,-2.6,'miniA',1.35],[3.6,4.95,'miniA',1.15]])t.small(x,z,n,s);
  t.s('yaka',.9,2.05,{s:1.12,tab:0}).s('boatS',-3.55,4.55,{s:.95,tab:0}).s('yaka',2.9,2.55,{s:.85,tab:0,flip:true});
  t.s('bench',-1.7,.95,{s:1.3,ry:-.1,tab:'M'}).s('bench',.35,1.05,{s:1.15,tab:'M'}).s('lantern',-3.2,-1.35,{s:1.05}).s('lantern',-1.45,-1.6,{s:.95});
  t.flora(FLORA,34,[[-.75,-.3,1.0,.6],[3.3,-.9,.8,.5],[1.5,-2.9,1.4,.6],[-2.45,-2.3,1.7,.6],[-2.5,3.1,3,.8]],[1,10],88);petals(c,34,[4,18]);
  t.hang('sky0',-3.4,5.3,-5.3,{s:1.5}).hang('crane',.0,5.6,-5.2,{s:1.5,b:8});thread(c);kid(c,NOW)},
 c=>{const t=stage(c); // 京都
  t.s('hall',-2.35,-3.6,{s:1.3,tab:'L'}).s('mistA',-.6,-3.15,{s:1.1,tab:0,y:.35}).s('mistB',-3.5,-4.4,{s:1.2,tab:0,y:2.7});
  t.s('pagoda',2.55,-3.2,{s:1.62,tab:'L'}).s('mistB',3.5,-2.9,{s:1.0,tab:0,y:.7});
  t.s('grove',.35,-4.1,{s:1.35,tab:'L'}).s('grove',4.0,-4.2,{s:1.15,tab:'M'}).s('machiya',-2.5,-1.0,{s:1.18,tab:'L'});
  const P=[['weepBack',0,1.62,-.2],['weepFront',-.05,1.82,.16]];for(let i=0;i<13;i++){const u=i/12*2-1;P.push(['strip'+[1,2,4,3,0][i%5],u*1.16,1.98-.24*u*u,i%2?-.1:-.28])}for(let i=0;i<8;i++){const u=i/7*2-1;if(Math.abs(u)<.2)continue;P.push(['strip'+[2,3,2,0,3][i%5],u*1.0,2.04-.16*u*u,.26+(i%2)*.09])}
  t.tree(.75,-1.0,'weep',P,1.5);t.s('tag1',-.55,-.35,{s:1.1});t.tree(3.55,2.55,'weep',P.slice(0,11),.92);
  for(let i=0;i<6;i++)t.s('torii',3.55-i*.13,1.35-i*.62,{s:1.0-i*.07,tab:i?0:'M'});
  t.s('bridge',-1.55,1.25,{s:1.5,tab:0}).s('bridge',-1.5,1.72,{s:1.5,tab:0});
  for(const[x,z,n,s]of[[-3.85,-2.3,'miniC',1.45],[-.55,-2.35,'miniC',1.3],[1.95,-1.7,'miniB',1.3],[-3.85,.55,'miniB',1.35],[2.3,.75,'miniC',1.4],[-.6,2.55,'miniB',1.3],[1.35,2.45,'miniC',1.2],[-3.8,2.45,'miniB',1.2],[3.95,4.9,'miniC',1.1]])t.small(x,z,n,s);
  t.s('lantern',2.35,1.85,{s:1.1}).s('lantern',-.15,.0,{s:1.0}).s('lantern',-3.4,.0,{s:.95}).s('bench',.35,2.95,{s:1.2,tab:'M'}).s('yaka',2.0,.35,{s:.8,tab:0});
  t.flora(FLORA,34,[[.75,-.9,1.1,.6],[3.5,2.5,.7,.5],[2.5,-3.1,1.4,.6],[3.3,.0,.9,1.8],[-1.5,1.4,1.6,.7],[-2.5,-.9,2.5,.5]],[11,15],88);petals(c,34,[12,19]);
  t.hang('sky1',-1.2,6.0,-5.3,{s:1.4}).hang('crane',3.0,6.6,-5.2,{s:1.4,b:14,flip:true});thread(c);kid(c,NOW)},
 c=>{const t=stage(c); // 富士山
  c.put('fuji',{x:-.9,y:.1,z:-5.3,s:1.9,level:true,tilt:0,face:.6});c.put('sun',{x:3.2,y:5.3,z:-5.62,s:1.2,level:true,tilt:0,face:1});
  t.s('mistA',-3.0,-5.0,{s:1.5,tab:0,y:1.75}).s('mistA',2.9,-5.0,{s:1.45,tab:0,y:2.2,flip:true}).s('mistB',.4,-4.7,{s:1.4,tab:0,y:1.15});
  t.s('train',-1.05,-2.98,{s:1.32,tab:0});
  const O=[['oldBack',.05,2.5,-.42],['oldL',-1.36,2.1,-.2],['oldR',1.42,2.25,-.1],['oldTop',.12,3.38,.2],['oldLow',.8,1.88,.36]];if(NOW>50)O.push(['oldFar',-2.25,2.95,-.5],['oldLow2',-1.05,1.72,.3]);if(NOW>80)O.push(['oldFarR',2.3,3.05,-.52],['oldCrown',.35,4.35,-.12]);
  t.tree(1.6,-.45,'old',O,1.3);c.put('rope',{x:1.62,y:1.18,z:-.22,s:.80,tilt:-.05,base:[1.6,0,-.45]});t.s('tag4',.15,.35,{s:1.2,tab:'M'});
  t.s('torii',-2.35,.55,{s:1.45,tab:0}).s('lantern',-.95,1.5,{s:1.15}).s('lantern',2.6,.75,{s:1.25});
  for(const[x,z,n,s,b]of[[-3.85,-1.55,'miniB',1.45,17],[-3.6,1.95,'miniA',1.4,18],[3.7,-1.3,'miniB',1.4,26],[3.75,1.6,'miniA',1.3,18.5],[-1.9,2.35,'miniB',1.25,52],[2.9,2.35,'miniB',1.2,18],[-3.9,-2.5,'miniC',1.3,62],[.8,4.95,'miniA',1.1,70]])t.small(x,z,n,s,{b});
  for(const[x,z]of[[-1.7,-1.9],[-.9,-2.05],[2.7,-2.25],[3.5,-2.3],[-2.5,-1.85]])t.s('bun',x,z,{s:1.35,b:16.5});
  t.s('boatS',-1.35,-.35,{s:.95,tab:0,b:17}).s('boatS',-3.15,-.25,{s:.8,tab:0,flip:true,b:40}).s('bench',-1.0,2.55,{s:1.25,tab:'M',b:18});
  t.flora(FLORA,38,[[1.6,-.3,1.4,.7],[-2.35,.6,1.4,.5]],[16,20],88);petals(c,46,[16,20]);
  t.hang('sky0',-3.7,5.0,-5.2,{s:1.3}).hang('crane',-2.6,6.7,-5.1,{s:1.5,b:18}).hang('craneGold',1.9,7.0,-5.1,{s:1.45,b:19}).hang('crane',2.9,6.0,-5.1,{s:1.2,b:80,flip:true});thread(c);kid(c,NOW)},
 c=>{const t=stage(c); // 函館
  c.put('hakodate',{x:1.55,y:-.05,z:-4.55,s:2.05,level:true,tilt:0,face:.4});t.s('mistB',3.6,-4.3,{s:1.0,tab:0,y:2.4}).s('mistB',-.6,-4.3,{s:1.15,tab:0,y:.9});
  t.s('ropeway',2.0,-3.75,{s:1.1,tab:0}).s('ware',1.45,-1.65,{s:1.18,tab:'L'});
  for(const[n,x,y,s]of[['firework',-3.1,4.6,1.55],['fwB',-.9,5.9,1.85],['firework',1.35,5.1,1.35],['fwB',3.35,6.0,1.6],['firework',-2.05,6.75,1.1],['fwB',2.3,7.1,1.15]])t.hang(n,x,y,-5.35,{s});
  t.tree(3.05,.0,'somei',[['yamaBack',0,1.42,-.2],['yamaL',-.6,1.28,-.09],['yamaR',.66,1.4,.1],['yamaTop',0,2.0,.2]],1.3);t.s('tag2',2.05,.65,{s:1.1});t.tree(-.05,-.55,'somei',[['yamaBack',0,1.42,-.2],['yamaL',-.6,1.28,-.09],['yamaR',.66,1.4,.1]],.95);
  c.put('fort',{x:1.35,y:.012,z:2.3,flat:true,s:1.55});t.s('tram',-.35,2.55,{s:1.35,tab:'M'}).s('ferry',-3.0,2.35,{s:1.15,tab:0}).s('boatS',-2.6,-.9,{s:1.05,tab:0}).s('boatS',-3.35,-2.9,{s:.85,tab:0,flip:true}).s('boatS',-3.2,4.6,{s:.95,tab:0});
  for(const[x,z,n,s]of[[4.0,-1.6,'miniD',1.35],[2.5,1.35,'miniD',1.2],[.1,1.45,'miniA',1.2],[-.55,-2.6,'miniD',1.3],[3.9,2.1,'miniA',1.25],[3.3,4.9,'miniD',1.1]])t.small(x,z,n,s);
  t.s('lantern',.75,-.45,{s:1.1}).s('lantern',1.75,.05,{s:1.0});t.flora([...FLORA,'fern0','fern1','fern0','stoneA'],32,[[3.05,.1,1.0,.6],[0,-.5,.7,.4],[1.35,2.3,1.6,1.2],[1.5,-1.5,3.0,.6],[-.35,2.6,.9,.4],[.15,4.7,1.4,.4]],[22,44],88);petals(c,32,[30,89]);
  thread(c);kid(c,NOW)},
 c=>{const t=stage(c); // 富良野
  t.s('fieldC',0,-4.35,{tab:0,level:true,y:-.05,tilt:0,fixed:true}).s('fieldB',0,-3.55,{tab:0,level:true,y:-.05,tilt:0,fixed:true}).s('fieldA',0,-2.75,{tab:0,level:true,y:0,tilt:0,fixed:true});
  t.s('barn',1.5,-4.45,{s:1.3,tab:0,y:1.5}).s('poplars',3.55,-4.0,{s:1.15,tab:0,y:.9}).s('poplars',-2.6,-4.0,{s:1.0,tab:0,y:1.0}).s('mistA',-1.0,-5.0,{s:1.2,tab:0,y:1.5}).s('mistB',3.4,-5.0,{s:1.1,tab:0,y:1.95});
  t.tree(-1.55,-.35,'somei',[['yaeBack',0,1.42,-.2],['yaeL',-.62,1.28,-.09],['yaeR',.68,1.4,.1],['yaeTop',0,2.02,.2]],1.48);t.s('tag3',-2.55,.25,{s:1.1});t.tree(3.3,.25,'somei',[['yaeBack',0,1.42,-.2],['yaeL',-.62,1.28,-.09],['yaeR',.68,1.4,.1]],1.1);
  for(let i=0;i<5;i++)for(const x of[.35+i*.08,2.45+i*.05])t.s('row'+(i*3+ (x>2?1:0))%4,x+.3,-1.75+i*.42,{s:1.08,tab:0});
  for(const[x,z,n,s]of[[-3.85,-1.0,'miniE',1.4],[-3.5,1.7,'miniE',1.3],[1.15,1.65,'miniE',1.35],[4.0,1.9,'miniB',1.25],[-.2,1.55,'miniB',1.2],[2.6,4.95,'miniE',1.1]])t.small(x,z,n,s);
  for(const[x,z,s,f]of[[-2.75,1.35,1.4],[-1.65,1.9,1.25,1],[2.2,2.2,1.35,1],[.35,2.5,1.15]])t.s('cow',x,z,{s,flip:f,tab:'M'});for(const[x,z]of[[3.0,1.7],[3.55,2.55],[-.75,2.35],[-3.3,2.7]])t.s('hay',x,z,{s:1.35});
  for(let i=0;i<7;i++)t.s('tulip'+i%3,.1+i*.62,4.95+(i%2)*.12,{s:1.2,tab:0});
  t.flora(['tulip0','tulip1','tulip2','tulip0','daisy0','daisy1','bun','grass0','phlox1','phlox2','forget0'],38,[[-1.55,-.3,1.1,.6],[3.3,.3,.8,.5],[1.8,-.9,2.4,1.1]],[46,75],88);petals(c,34,[60,89]);
  t.hang('sky1',-3.2,5.2,-5.3,{s:1.4}).hang('sky0',2.4,5.6,-5.3,{s:1.5}).hang('crane',-.6,6.0,-5.2,{s:1.5}).hang('craneGold',4.0,5.2,-5.2,{s:1.3}).hang('crane',1.0,5.1,-5.2,{s:1.1,flip:true});thread(c);kid(c,NOW)}];

export default {
  name:'櫻前線',seed:20,ink:INK,arts,map,back,folds,lid:.17,lean:[.42,.16],turn:(v,yaw)=>v==='all'?yaw*.85:0,now(q){NOW=q},
  mood:{fog:'#14283b',table:'#22384f',cover:'#28503f',gold:INK.gold,lamp:{color:'#ffe6c4',power:4.6,from:[-13,17,12]},sky:'#c9d2e6',bounce:'#a08d80',skyPower:1.5,grade:[1.0,1.0,.55]},
  fov:(v,u)=>v==='fold'?24:26,
  /** 構圖：要放進畫面的點、俯角、留白 */
  frame(view,{yaw,fold,open,upright,wx,el:E}){const H=[6.9,7.2,7.6,8.2,6.9];if(view==='fold'){const f0=Math.floor(fold),HH=lerp(H[f0],H[Math.min(4,f0+1)],fold-f0)*(upright?1.2:1),c=fold*FW+FW/2,a=wx(c-FW*.5),b=wx(c+FW*.5);return{el:.92,fill:[1.0,.97],pts:[V(a,0,FD),V(b,0,FD),V(a,0,-FD),V(b,0,-FD),V(wx(c)-2,HH,-5.3),V(wx(c)+2,HH,-5.3)]}}
    const e=Math.min(5,open+1)*FW+.45,p=[];for(let k=0;k<Math.min(5,open+1);k++){const h=k<open?H[k]:2.4;p.push(V(wx(k*FW+1.5),h,-5.3),V(wx(k*FW+FW-1.5),h,-5.3))}p.push(V(wx(upright?-1.2:.2),upright?7.2:6.2,-5.3));return{el:E||(upright?.80:.74),fill:[.965,.94],depth:60,pts:[V(wx(-.45),-.4,FD+.45),V(wx(e),-.4,FD+.45),V(wx(-.45),-.4,-FD-.45),V(wx(e),-.4,-FD-.45),...p]}}
};
