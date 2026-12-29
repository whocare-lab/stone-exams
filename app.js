'use strict';
const $=s=>document.querySelector(s),main=$('#main'),pop=$('#pop'),root=document.documentElement,LOCAL=location.protocol==='file:';
const REPO='https://github.com/whocare-lab/stone-exams',SITE='https://whocare-lab.github.io/stone-exams/',PRE='stone9-',STORE='stone-exams-v3';
const only=window.onlyBank,STARTER=window.starter,GK=Object.keys(GROUPS).filter(k=>!only||k===only);
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(PRE+k))??f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem(PRE+k,JSON.stringify(v));return true}catch{return false}};
const hist=read('history',{}),wrong=read('wrong',{}),done=read('done',{}),miss=read('miss',{}),stat=read('stat',{}),resume=read('resume',{});let mine=read('mine',[]);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let g='cap',year=115,subj='',mode=10,skip=false,sol=false,inst=read('inst',true),fresh=read('fresh',true),wsub='',run=null,review=false,busy=false,timer=0,installer;

/* ── 題庫 ── */
function syncMine(){for(let i=CAT.length;i--;)if(CAT[i].g==='mine')CAT.splice(i,1);mine.forEach((b,i)=>{const key='mine/'+b.id;BANK[key]=b.qs;CAT.push({key,g:'mine',y:0,s:b.name,n:b.qs.length,diagram:[],draft:b.qs.filter(q=>q.e).length})});if(mine.length)GROUPS.mine={t:'我的題庫',line:'',sub:'自己出的題目，只存在這台裝置'};else delete GROUPS.mine}
if(STARTER&&window.MYBANK){const p=parseBank(MYBANK);BANK['my/1']=p.qs;CAT.push({key:'my/1',g:'my',y:0,s:window.MYNAME||'我的題庫',n:p.qs.length,diagram:[],draft:p.qs.filter(q=>q.e).length});if(p.bad.length)setTimeout(()=>say('題庫有幾題要修正',p.bad.map(esc).join('<br>')),300)}
syncMine();
const papers=k=>CAT.filter(c=>c.g===k),sum=l=>l.reduce((a,c)=>a+c.n,0),yearsOf=k=>[...new Set(papers(k).map(c=>c.y))].filter(Boolean).sort((a,b)=>b-a),subjOf=k=>[...new Set(papers(k).map(c=>c.s))].sort((a,b)=>'國文社會自然'.indexOf(a)-'國文社會自然'.indexOf(b));
const paperOf=id=>CAT.find(c=>c.key===id.split(':')[0]),ques=id=>{const[k,n]=id.split(':');return BANK[k]?.find(q=>q.n==n)};
const name=c=>c.y?`${c.y} 年${c.s}`:c.s;
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
async function load(c){if(!BANK[c.key])await script(c.key+'.js');if(!BANK[c.key])throw Error(c.key);if(!c.flow&&!['mine','my'].includes(c.g)){c.flow=1;await script(c.key+'.flow.js').catch(()=>{})}}
const opts=q=>q.choices||'ABCD';
function point(q,a){if(!a)return 0;if(!q.multi)return a.length===1&&q.k.includes(a)?1:0;const n=opts(q).length,d=[...opts(q)].filter(c=>a.includes(c)!==q.k.includes(c)).length;return Math.max(0,1-2*d/n)}
const r2=x=>Math.round(x*100)/100,keyText=q=>[...q.k].join(q.multi?'、':' 或 ');

/* ── 錯題本：wrong[題號] 是 1 表示還沒答對；大於 1 是答對那天的日期，隔天以後再答對一次才移出。
   done 是已經會的題目，miss 是錯過幾次，stat 是第一次作答的對錯和已克服的題數 ── */
const today=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const wrongs=(k,s='')=>Object.keys(wrong).filter(i=>i.startsWith(k+'/')&&paperOf(i)&&(!s||paperOf(i).s===s));
const due=(k,s)=>wrongs(k,s).filter(i=>wrong[i]===1||wrong[i]<today());
const doneIn=cs=>cs.reduce((a,c)=>a+Object.keys(done).filter(i=>i.startsWith(c.key+':')).length,0);
/** 每一回每題只記一次。看到答案就記，中途離開也不會漏 */
function mark(i){run.marked??={};if(run.marked[i])return;run.marked[i]=1;
 const ok=point(ques(i),run.answers[i])===1,c=paperOf(i),st=stat[c.g]??={beat:0,s:{}};
 if(!wrong[i]&&!done[i]){const x=st.s[c.s]??=[0,0];x[1]++;if(ok)x[0]++}
 if(!ok){wrong[i]=1;miss[i]=(miss[i]||0)+1;delete done[i]}
 else if(wrong[i]===1)wrong[i]=today();
 else if(!wrong[i])done[i]=1;
 else if(wrong[i]<today()){delete wrong[i];delete miss[i];done[i]=1;st.beat++;run.out=(run.out||0)+1}
 save('wrong',wrong);save('done',done);save('miss',miss);save('stat',stat)}

/* ── 共用 ── */
function view(v,html,t){clearInterval(timer);book?.destroy();book=null;root.dataset.t=t||g;document.body.dataset.v=v;const lg=$('.logo');if(lg){lg.dataset.n??=lg.textContent;lg.textContent=v==='home'?lg.dataset.n:'‹ 回首頁'}main.innerHTML=html;if(GARDEN)fill();$('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue(v==='home'?'--stage':'--bg').trim()}
function say(h,body,btns=''){pop.className='';pop.innerHTML=`<h2>${h}</h2><p>${body}</p><div class="row">${btns}<button class="btn" data-close>關閉</button></div>`;if(!pop.open)pop.showModal()}
pop.addEventListener('click',e=>{if(e.target===pop||e.target.closest('[data-close]'))pop.close()});
const copy=async t=>{try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();document.execCommand('copy');x.remove()}};
const file=(n,t,type='text/plain')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:type+';charset=utf-8'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)};
const film=(k,on=true)=>GROUPS[k]?.film?`<video ${on?'class="on"':''} data-k="${k}" ${still?'':'autoplay'} muted loop playsinline preload="${on?'auto':'none'}" poster="art/${GROUPS[k].film}-p.webp" src="art/${GROUPS[k].film}.mp4" aria-hidden="true"></video>`:'';
const big=on=>{root.classList.toggle('big',on);$('#big').textContent=on?'一般字體':'放大字體';$('#big').setAttribute('aria-pressed',on);save('big',on)};
$('#big').onclick=()=>{big(!root.classList.contains('big'));if(document.body.dataset.v==='quiz')show(true)};big(read('big',false));
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
const go=h=>{if(location.hash===h||(!h&&!location.hash))route();else location.hash=h};


/* ── 紙雕長地圖：答題就會長大。三種考試共用進度，只存在這台裝置 ── */
const GARDEN=!STARTER&&!only&&!LOCAL;
let book=null,BK=null,look='';
const shelfOf=()=>({now:'sakura',sakura:0,town:0,sky:0,...read('garden',{})});
if(GARDEN)import('./garden/books.js').then(m=>{BK=m;fill()}).catch(()=>{});
const doneBooks=v=>BK.BOOKS.filter(b=>v[b.id]>=BK.FULL).map(b=>b.id);
const cover=(id,q)=>`<img src="garden/still/${id}-${BK.stageOf(q)}.webp" width="1600" height="900" loading="lazy" alt="紙雕長地圖「${BK.bookOf(id).name}」，已完成 ${q} 題">`;
const grown=(id,q)=>`<b>${q}</b> / ${BK.FULL} 題　${BK.ahead(id,q)}`;
/** 把畫面上預留的位置填上內容；書單還沒載好時先空著，載好會再填一次 */
function fill(){if(!BK)return;const v=shelfOf(),id=v.now,q=v[id],b=BK.bookOf(id);
 main.querySelectorAll('[data-gd]:empty').forEach(e=>{const k=e.dataset.gd;
  if(k==='home')e.innerHTML=`<section class="w sec"><h2>答題，讓書長大</h2><p class="lead">《${b.name}》${b.about}${BK.ahead(id,q)}</p><a class="garden pic" href="#garden">${cover(id,q)}<span>${b.name}　${q} / ${BK.FULL} 題</span></a><div class="row" style="margin-top:1rem"><a class="btn" href="#shelf">看三本書</a></div></section>`;
  if(k==='side')e.innerHTML=`<h2>${b.name}</h2><p>已完成 ${q} / ${BK.FULL} 題。${BK.ahead(id,q)}</p><div class="row" style="margin-top:.7rem"><a class="btn" href="#garden">看我的書</a><a class="btn" href="#shelf">換一本</a></div>`;
  if(k==='result'){const[a,z,n]=run.grow,full=z>=BK.FULL;e.innerHTML=`<div class="garden" id="gd"></div><p class="grown">${grown(n,z)}</p>${full?'<h3 style="margin-top:1.6rem;font-size:1.2rem">《'+BK.bookOf(n).name+'》完成了，挑下一本吧</h3><div id="sh" style="margin-top:1rem"></div>':''}`;plant(n,a,z);run.grow=[z,z,n];if(full)racks()}})}
/** 把書放進 #gd，從 from 題長到 to 題 */
function plant(id,from,to){const el=$('#gd');if(!el)return;import('./garden/garden.js').then(m=>{if(el.isConnected)book=m.mountGarden(el,{book:id,from,to})}).catch(e=>{console.warn(e);if(el.isConnected)el.innerHTML=cover(id,to)})}
function racks(){const el=$('#sh');if(!el)return;const v=shelfOf(),done=doneBooks(v);import('./garden/shelf.js').then(m=>{if(!el.isConnected)return;m.mountShelf(el,{done,progress:v,onPick(id){
  if(v[id]>=BK.FULL&&done.length<BK.BOOKS.length)look=id; // 還有沒完成的書時，點完成的書只是回去看看
  else{if(v[id]>=BK.FULL){if(!confirm(`《${BK.bookOf(id).name}》要從頭開始嗎？`))return;v[id]=0}v.now=id;save('garden',v);look=''}
  go('#garden')}})}).catch(()=>{})}
/** 作答時先把書準備好，交卷就不用等 */
const warm=()=>{if(GARDEN)setTimeout(()=>{import('./garden/garden.js').then(m=>m.loadBook(shelfOf().now)).catch(()=>{})},2500)};
async function garden(shelf){if(!BK)try{BK=await import('./garden/books.js')}catch{return go('')}
 const v=shelfOf(),id=look||v.now,q=v[id],b=BK.bookOf(id);look='';
 if(shelf){view('garden',`<div class="nar" style="padding-top:1.4rem"><h1 style="font-size:clamp(34px,4.6vw,56px)">選一本書</h1><p class="lead">每答完一題，選中的書就長大一點。換書不會弄丟進度。</p><div id="sh" style="margin-top:1.6rem"></div></div>`);scrollTo(0,0);return racks()}
 view('garden',`<div class="nar" style="padding-top:1.4rem"><h1 style="font-size:clamp(34px,4.6vw,56px)">${b.name}</h1><p class="lead">${b.about}</p></div><div class="w"><div class="garden" id="gd"></div></div><div class="nar"><p class="grown">${grown(id,q)}</p><div class="row" style="margin-top:1rem"><button class="btn hot" id="gp">去答題</button><a class="btn" href="#shelf">換一本書</a><a class="btn" href="garden/play.html?book=${id}">不答題，直接玩</a></div><p class="note">左右滑可以轉動書本。進度只存在這台裝置。</p></div>`);$('#gp').onclick=()=>go('#'+(GK.includes(g)?g:GK[0]));scrollTo(0,0);plant(id,q,q)}

/* ── 首頁 ── */
const PROMPT=`請把我提供的內容，改寫成選擇題，嚴格照下面的格式輸出，不要加其他說明，也不要用表格或 Markdown。

題目文字
A 選項一
B 選項二
C 選項三
D 選項四
答案：B
解析：為什麼 B 對，其他選項錯在哪裡

規則：
1. 每一題之間空一行。
2. 選項 2 到 5 個，用 A、B、C、D、E 開頭。
3. 複選題的答案寫成「答案：AC」。
4. 題目與答案必須能從我提供的內容找到依據；內容沒有的，不要自己編。
5. 出 10 題，由易到難。

我的內容如下：
`;
const SAMPLE=`台灣最高的山是哪一座？
A 雪山
B 玉山
C 合歡山
D 阿里山
答案：B
解析：玉山主峰海拔 3,952 公尺，是台灣最高峰。

下列哪些是質數？
A 2
B 9
C 11
D 15
答案：AC
解析：9 可以被 3 整除，15 可以被 3 和 5 整除。`;
let came=false; // 第一次打開時，直接停在有錯題要練的考試
function home(){
 if(!GK.includes(g))g=GK[0];const owe=GK.filter(k=>due(k).length);if(!came&&owe.length&&!owe.includes(g)){const l=read('last','');g=owe.includes(l)?l:owe[0]}came=true;
 const o=GROUPS;
 view('home',`<section class="stage ${o[g].film?'':'plain'}" aria-label="選擇考試"><div class="film">${GK.map(k=>film(k,k===g)).join('')}</div><div class="w say"><h1 id="ht"></h1><p id="hl"></p><p id="hs"></p><div class="duo"><button class="btn" id="hw"></button><button class="btn hot" id="hg"></button></div>${STARTER?'':'<button class="by" id="by" type="button" aria-label="認識石頭哥"><img src="art/avatar.webp" alt="" width="44" height="44"><span><b>石頭哥</b><small>元智大學DBA博士生｜<wbr>教育部部定講師</small></span></button>'}</div></section>
 <div class="w"><div class="tabs" role="tablist" ${GK.length<2?'hidden':''}>${GK.map(k=>`<button role="tab" data-k="${k}">${o[k].film?`<img src="art/${o[k].film}.webp" alt="">`:''}<span><b>${o[k].t}</b><small>${sum(papers(k)).toLocaleString()} 題</small></span>${due(k).length?`<em>錯題 ${due(k).length}</em>`:''}<i></i></button>`).join('')}</div></div>
 ${GARDEN?'<div data-gd="home"></div>':''}
 ${mine.length?`<section class="w sec"><h2>我的題庫</h2><p class="lead">您自己出的 ${mine.length} 份題庫，共 ${sum(papers('mine'))} 題。</p><div class="row" style="margin-top:1.2rem"><button class="btn hot" id="hm">開始練習</button><a class="btn" href="#make">再出一份</a></div></section>`:''}
 ${STARTER?'<section class="w sec" id="code"><h2>換成您的題目</h2><p class="lead">用記事本打開「my-bank.js」，照著範例改題目，存檔後重新整理這一頁就會更新。</p></section>':`<section class="w sec" id="code"><h2>拿回去，改成自己的</h2><p class="lead">題庫和程式碼全部公開、免費。您可以直接出題，也可以整包帶走，改成自己家的版本。</p>
 <div class="two"><ol class="steps">
 <li><h3>不寫程式，自己出題</h3><p>貼上文字就變成練習題，可以用連結傳給孩子。</p><div class="row"><a class="btn hot" href="#make">開始出題</a></div></li>
 <li><h3>下載空白範本</h3><p>檔案很小。用記事本改「my-bank.js」，再點兩下 index.html 就能用。</p><div class="row"><a class="btn" href="${LOCAL?SITE:''}starter.zip" download>下載空白範本</a></div></li>
 <li><h3>下載全部題庫和程式碼</h3><p>三種考試、網頁、題庫全部都在裡面，約 130 MB，建議用電腦下載。</p><div class="row"><a class="btn" href="${REPO}/archive/refs/heads/main.zip">下載全部</a><a class="btn" href="${REPO}">在 GitHub 上看</a></div></li></ol>
 <div class="sheet">${esc(SAMPLE.split('\n\n')[0]).replace(/^(答案|解析)：/gm,'<b>$1：</b>')}

<b>↑ 這樣寫，就是一題</b></div></div></section>
 <section class="w sec"><h2>裝到手機，沒網路也能練</h2><div class="two"><ol class="steps"><li><h3>加到主畫面</h3><p>iPhone：用 Safari 打開，按「分享」，選「加入主畫面」。<br>Android：用 Chrome 打開，按右上角選單，選「安裝應用程式」。</p><div class="row"><button class="btn" id="ins" ${installer?'':'hidden'}>立即安裝</button></div></li><li><h3>下載要練的那一種考試</h3><p>進入考試後，按「下載離線題庫」。只會下載您選的那一種。</p></li></ol><ol class="steps" style="counter-reset:s 2"><li><h3>電腦離線版</h3><p>三種考試都在同一包，約 130 MB。解壓縮後，點兩下 index.html。</p><div class="row"><a class="btn" href="${REPO}/archive/refs/heads/main.zip">下載離線版</a></div></li></ol></div></section>`}`);
 const pick=(k,auto)=>{g=k;root.dataset.t=k;$('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue('--stage').trim();$('#ht').textContent=o[k].t;$('#hl').textContent=o[k].line;$('#hs').textContent=o[k].sub;$('#hg').innerHTML=resume[k]?'<b>繼續練習</b><small>上次還沒做完</small>':'<b>開始練習</b><small>做新的題目</small>';const hw=$('#hw'),wn=due(k).length;hw.innerHTML=`<b>錯題優先</b><small>${wn?`${wn} 題等您練`:wrongs(k).length?'明天再複習':'答錯自動收進來'}</small>`;hw.classList.toggle('hot',!!wn);$('#hg').classList.toggle('hot',!wn);
  main.querySelectorAll('.film video').forEach(v=>{const on=v.dataset.k===k;v.classList.toggle('on',on);if(on&&!still){v.currentTime=0;v.play().catch(()=>{})}else v.pause()});
  main.querySelectorAll('.tabs button').forEach(b=>{b.setAttribute('aria-selected',b.dataset.k===k);b.classList.remove('run');if(auto&&b.dataset.k===k){void b.offsetWidth;b.classList.add('run')}});
  const n=GK[(GK.indexOf(k)+1)%GK.length],nv=main.querySelector(`.film video[data-k="${n}"]`);if(nv)setTimeout(()=>nv.preload='auto',2500)};
 const auto=!still&&GK.length>1&&!owe.length;pick(g,auto);if(auto)timer=setInterval(()=>{if(document.hidden||scrollY>500)return;pick(GK[(GK.indexOf(g)+1)%GK.length],true)},9000);
 main.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{clearInterval(timer);if(b.dataset.k===g&&b.getAttribute('aria-selected')==='true'&&!b.classList.contains('run'))go('#'+g);else pick(b.dataset.k,false)});
 $('#hg').onclick=()=>go('#'+g);$('#hw').onclick=()=>{wsub='';if(due(g).length)return begin('wrong');
  const n=wrongs(g).length;say('錯題本',n?`今天的錯題都練完了。還有 ${n} 題已答對一次，隔天再答對一次就會移出。`:'練習時答錯的題目會自動收進來。下次打開網站，這裡會提醒您先練錯題。')};if($('#by'))$('#by').onclick=()=>$('#brand').scrollIntoView({behavior:still?'auto':'smooth'});if($('#hm'))$('#hm').onclick=()=>go('#mine');if($('#ins'))$('#ins').onclick=async()=>{await installer?.prompt();installer=null;$('#ins').hidden=true}}

/* ── 選卷 ── */
const cur=()=>papers(g).filter(c=>(!year||c.y===year)&&(!subj||c.s===subj));
let setFor='';const pref={};
/** 「拿回去改」獨立一頁：沿用首頁的兩段說明，上方就能回首頁 */
function code(){home();const s=[...main.querySelectorAll('#code,#code~.sec')];main.querySelectorAll('video').forEach(v=>v.pause());view('code','');main.append(...s)}

function setup(){
 if(setFor!==g){if(setFor)pref[setFor]={year,subj,mode};({year,subj,mode}=pref[g]||{year:yearsOf(g)[0]||0,subj:g==='mine'?subj:'',mode:10});setFor=g}
 let ys=yearsOf(g);const G=GROUPS[g],ss=subjOf(g),flat=!ys.length;if(flat)year=0;else if(year&&!ys.includes(year))year=ys[0];if(subj&&!ss.includes(subj))subj='';if(!flat&&!subj&&ss.length>1)subj=ss[0];if(flat&&!subj)subj=ss[0];
 if(g==='business'&&subj){ys=ys.filter(v=>papers(g).some(t=>t.s===subj&&t.y===v));if(year&&!ys.includes(year))year=ys[0]}
 if(!year&&!flat&&!mode)mode=10;
 const cs=cur(),n=sum(cs),dr=cs.reduce((a,c)=>a+c.draft,0),w=wrongs(g),R=resume[g]&&resume[g].ids.every(i=>paperOf(i))?resume[g]:null,h=hist[g]||[],b=(v,k,t,on,d='')=>`<button data-${k}="${esc(v)}" aria-pressed="${on}" ${d}>${esc(t)}</button>`;if(!dr)sol=false;
 const full=ys.length?year:true,dn=doneIn(cs),left=fresh&&mode?n-dn:n,cnt=mode?Math.min(mode,left):n;
 const wss=ss.filter(s=>wrongs(g,s).length);if(!wss.includes(wsub))wsub='';const wl=wrongs(g,wsub),dl=due(g,wsub),wait=wl.length-dl.length,st=stat[g],acc=ss.filter(s=>st?.s[s]?.[1]);
 view('setup',`<div class="band ${G.film?'':'plain'}">${G.film?`<div class="film">${film(g)}</div>`:''}<div class="w in"><h1>${G.t}</h1><p>${G.sub}</p></div></div>
 <div class="w pan"><section class="set">${R?`<button class="btn hot go" id="rs" style="margin:0 0 1.6rem">繼續上次：${esc(R.name)}，第 ${R.i+1} / ${R.ids.length} 題</button>`:''}
 ${w.length?`<div class="wb"><h2>${dl.length?'錯題優先，再做新題目':'錯題本'}</h2>${wss.length>1?`<div class="seg">${b('','w',`全部 ${w.length}`,!wsub)}${wss.map(s=>b(s,'w',`${s} ${wrongs(g,s).length}`,s===wsub)).join('')}</div>`:''}${dl.length?`<button class="btn hot go" id="wr">先練錯題 ${Math.min(10,dl.length)} 題</button>`:'<p class="done">今天的錯題都練完了，明天再來複習。</p>'}<p class="note">${dl.length?`今天要練 ${dl.length} 題，錯最多次的先出。`:''}${wait?`有 ${wait} 題已答對一次，隔天再答對就移出。`:'答對後，隔天再答對一次才會移出。'}</p></div>`:''}
 ${flat?'':`<h2>年度</h2><div class="seg y">${ys.map(y=>b(y,'y',y+' 年',y===year)).join('')}${b(0,'y','全部混合',!year)}</div>`}
 ${ss.length>1?`<h2>${flat?'題庫':'科目'}</h2><div class="seg">${ss.map(s=>b(s,'s',s,s===subj)).join('')}</div>`:''}
 <h2>題數</h2><div class="seg n">${[5,10,20].map(m=>b(m,'m',m+' 題',mode===m)).join('')}${b(0,'m','整份',!mode,full?'':'disabled')}</div>
 <div style="margin-top:1rem"><label class="chk"><input type="checkbox" id="inst" ${inst?'checked':''}>每答一題就看答案</label><label class="chk"><input type="checkbox" id="fresh" ${fresh&&mode?'checked':''} ${mode?'':'disabled'}>答對過的不再出現${dn?`（已答對 ${dn} 題）`:''}</label>${cs.some(c=>c.diagram.length)?`<label class="chk"><input type="checkbox" id="skip" ${skip?'checked':''}>先略過圖表題</label>`:''}${dr<n?`<label class="chk"><input type="checkbox" id="sol" ${sol?'checked':''} ${dr?'':'disabled'}>只練有解析的題目（${dr} 題）</label>`:''}</div>
 ${cnt?`<button class="btn go ${R||dl.length?'':'hot'}" id="st">開始練習 ${cnt} 題</button>`:'<p class="msg">這個範圍的題目都答對過了。可以換一個年度或科目，或按下面的按鈕重新開始。</p>'}${dn&&fresh&&mode?'<button class="see re" id="rd">讓答對過的題目重新出現</button>':''}<p class="note" id="ms" role="status">${g==='gsat'?'多選題每錯一個選項扣 2/選項數 分，最低 0 分。練習分數不換算級分。':''}</p></section>
 <aside class="side">${w.length?'':'<h2>錯題本</h2><p>答錯的題目會自動收進來，之後可以只練錯題。</p>'}${acc.length?`<h2>學習狀況</h2><p>已克服 ${st.beat} 題錯題，待練 ${w.length} 題。</p><ul class="acc">${acc.map(s=>{const[x,t]=st.s[s],v=Math.round(x/t*100);return `<li><span>${esc(s)}</span><i><b style="width:${v}%"></b></i><span>${t<10?`${x} / ${t} 題`:v+'%'}</span></li>`}).join('')}</ul><p class="note">第一次作答的答對率。滿 10 題才顯示百分比。</p>`:''}
 ${GARDEN?'<div data-gd="side"></div>':''}
 <h2>練習紀錄</h2>${h.length?`<ul class="log">${h.slice(0,6).map(x=>`<li><span>${esc(x.name)}<br><small class="note">${esc(x.date)}</small></span><b>${x.score} / ${x.n}</b></li>`).join('')}</ul>`:'<p>交卷後，成績會出現在這裡。</p>'}
 ${G.mb&&!LOCAL?`<h2>離線練習</h2><p id="dl">約 ${G.mb} MB，建議連 Wi-Fi 再下載。</p><div class="row" style="margin-top:.7rem"><button class="btn" id="dn">下載離線題庫</button></div>`:''}
 ${G.mb?`<h2>試題出處</h2><p><a href="${LOCAL?REPO+'/blob/main/':''}${g}/SOURCES.md">查看來源清單</a></p>`:g==='mine'?'<h2>管理題庫</h2><p><a href="#make">修改、分享或刪除</a></p>':''}</aside></div>`);
 const on=(s,f)=>main.querySelectorAll(s).forEach(x=>x.onclick=()=>{const y=scrollY;f(x.dataset);setup();scrollTo(0,y)});
 on('[data-y]',d=>{year=+d.y;if(!year&&!mode)mode=10});on('[data-s]',d=>subj=d.s);on('[data-m]',d=>mode=+d.m);on('[data-w]',d=>wsub=d.w);on('#rd',()=>{if(!confirm(`要讓這個範圍的 ${dn} 題重新出現嗎？錯題本不會變動。`))return;for(const i of Object.keys(done))if(cs.some(c=>i.startsWith(c.key+':')))delete done[i];save('done',done)});
 $('#inst').onchange=e=>{inst=e.target.checked;save('inst',inst)};$('#fresh').onchange=e=>{fresh=e.target.checked;save('fresh',fresh);const y=scrollY;setup();scrollTo(0,y)};if($('#skip'))$('#skip').onchange=e=>skip=e.target.checked;if($('#sol'))$('#sol').onchange=e=>sol=e.target.checked;
 if($('#st'))$('#st').onclick=()=>begin('new');if($('#wr'))$('#wr').onclick=()=>begin('wrong');if(R)$('#rs').onclick=()=>begin('resume');if($('#dn')){$('#dn').onclick=download;caches?.open(STORE).then(c=>c.match(g+'/complete')).then(x=>{if(x&&$('#dl')){$('#dl').textContent='已下載，沒有網路也能練。';$('#dn').textContent='重新下載'}}).catch(()=>{})}}
async function begin(kind,ids){
 if(busy)return;const ms=t=>{if($('#ms'))$('#ms').textContent=t};
 if(kind==='new'||kind==='wrong'){if(resume[g]&&!confirm('上次還沒做完的練習會被取代，要開始新的嗎？'))return}
 busy=true;try{
  let nm;if(kind==='resume'){run=resume[g];ids=run.ids}else if(kind==='wrong'){ids=due(g,wsub);nm=wsub?`錯題本：${wsub}`:'錯題本'}
  const cs=ids?CAT.filter(c=>ids.some(i=>i.startsWith(c.key+':'))):cur();ms('正在打開題目…');await Promise.all(cs.map(load));
  if(kind!=='resume'){
   if(!ids){ids=cs.flatMap(c=>BANK[c.key].filter(q=>(!sol||q.e)&&(!skip||!c.diagram.includes(q.n))).map(q=>c.key+':'+q.n)).filter(i=>!(fresh&&mode&&done[i]));nm=year||g==='mine'||g==='my'?name(cs[0]):`${subj||GROUPS[g].t}混合`}
   ids=ids.filter(ques);if(!ids.length){ms('這個條件下沒有題目，請換一個年度或取消勾選。');return}
   if(kind==='wrong'||(kind==='new'&&mode)){for(let i=ids.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[ids[i],ids[j]]=[ids[j],ids[i]]}if(kind==='wrong')ids.sort((a,b)=>(miss[b]||1)-(miss[a]||1));ids=ids.slice(0,kind==='wrong'?10:mode)}
   run={ids,answers:{},i:0,name:nm||'錯題重練',inst,seen:{}}}
  run.seen??={};review=false;keep();if(location.hash!=='#quiz')location.hash='#quiz';else show();warm()
 }catch(e){console.error(e);ms('題目打不開。請檢查網路，再試一次。')}finally{busy=false}}
const keep=()=>{resume[g]=run;save('last',g);save('resume',resume)};

/* ── 題目圖片重排：把文字切塊放大，手機也看得清楚 ── */
function flow(im,src,wide){
 const F=FLOW[im[0]];if(!F)return `<img src="${src}" width="${im[1]}" height="${im[2]}" alt="題目原圖，點一下放大" data-zoom>`;
 const[W,H,P,L]=F,u=parseFloat(getComputedStyle(root).fontSize)*1.13,s=u/P,f=x=>+x.toFixed(2);let h='',open=false;
 for(const[t,a,z,x]of L){
  if(t===1){if(open)h+='</p>';open=false;const w=x[1]-x[0],hh=z-a,px=Math.min(wide,Math.max(w*s*1.02,Math.min(wide,w*.62)));h+=`<u style="width:${f(px)}px;aspect-ratio:${w}/${hh};background-size:${f(W/w*100)}% auto;background-position:${f(W>w?x[0]/(W-w)*100:0)}% ${f(H>hh?a/(H-hh)*100:0)}%"></u>`;continue}
  if(t===0||!open){if(open)h+='</p>';h+='<p>';open=true}
  for(let i=0;i<x.length;i+=2){const x0=x[i],x1=x[i+1],gap=i+2<x.length?x[i+2]-x1:P*.12;h+=`<i style="width:${f((x1-x0)*s)}px;height:${f((z-a)*s)}px;margin-right:${f(Math.min(gap,P*2.2)*s)}px;background-position:${f(-x0*s)}px ${f(-a*s)}px"></i>`}}
 if(open)h+='</p>';return `<div class="flow" data-zoom style="--im:url('${src}');--bs:${f(W*s)}px" role="img" aria-label="題目，點一下看原圖">${h}</div>`}

/* ── 作答 ── */
const text=q=>q.o?q:q.plain?{s:q.plain[0],o:q.plain.slice(1)}:null;
function show(stay){
 const id=run.ids[run.i],q=ques(id),c=paperOf(id),a=run.answers[id]||'',n=run.ids.length,last=run.i===n-1,open=review||run.seen[id],T=q.s?q:null,O=opts(q),did=run.ids.filter(i=>run.answers[i]).length,dir=c.g+'/img/',wide=Math.min(780,innerWidth-40)-40;
 const cls=l=>open?(q.k.includes(l)?'ok':a.includes(l)?'no':''):a.includes(l)?'sel':'',y=scrollY;
 view('quiz',`<div class="bar"><div class="nar sp"><button id="out">‹ ${review?'成績':'離開'}</button><span>${run.i+1} / ${n}</span><button id="end">${review?'看成績':'交卷'}</button></div><i><b style="width:${(run.i+1)/n*100}%"></b></i></div>
 <article class="nar q"><div class="id"><span>${esc(name(c))}${c.y?`・第 ${q.n} 題`:''}</span><span>${q.multi?'多選題':'單選題'}</span></div>
 ${q.r?`<div class="paper"><p class="cap">題組資料</p><p class="stem">${esc(q.r)}</p></div>`:''}${q.ir?`<div class="paper"><p class="cap">題組資料</p>${flow(q.ir,dir+q.ir[0],wide)}</div>`:''}${q.ie?`<div class="paper"><p class="cap">附表</p>${flow(q.ie,dir+q.ie[0],wide)}</div>`:''}
 <div class="paper">${T?`<p class="stem">${esc(T.s)}</p>`:flow(q.ib,dir+q.ib[0],wide)}${q.ib&&!T?'<button class="see" data-zoom-first>看原卷圖片</button>':''}</div>
 ${T?`<div class="ops">${[...O].map((l,i)=>`<button data-l="${l}" class="${cls(l)}" aria-pressed="${a.includes(l)}" ${open?'disabled':''}><strong>${l}</strong><span>${esc(T.o[i])}</span>${open&&q.k.includes(l)?'<small>正解</small>':open&&a.includes(l)?'<small>您選的</small>':''}</button>`).join('')}</div>`:''}
 ${open?explain(q,a,c):''}
 <div class="cells" aria-label="題號">${run.ids.map((i,k)=>{const Q=ques(i),A=run.answers[i];return `<button data-i="${k}" class="${k===run.i?'now ':''}${review||run.seen[i]?(point(Q,A)===1?'ok':'no'):A?'did':''}" aria-label="第 ${k+1} 題">${k+1}</button>`}).join('')}</div></article>
 <div class="dock"><div class="nar">${T?'':`<div class="keys" role="group" aria-label="選答案">${[...O].map(l=>`<button data-l="${l}" class="${cls(l)}" aria-pressed="${a.includes(l)}" ${open?'disabled':''}>${l}</button>`).join('')}</div>`}<div class="nx"><button class="btn" id="pv" ${run.i?'':'disabled'}>上一題</button><button class="btn ${a||open?'hot':''}" id="nx">${!open&&run.inst&&q.multi&&a?'看答案':last?(review?'看成績':'完成，看成績'):open||a?'下一題':'先跳過'}</button></div></div></div>`,g);
 main.querySelectorAll('[data-l]:not(:disabled)').forEach(b=>b.onclick=()=>{const l=b.dataset.l,v=q.multi?(a.includes(l)?a.replace(l,''):[...a,l].sort().join('')):l;if(v)run.answers[id]=v;else delete run.answers[id];if(run.inst&&!q.multi)run.seen[id]=1;if(run.seen[id])mark(id);keep();show(true);if(run.seen[id])reveal()});
 main.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{run.i=+b.dataset.i;if(!review)keep();show()});
 main.querySelectorAll('[data-zoom],[data-zoom-first]').forEach(e=>e.onclick=()=>{const p=e.closest('.paper'),x=p.querySelector('[data-zoom]'),s=x.src||x.style.getPropertyValue('--im').slice(5,-2);pop.className='zoom';pop.innerHTML=`<button class="btn" data-close>關閉</button><div style="margin-top:.6rem"><img src="${s}" alt="原卷圖片"></div>`;pop.showModal()});
 if($('#mo'))$('#mo').onclick=async e=>{const b=e.currentTarget;await copy(similar(q,c));b.textContent='已複製，請貼到 AI'};
 $('#pv').onclick=()=>{run.i--;if(!review)keep();show()};
 $('#nx').onclick=()=>{if(!open&&run.inst&&q.multi&&a){run.seen[id]=1;mark(id);keep();show(true);reveal();return}if(last)review?result():hand();else{run.i++;if(!review)keep();show()}};
 $('#out').onclick=()=>review?result():go('#'+g);$('#end').onclick=()=>review?result():hand();scrollTo(0,stay?y:0)}
const reveal=()=>{const x=$('.ex')?.getBoundingClientRect();if(!x)return;const low=innerHeight-$('.dock').offsetHeight-14,d=Math.min(x.bottom-low,x.top-74);if(d>0)scrollBy({top:d,behavior:still?'auto':'smooth'})};
/** 答錯時，讓 AI 出 5 題類似題。格式和「自己出題」相同，AI 的回覆可以直接貼回來練 */
function similar(q,c){const T=text(q),e=q.e||{},S=e.steps?.length?[].concat(e.steps).join('\n'):e.note||'';
 return `我是${GROUPS[c.g].film?`正在準備${GROUPS[c.g].t}的`:''}學生，下面這題答錯了。請針對同一個考點，出 5 題類似題讓我練習。

【答錯的題目】${name(c)}${c.y?`第 ${q.n} 題`:''}
${q.r?q.r+'\n':''}${T?T.s+'\n'+[...opts(q)].map((l,i)=>l+' '+T.o[i]).join('\n'):'（題目是圖片，我會另外附上截圖。沒有看到截圖時，請先提醒我補上，不要自己猜題目。）'}
${T&&(q.ir||q.ie)?'（這題還有題組圖片，我會另外附上截圖。）\n':''}正確答案：${keyText(q)}
${e.concept?`考點：${e.concept}\n`:''}${S?`解題思路：${S}\n`:''}${q.u?`官方原卷：${q.u}（第 ${q.p} 頁）\n`:''}
【規則】
1. 5 題都考同一個觀念，由易到難，換情境，不要只改數字或人名。
2. 不要重複原題，也不要說是歷屆試題。
3. 每題只用文字就能作答，不要用到圖片。
4. 出完後，每題自己重新解一次，確認答案正確，再輸出。
5. 只輸出題目，不要加其他說明，也不要用表格或 Markdown。每題之間空一行，格式如下：

題目文字
A 選項一
B 選項二
C 選項三
D 選項四
答案：B
解析：為什麼 B 對，其他選項錯在哪裡
`}
function explain(q,a,c){
 const p=point(q,a),e=q.e;let h=`<section class="ex"><h3 class="${p===1?'y':'n'}">${!a?'這題沒有作答':p===1?'答對了':p?`部分答對，得 ${r2(p)} 分`:'答錯了'}，正確答案是 ${keyText(q)}</h3>`;
 if(e?.note)h+=`<h4>解析</h4><p style="white-space:pre-line">${esc(e.note)}</p>`;
 else if(e){h+=e.concept?`<h4>考點</h4><p>${esc(e.concept)}</p>`:'';h+=e.steps?.length?`<h4>解題步驟</h4><ol>${[].concat(e.steps).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:'';const o=Object.entries(e.options||{});h+=o.length?`<h4>逐項判斷</h4><ul>${o.map(([k,t])=>`<li><b>${k}</b>　${esc(t)}</li>`).join('')}</ul>`:'';h+=e.trap?`<h4>容易誤判</h4><p>${esc(e.trap)}</p>`:'';h+='<p class="note" style="margin-top:1rem">解析由 AI 整理，尚未經教師核定，請以官方公告為準。</p>'}
 else h+='<p style="margin-top:.6rem">這題的解析還在整理中。可以先對照原卷，找出支持答案的句子。</p>';
 if(p===1&&wrong[c.key+':'+q.n])h+='<p class="note">這題還在錯題本，隔天再答對一次就會移出。</p>';
 if(p<1)h+=`<div class="more"><button class="btn hot" id="mo">複製提示詞，請 AI 出 5 題類似題</button><p class="note">貼到 ChatGPT、Claude 或 Gemini${text(q)&&!q.ir&&!q.ie?'':'，並附上這題的截圖'}。AI 出的題目，再貼到<a href="#make">自己出題</a>就能練。AI 的答案可能有錯，請核對。</p></div>`;
 return h+(q.u?`<p class="note"><a href="${esc(q.u)}#page=${q.p}" target="_blank" rel="noopener">官方原卷第 ${q.p} 頁</a></p>`:'')+'</section>'}
function hand(){const m=run.ids.filter(i=>!run.answers[i]).length;if(m){say('要交卷嗎？',`還有 ${m} 題沒有作答，會算 0 分。`,'<button class="btn hot" id="yes">交卷</button>');$('#yes').onclick=()=>{pop.close();finish()}}else finish()}
function finish(){let s=0;if(GARDEN){const v=shelfOf(),a=v[v.now],b=Math.min(90,a+run.ids.filter(i=>run.answers[i]).length);run.grow=[a,b,v.now];v[v.now]=b;save('garden',v)}for(const i of run.ids){const p=point(ques(i),run.answers[i]);s+=p;mark(i)}run.score=r2(s);review=true;delete resume[g];save('resume',resume);hist[g]=[{name:run.name,score:run.score,n:run.ids.length,date:new Date().toLocaleDateString('zh-TW')},...(hist[g]||[])].slice(0,20);save('history',hist);result()}
function result(){const bad=run.ids.filter(i=>point(ques(i),run.answers[i])<1),n=run.ids.length;
 view('result',`<div class="nar" style="padding-block:1.6rem 0"><h2>${esc(run.name)}</h2><p class="score">${run.score}<small> / ${n} 分</small></p><p style="margin-top:.8rem">${bad.length?`答對 ${n-bad.length} 題，還有 ${bad.length} 題可以再練。按題號看解析。`:'全部答對了。'}${run.out?` 有 ${run.out} 題移出錯題本了。`:''}</p>${run.grow?'<div data-gd="result"></div>':''}<div class="cells">${run.ids.map((i,k)=>`<button data-i="${k}" class="${bad.includes(i)?'no':'ok'}" aria-label="第 ${k+1} 題，${bad.includes(i)?'未得滿分':'答對'}">${k+1}</button>`).join('')}</div><div class="row" style="margin-top:1.6rem">${bad.length?`<button class="btn hot" id="rt">重練這 ${bad.length} 題</button>`:''}<button class="btn ${bad.length||due(g).some(i=>!run.ids.includes(i))?'':'hot'}" id="bk">再選一回</button>${due(g).some(i=>!run.ids.includes(i))?`<button class="btn ${bad.length?'':'hot'}" id="rw">先練錯題（${due(g).length} 題）</button>`:''}</div></div>`,g);if($('#rw'))$('#rw').onclick=()=>{wsub='';begin('wrong')};
 main.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{run.i=+b.dataset.i;show()});if(bad.length)$('#rt').onclick=()=>begin('retry',bad);$('#bk').onclick=()=>go('#'+g);scrollTo(0,0)}

/* ── 自己出題 ── */
const toText=qs=>qs.map(q=>[q.s,...q.o.map((o,i)=>'ABCDE'[i]+' '+o),'答案：'+q.k,...(q.e?.note?['解析：'+q.e.note]:[])].join('\n')).join('\n\n');
const pack=async t=>{const s=new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw')),b=new Uint8Array(await new Response(s).arrayBuffer());let x='';for(const c of b)x+=String.fromCharCode(c);return btoa(x).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unpack=async t=>{const b=Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()};
let edit=null;
function make(pre){
 const E=pre||mine.find(b=>b.id===edit)||{name:'',qs:[]},t=pre?.text??toText(E.qs);
 view('make',`<div class="w" style="padding-top:1.4rem"><h1 style="font-size:clamp(36px,4.6vw,60px)">自己出題</h1><p class="lead">貼上文字，就能變成練習題。只存在這台裝置，不會上傳。</p>
 <div class="mk"><section><label for="nm">題庫名稱</label><input type="text" id="nm" maxlength="30" placeholder="例如：國二自然第三章" value="${esc(E.name)}"><label for="tx" style="margin-top:1.1rem">題目</label><textarea id="tx" spellcheck="false" placeholder="${esc(SAMPLE)}">${esc(t)}</textarea>
 <div class="row"><button class="btn hot" id="sv">${edit?'儲存修改':'存成題庫'}</button><button class="btn" id="ex">放入範例</button><label class="btn" style="margin:0">匯入文字檔<input type="file" id="fi" accept=".txt,text/plain" hidden></label></div><p class="msg" id="mg" role="status"></p></section>
 <aside><h2 style="font-size:1.3rem">請 AI 幫忙出題</h2><ol class="steps" style="margin-top:.8rem"><li><h3>複製提示詞</h3><p>提示詞已經寫好格式。</p><div class="row"><button class="btn" id="cp">複製提示詞</button></div></li><li><h3>貼到 ChatGPT、Claude 或 Gemini</h3><p>接著貼上課文、筆記，或拍下講義上傳。</p></li><li><h3>把結果貼回左邊的「題目」</h3><p>存檔前請自己核對答案，AI 可能會出錯。</p></li></ol>
 ${mine.length?`<h2 style="font-size:1.3rem;margin-top:2rem">我的題庫</h2><ul class="banks" style="margin-top:.8rem">${mine.map(b=>`<li><b>${esc(b.name)}</b>　${b.qs.length} 題<div class="row"><button class="btn hot" data-go="${b.id}">練習</button><button class="btn" data-ed="${b.id}">修改</button><button class="btn" data-sh="${b.id}">分享</button><button class="btn" data-dl="${b.id}">刪除</button></div></li>`).join('')}</ul>`:''}</aside></div></div>`,'business');
 const mg=(t,b)=>{$('#mg').textContent=t;$('#mg').className='msg'+(b?' bad':'')},find=id=>mine.find(b=>b.id===id);
 $('#sv').onclick=()=>{const p=parseBank($('#tx').value);if(!p.qs.length&&!p.bad.length)return mg('請先貼上題目。不確定格式，可以按「放入範例」看看。',1);if(p.bad.length)return mg('有 '+p.bad.length+' 題要修正，還沒有存檔：\n'+p.bad.join('\n'),1);
  const nm=$('#nm').value.trim()||'我的題庫 '+(mine.length+1),b=edit&&find(edit)||{id:Date.now().toString(36)};b.name=nm;b.qs=p.qs;if(!mine.includes(b))mine.unshift(b);if(!save('mine',mine))return mg('存不進去，瀏覽器空間可能滿了。請先用「分享」把文字存下來。',1);
  for(const i of Object.keys(wrong))if(i.startsWith('mine/'+b.id+':')&&!p.qs.some(q=>q.n==i.split(':')[1]))delete wrong[i];delete resume.mine;save('resume',resume);save('wrong',wrong);for(const i of Object.keys(done))if(i.startsWith('mine/'+b.id+':'))delete done[i];for(const i of Object.keys(miss))if(!wrong[i])delete miss[i];save('miss',miss);save('done',done);edit=null;syncMine();make();mg(`已存好「${nm}」，共 ${p.qs.length} 題。`);$('#mg').scrollIntoView({block:'center'})};
 $('#ex').onclick=()=>{if($('#tx').value.trim()&&!confirm('會蓋掉目前的文字，確定嗎？'))return;$('#tx').value=SAMPLE;mg('這是兩題範例，改成您的題目就可以。')};
 $('#fi').onchange=async e=>{const f=e.target.files[0];if(f){$('#tx').value=await f.text();if(!$('#nm').value)$('#nm').value=f.name.replace(/\.txt$/i,'');mg('已讀入檔案，請按「存成題庫」。')}};
 $('#cp').onclick=async e=>{await copy(PROMPT);e.target.textContent='已複製'};
 main.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{g='mine';subj=find(b.dataset.go).name;pref.mine={year:0,subj,mode:10};setFor=setFor==='mine'?'':setFor;go('#mine')});main.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{edit=b.dataset.ed;make();scrollTo(0,0)});
 main.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>{const x=find(b.dataset.dl);if(!confirm(`刪除「${x.name}」？刪除後無法復原。`))return;mine=mine.filter(y=>y!==x);save('mine',mine);for(const i of Object.keys(wrong))if(i.startsWith('mine/'+x.id+':')){delete wrong[i]}for(const i of Object.keys(done))if(i.startsWith('mine/'+x.id+':'))delete done[i];for(const i of Object.keys(miss))if(!wrong[i])delete miss[i];save('miss',miss);save('done',done);save('wrong',wrong);delete resume.mine;save('resume',resume);syncMine();make()});
 main.querySelectorAll('[data-sh]').forEach(b=>b.onclick=async()=>{const x=find(b.dataset.sh),t=toText(x.qs);let url='';try{url=SITE+'#share='+await pack(x.name+'\n'+t)}catch{}const ok=url&&url.length<7000;
  say('分享「'+esc(x.name)+'」',ok?'對方打開連結，就能把這份題庫存到自己的手機。題目都在連結裡，不會上傳。':'這份題庫比較長，請下載文字檔傳給對方，再到「自己出題」匯入。',(ok?'<button class="btn hot" id="s1">'+(navigator.share?'傳送連結':'複製連結')+'</button>':'')+'<button class="btn" id="s2">下載文字檔</button>');
  if(ok)$('#s1').onclick=async e=>{if(navigator.share)try{await navigator.share({title:x.name,url});return}catch{}await copy(url);e.target.textContent='已複製'};$('#s2').onclick=()=>file(x.name.replace(/[\\/:*?"<>|]/g,'_')+'.txt',t)})}

/* ── 離線 ── */
async function download(){if(busy)return;const k=g,T=$('#dl');busy=true;$('#dn').disabled=true;try{if(!navigator.serviceWorker)throw 0;await Promise.race([navigator.serviceWorker.ready,new Promise((_,n)=>setTimeout(n,6e3))]);const c=await caches.open(STORE),ls=papers(k);await Promise.all(ls.map(load));const u=new Set(ls.flatMap(t=>[t.key+'.js',t.key+'.flow.js']));for(const t of ls)for(const q of BANK[t.key])for(const f of['ib','ir','ie'])if(q[f])u.add(k+'/img/'+q[f][0]);const all=[...u];for(let i=0;i<all.length;i+=8){T.textContent=`下載中，已完成 ${Math.round(i/all.length*100)}%`;await Promise.all(all.slice(i,i+8).map(async x=>{if(!/\.webp$/.test(x)||!await c.match(x))await c.add(x)}))}await c.put(k+'/complete',new Response('ok'));T.textContent='已下載，沒有網路也能練。'}catch(e){T.textContent='還沒下載完。請檢查網路和手機空間，再按一次，會接著下載。'}finally{busy=false;if($('#dn'))$('#dn').disabled=false}}

/* ── 路徑 ── */
async function route(){
 const h=decodeURIComponent(location.hash.slice(1));if(pop.open)pop.close();
 if(h.startsWith('share=')){try{const t=await unpack(location.hash.slice(7)),i=t.indexOf('\n');history.replaceState(null,'','#make');edit=null;make({name:t.slice(0,i),qs:[],text:t.slice(i+1)});$('#mg').textContent='這是別人分享給您的題庫，按「存成題庫」就能開始練。'}catch{location.hash='';}scrollTo(0,0);return}
 if(h==='quiz'){if(run)return review?result():show();const l=read('last','');if(GROUPS[l]&&resume[l]?.ids.every(paperOf)){g=l;setup();return begin('resume')}return go('')}
 if(h==='make'){make();scrollTo(0,0);return}
 if((h==='garden'||h==='shelf')&&GARDEN)return garden(h==='shelf');
 if(h==='code'){code();scrollTo(0,0);return}
 if(GROUPS[h]){g=h;setup();scrollTo(0,0);return}
 home();scrollTo(0,0)}
addEventListener('hashchange',route);let rw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==rw){rw=innerWidth;if(document.body.dataset.v==='quiz')show(true)}});
if(!LOCAL&&!STARTER&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
route();
