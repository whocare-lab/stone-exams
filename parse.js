// 把純文字變成題目。格式：題目、A～E 選項、「答案：B」、「解析：…」，題與題之間空一行。
function parseBank(text){
 const qs=[],bad=[];let q=null,where='',gap=true;
 const push=()=>{if(!q)return;q.s=q.s.trim();q.o=q.o.map(x=>x.trim());const n=qs.length+bad.length+1;
  if(!q.s)bad.push(`第 ${n} 題沒有題目文字`);else if(q.o.length<2)bad.push(`第 ${n} 題的選項不到 2 個：${q.s.slice(0,14)}…`);else if(!q.k)bad.push(`第 ${n} 題沒有寫答案：${q.s.slice(0,14)}…`);else if([...q.k].some(c=>c.charCodeAt()-65>=q.o.length))bad.push(`第 ${n} 題的答案 ${q.k} 不在選項裡`);
  else{const r={n:qs.length+1,s:q.s,o:q.o,k:q.k};if(q.k.length>1)r.multi=true;if(q.o.length!==4)r.choices='ABCDE'.slice(0,q.o.length);if(q.x.trim())r.e={note:q.x.trim()};qs.push(r)}q=null};
 for(const raw of String(text).replace(/\r/g,'').split('\n')){
  const line=raw.trim();if(!line){gap=true;continue}
  let m;
  if(q&&(m=line.match(/^(?:答案|正解|解答)\s*[:：]?\s*[(（]?\s*([A-Ea-eＡ-Ｅａ-ｅ、,，\s]+)[)）]?\s*$/))){q.k=[...new Set(m[1].normalize('NFKC').toUpperCase().replace(/[^A-E]/g,''))].sort().join('');where='k'}
  else if(q&&(m=line.match(/^(?:解析|詳解|說明)\s*[:：]?\s*(.*)$/))){q.x=m[1];where='x'}
  else if(q&&!q.k&&(m=line.match(/^[(（]?\s*([A-Ea-eＡ-Ｅ])\s*[)）.．、:：\s]\s*(.+)$/))&&m[1].normalize('NFKC').toUpperCase().charCodeAt()-65===q.o.length){q.o.push(m[2]);where='o'}
  else if(!q||(q.k&&(gap||where==='k'))||(gap&&q.o.length>1)){push();q={s:line.replace(/^(?:題目\s*[:：]|\d{1,3}\s*[.．、)）])\s*/,''),o:[],k:'',x:''};where='s'}
  else if(where==='x')q.x+='\n'+line;else if(where==='o')q.o[q.o.length-1]+=line;else q.s+='\n'+line;
  gap=false}
 push();return{qs,bad}}
if(typeof module!=='undefined')module.exports=parseBank;
