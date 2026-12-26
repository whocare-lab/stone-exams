'use strict'
const $=id=>document.getElementById(id),main=$('main'),pop=$('pop'),local=location.protocol==='file:',repo='https://github.com/whocare-lab/stone-exams',baseURL='https://whocare-lab.github.io/stone-exams/',prefix='stone9-',offlineKit=window.onlyBank
const groups={
cap:['國中會考','國文、社會、自然','#146658','#def1e7','M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14'],
gsat:['高中學測','國文、社會、自然','#385ca0','#e5ecfa','M2 9l10-5 10 5-10 5zM6 12v5q6 4 12 0v-5M22 9v7'],
business:['高職統測','商管群專業科目一','#99451e','#fce8d6','M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3']}
const data=g=>CAT.filter(c=>c.g===g),sum=ls=>ls.reduce((a,c)=>a+c.n,0),years=g=>[...new Set(data(g).map(c=>c.y))].sort((a,b)=>b-a)
let cache={},g,y,subject,mode=5,skip=false,only=false,run,review=false,installEvent,canSave=true,lock=false
function read(k,f){try{return JSON.parse(localStorage.getItem(prefix+k))??f}catch{return f}}
function save(k,v){try{localStorage.setItem(prefix+k,JSON.stringify(v))}catch{canSave=false}}
const hist=read('history',{}),wrong=read('wrong',{}),resume=read('resume',{})
function setFont(v){document.documentElement.classList.toggle('big',v);$('large').textContent=v?'標準字體':'放大字體';save('big',v)}
function font(){setFont(!document.documentElement.classList.contains('big'))}
setFont(read('big',false))
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const btn=(label,action,cl='',disabled=false)=>'<button class="'+cl+'" onclick="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const arg=v=>"'"+v+"'"
const choose=(v,fn,on,label=v)=>btn(label,fn+'('+arg(v)+')',on?'selected':'')
const link=(url,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+esc(t)+' ↗</a>'
function show(s,top=true){main.innerHTML=s+(canSave?'':'<p class="warn">無法在此瀏覽器儲存進度。</p>');if(top)window.scrollTo(0,0)}
function dialog(s){pop.className='';pop.innerHTML=s+'<div class="actions">'+btn('關閉','pop.close()')+'</div>';if(!pop.open)pop.showModal()}
function help(){dialog('<h2>帶著題庫走</h2><p>在 Chrome 或 Edge 選「安裝應用程式」，iPhone 請用 Safari 分享選單中的「加入主畫面」。</p><p>進入想練習的考試，點「下載此區離線題庫」。下載完成後請用同一瀏覽器開啟。清除瀏覽資料會移除紀錄與快取。</p><p>電腦版請完整解壓縮後開啟 index.html。</p>'+(installEvent?btn('立即安裝','installApp()','primary'):''))}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
async function installApp(){await installEvent.prompt();installEvent=null;pop.close()}
const shades=group=>group?'--ink:'+groups[group][2]+';--tint:'+groups[group][3]:''
function home(){
 if(lock)return
 g=null;main.style.cssText=''
 let cards=Object.entries(groups).filter(([k])=>!offlineKit||offlineKit===k).map(([k,[title,desc,ink,tint,path]])=>`<button class="card" style="${shades(k)}" onclick="openGroup('${k}')"><div class="spread"><span class="symbol"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span><span class="count">${sum(data(k))} 題</span></div><h2>${title}</h2><div class="sub">${years(k).at(-1)}–115 年 · ${desc}</div><div class="spread go"><span>${resume[k]?'繼續練習':'進入題庫'}</span> <span>⟶</span></div></button>`).join('')
 show(`<section class="hero"><div><div class="eyebrow">歷屆試題　／　選擇題練習</div><h1>石頭哥考古題</h1><p>從五題開始，陪孩子讀懂每個選擇。</p></div><img src="cover.svg" alt=""></section><div class="spread section"><h2>選擇考試</h2><span class="sub">${CAT.length} 份試卷 · ${sum(CAT).toLocaleString()} 題</span></div><section class="cards">${cards}</section><div class="section sub">免登入 · 支援離線練習 · 可查看錯題與作答紀錄</div>${offlineKit?link(baseURL,'開啟全部線上題庫'):''}`)
}
function openGroup(k){if(lock)return;g=k;y=115;subject=g==='business'?'商管專一':'國文';mode=5;skip=false;only=false;main.style.cssText=shades(g);setup(true)}
const current=()=>data(g).find(c=>c.y===y&&c.s===subject)
function setYear(v){y=+v;only=false;setup()}
function setSubject(v){subject=v;only=false;setup()}
function setMode(v){mode=+v;setup()}
const title=c=>c.y+' 年 '+c.s
function setup(top=false){
 let c=current(),n=Object.keys(wrong).filter(k=>k.startsWith(g+'/')).length,r=resume[g]
 let h=hist[g]||[]
 show(`<div class="stage">${btn('← 全部考試','home()','link')}<div class="banner"><div class="spread"><h1>${groups[g][0]}</h1><b>${sum(data(g))} 題</b></div>${groups[g][1]} · 選擇題</div>
 ${r?'<div class="panel spread"><span>'+title(CAT.find(c=>c.key===r.ids[0].split(":")[0]))+' · 已答 '+Object.keys(r.answers).length+' / '+r.ids.length+'</span>'+btn('繼續上次','start(2)','primary')+'</div>':''}
 <section class="panel"><div class="spread"><h2>選擇試卷</h2><span class="tag">${c.n} 題</span></div>
 <h3>年度</h3><div class="row">${years(g).map(v=>choose(v,'setYear',y===v,v+' 年')).join('')}</div>
 ${g==='business'?'':'<h3>科目</h3><div class="row">'+['國文','社會','自然'].map(s=>choose(s,'setSubject',s===subject)).join('')+'</div>'}
 <h3>練習方式</h3><div class="row">${[5,10,0].map(v=>choose(v,'setMode',mode===v,v?'隨機 '+v+' 題':'整卷依序')).join('')}</div>
 <label class="inline"><input type="checkbox" ${skip?'checked':''} onchange="skip=this.checked">略過圖表題（依版面估計）</label>
 <label class="inline"><input type="checkbox" ${only?'checked':''} onchange="only=this.checked" ${c.draft?'':'disabled'}>只練有解析的題目（${c.draft} 題）</label>
 <p class="sub">每題 1 分，未答 0 分。${g==='gsat'?'多選依錯誤選項數部分給分。':''}練習成績不換算正式級分。</p>
 <div class="actions">${btn('開始練習 →','start(0)','primary')}${btn('本區錯題重練 · '+n,'start(1)','',!n)}</div><p id="msg" role="status"></p></section>
 <section class="panel"><h2>家長查看紀錄</h2>${h.length?h.slice(0,10).map(b=>'<p class="spread"><span>'+esc(b.name)+' · '+esc(b.date)+'</span><b>'+b.score+' / '+b.n+' 分</b></p>').join(''):'<p class="sub">交卷後會在這裡顯示最近 10 次練習成績。</p>'}</section>
 <section class="panel"><h2>離線練習</h2>${local?'已使用解壓縮的電腦版。':`<p>只下載${groups[g][0]}，約 ${{cap:52,gsat:65,business:7}[g]} MB。</p><div class="row">${btn('下載此區離線題庫','downloadGroup()','primary')}${link(repo+'/releases/latest/download/'+g+'.zip','電腦版 ZIP')}</div><p id="dl" role="status"></p>`}<div>${link(g+'/SOURCES.md','試題出處與使用說明')}</div></section></div>`,top)
 if(!local&&navigator.serviceWorker?.controller&&window.caches)caches.open(CACHE).then(c=>c.match(g+'/complete')).then(x=>{if(x&&$('dl'))$('dl').textContent='已下載，可離線作答。'}).catch(()=>{})
}
function load(c){
 if(BANK[c.key])return Promise.resolve()
 return new Promise((ok,no)=>{let s=document.createElement('script');s.src=c.key+'.js';s.onload=()=>BANK[c.key]?ok():no();s.onerror=no;document.head.append(s)})
}
function resolve(id){let [k,n]=id.split(':');return BANK[k].find(b=>b.n==n)}
function persist(){resume[g]=run;save('resume',resume)}
async function start(kind){
 if(lock)return
 if(kind!==2&&resume[g]&&!confirm('開始新練習會取代本區尚未交卷的進度，確定繼續？'))return
 let c=current(),ids=kind===2?resume[g].ids:kind===1?Object.keys(wrong).filter(k=>k.startsWith(g+'/')):null
 lock=true
 try{
 await Promise.all((ids?CAT.filter(t=>ids.some(id=>id.startsWith(t.key+':'))):[c]).map(load))
 if(!ids){ids=BANK[c.key].filter(q=>(!only||q.e)&&(!skip||!c.diagram.includes(q.n))).map(q=>c.key+':'+q.n)
 if(mode){for(let i=ids.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}ids=ids.slice(0,mode)}}
 if(!ids.length){dialog('沒有符合篩選的題目，請調整條件。');return}
 run=kind===2?resume[g]:{ids,answers:{},i:0,name:kind===1?'跨卷錯題':title(c)}
 review=false;persist();render()
 }catch(err){dialog('無法開啟這份試卷，請確認網路或重新下載題庫。');console.error(err)}
 finally{lock=false}
}
const options=q=>q.choices||'ABCD'
function point(q,a){
 if(!a)return 0
 if(!q.multi)return q.k.includes(a)&&a.length===1?1:0
 const diff=[...options(q)].filter(c=>a.includes(c)!==q.k.includes(c)).length
 return Math.max(0,1-2*diff/options(q).length)
}
const round=x=>Math.round(x*100)/100
function grid(){return '<div class="grid">'+run.ids.map((id,i)=>{let a=run.answers[id],q=resolve(id);return btn(i+1,'go('+i+')',(i===run.i?'now ':'')+(review?point(q,a)===1?'good':'bad':a?'done':''))}).join('')+'</div>'}
function go(i){run.i=i;if(!review)persist();render()}
function pick(v){if(review)return
 let id=run.ids[run.i],q=resolve(id),a=run.answers[id]||''
 let ans=q.multi?(a.includes(v)?a.replace(v,''):[...a,v].sort().join('')):a===v?'':v
 if(ans)run.answers[id]=ans;else delete run.answers[id]
 persist()
 document.querySelectorAll('.keys button').forEach(b=>{b.classList.toggle('selected',ans.includes(b.textContent));b.setAttribute('aria-pressed',ans.includes(b.textContent))})
 $('answered').textContent=Object.keys(run.answers).length;$('grid').innerHTML=grid()
}
function zoom(path){pop.className='zoom';pop.innerHTML=btn('關閉大圖','pop.close()','primary')+'<img src="'+path+'" alt="放大題圖">';pop.showModal();pop.scrollTo(0,0)}
function pic(v,alt){if(!v)return '';let src=g+'/img/'+v[0];return '<div class="wrap"><img class="paper" src="'+src+'" alt="'+alt+'，點擊放大" tabindex="0" onclick="zoom(this.src)" onkeydown="if(event.key===\'Enter\')zoom(this.src)" onerror="this.alt=\'圖片未載入，請連網重新整理\'"></div>'}
function explain(q,a){
 let e=q.e,right=q.multi?q.k.split('').join('、'):q.k.split('').join(' 或 ')
 let text='<div class="advice"><b>你的答案 '+(a||'未作答')+'　正解 '+right+'　'+round(point(q,a))+' 分</b>'
 if(q.multi)text+='<p>漏選 '+([...q.k].filter(c=>!a.includes(c)).join('、')||'無')+'　多選 '+([...a].filter(c=>!q.k.includes(c)).join('、')||'無')+'</p>'
 if(e)text+='<h3>'+esc(e.concept)+'</h3><small>AI 整理，非官方解析</small><ol>'+e.steps.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+Object.entries(e.options).map(([k,t])=>'<p><b>'+k+'　</b>'+esc(t)+'</p>').join('')+(e.trap?'<p><b>容易誤判　</b>'+esc(e.trap)+'</p>':'')
 else text+='<p>解析整理中</p>'
 return text+'</div>'
}
function render(){
 let {i,ids,answers}=run,id=ids[i],q=resolve(id),a=answers[id]||'',c=CAT.find(c=>c.key===id.split(':')[0]),last=i===ids.length-1
 show(`<div class="stage"><div class="spread">${btn(review?'← 成績':'← 暫停練習',review?'result()':'setup(true)','link')}<b>${i+1} / ${ids.length}　已答 <span id="answered">${Object.keys(answers).length}</span></b></div><div class="bar"><div style="width:${100*(i+1)/ids.length}%"></div></div>
 <section class="panel"><div class="spread"><b>${title(c)} · 原卷第 ${q.n} 題</b><span class="tag">${q.multi?'多選':'單選'}</span></div>
 <div class="question">${q.r?'<p>'+esc(q.r)+'</p>':''}${pic(q.ir,'共用題組')}${pic(q.ie,'附表')}${q.ib?(q.plain?'<div class="readable"><p>'+esc(q.plain[0])+'</p>'+q.plain.slice(1).map((s,j)=>'<p><b>'+options(q)[j]+'.</b> '+esc(s)+'</p>').join('')+'</div><details class="facsimile"><summary>查看原題圖片（以原圖為準）</summary>'+pic(q.ib,'試題')+'</details>':pic(q.ib,'試題')):('<p>'+esc(q.s)+'</p>'+q.o.map((s,j)=>'<p>'+options(q)[j]+'. '+esc(s)+'</p>').join(''))}</div>
 <div class="keys">${[...options(q)].map(v=>btn(v,'pick('+arg(v)+')',review?q.k.includes(v)?'good':a.includes(v)?'bad':'':a.includes(v)?'selected':'',review)).join('')}</div>
 ${review?explain(q,a):'<small>再點一次可取消。點題圖可放大。'+(q.multi?'每錯一個選項扣 2/'+options(q).length+' 分，最低 0 分。':'')+'</small>'}
 <div class="actions">${btn('上一題','go('+(i-1)+')','',!i)}${btn(review?'看成績':'交卷',review?'result()':'finish()',last?'primary':'')}${last?'':btn('下一題 →','go('+(i+1)+')','primary')}</div><p>${link(q.u+'#page='+q.p,'官方原卷 PDF 第 '+q.p+' 頁')}</p></section><section class="panel"><b>練習順序</b><div id="grid">${grid()}</div></section></div>`)
}
function finish(){dialog('<h2>確認交卷</h2><p>還有 '+(run.ids.length-Object.keys(run.answers).length)+' 題未答，空白將計為 0 分。</p>'+btn('確認交卷','submitRun()','primary'))}
function submitRun(){
 if(review)return;pop.close();review=true;delete resume[g];save('resume',resume)
 let score=0
 for(let id of run.ids){let v=point(resolve(id),run.answers[id]);score+=v;if(v===1)delete wrong[id];else wrong[id]=1}
 save('wrong',wrong)
 run.score=round(score);hist[g]=[{name:run.name,score:run.score,n:run.ids.length,date:new Date().toLocaleDateString('zh-TW')},...(hist[g]||[])].slice(0,10)
 save('history',hist);result()
}
function result(){
 let misses=run.ids.filter(id=>point(resolve(id),run.answers[id])<1)
 show(`<div class="stage"><div class="banner"><b>${run.name} · 練習成績</b><h1>${run.score} / ${run.ids.length} 分</h1><p>全對 ${run.ids.length-misses.length} 題 · 待訂正 ${misses.length} 題</p></div><section class="panel"><h2>逐題訂正</h2><p>點選題次查看答案與解析。橘色代表未得滿分。</p>${grid()}<div class="actions">${btn('回到選卷','setup(true)')}${btn('本次錯題重練','retry()','primary',!misses.length)}</div></section></div>`)
}
function retry(){run={ids:run.ids.filter(id=>point(resolve(id),run.answers[id])<1),i:0,name:'本次錯題',answers:{}};review=false;persist();render()}
const CACHE='stone-exams-v1'
if(!local&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
async function downloadGroup(){
 if(lock)return
 const k=g,target=$('dl');lock=true
 try{
 if(!navigator.serviceWorker?.controller)throw Error()
 const c=await caches.open(CACHE),ls=data(k)
 await Promise.all(ls.map(load))
 const urls=new Set(ls.map(t=>t.key+'.js'))
 for(let t of ls)for(let b of BANK[t.key])for(let field of ['ib','ir','ie'])if(b[field])urls.add(k+'/img/'+b[field][0])
 let all=[...urls]
 for(let i=0;i<all.length;i+=6){target.textContent='下載中 '+i+' / '+all.length;await Promise.all(all.slice(i,i+6).map(async u=>{if(!await c.match(u))await c.add(u)}))}
 await c.put(k+'/complete',new Response('ok'));target.textContent='已下載，可離線作答。'
 }catch{target.textContent='下載尚未完成。請確認網路與可用空間，重新整理後再試。'}finally{lock=false}
}
home()
