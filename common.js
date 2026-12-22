// 共通部品（シャドーイング／韓国語ドリルで同一ファイルを使用）
// 記録フォーマット v2: { v:2, cfg:{...}, miss:{id:1}, s:{key:{n,sum}}, rv:{id:{b:箱,d:次回日}}, days:['YYYY-MM-DD',...], today:{...}, fav:{id:1}, pr:{id:{n,best}} }
const Common=(()=>{
const V=2,IV=[1,3,7,14,30];
const fmt=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const today=()=>fmt(new Date()),addDays=(x,n)=>{const t=new Date(x+'T00:00:00');t.setDate(t.getDate()+n);return fmt(t)};
const sh=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 旧形式（v未設定）の記録もここで v2 に移行する
const migrate=(st,def)=>{st=st&&typeof st==='object'?st:{};st.v=V;st.cfg=Object.assign({},def,st.cfg);st.miss=st.miss||{};st.s=st.s||{};st.rv=st.rv||{};st.days=st.days||[];st.fav=st.fav||{};st.pr=st.pr||{};return st};
const load=(key,def)=>{let o={};try{o=JSON.parse(localStorage.getItem(key)||'{}')}catch(e){}return migrate(o,def)};
const save=(key,st)=>{try{localStorage.setItem(key,JSON.stringify(st))}catch(e){}};
const fresh=(cfg,def)=>migrate({cfg},def);
const exportStr=(app,st)=>JSON.stringify({app,v:V,data:st});
const importStr=(app,str,def)=>{const o=JSON.parse(str),d=o&&o.data?o.data:o;if(o&&o.app&&o.app!==app)throw new Error('app');if(!d||typeof d!=='object'||!d.cfg)throw new Error('format');return migrate(d,def)};
const isDue=(st,id,T)=>!!(st.miss[id]||(st.rv[id]&&st.rv[id].d<=T));
// 復習：正解で間隔が 1→3→7→14→30日 と延び、不正解で翌日に戻る
const review=(st,id,ok,T)=>{const r=st.rv[id]||{b:0};if(ok){r.b=Math.min(5,r.b+1);r.d=addDays(T,IV[r.b-1]);delete st.miss[id]}else{r.b=0;r.d=addDays(T,1);st.miss[id]=1}st.rv[id]=r;return r};
const markDay=(st,T)=>{if(!st.days.includes(T)){st.days.push(T);st.days=st.days.slice(-365)}};
const streak=st=>{let n=0,t=today();if(!st.days.includes(t))t=addDays(t,-1);while(st.days.includes(t)){n++;t=addDays(t,-1)}return n};
// 今日の出題：苦手・期限切れを優先、足りなければ未学習を易しい順（easy が小さい順）で補う
const pick=(st,items,T,n,easy)=>{let L=sh(items.filter(d=>isDue(st,d.id,T))).sort((a,b)=>(st.rv[a.id]||{b:0}).b-(st.rv[b.id]||{b:0}).b).slice(0,n);
 if(L.length<n)L=L.concat(sh(items.filter(d=>!L.includes(d))).sort((a,b)=>(!!st.rv[a.id]-!!st.rv[b.id])||easy(a)-easy(b)).slice(0,n-L.length));return L.map(d=>d.id)};
const acc=(st,k)=>{const z=st.s[k];return z&&z.n?`平均 ${Math.round(z.sum/z.n)}点（${z.n}回）`:'未挑戦'};
// 設定画面のバックアップUI（共通）
const backupUI=()=>`<button class="card" id="ex"><b>記録をコピー</b><span>学習記録を文字列でコピー（機種変更・バックアップ用）</span></button><textarea id="im" placeholder="コピーした記録をここに貼り付けて復元" style="width:100%;height:60px"></textarea><button class="card" id="imb"><b>貼り付けた記録を復元</b></button>`;
const bindBackup=(app,def,getSt,setSt,done)=>{const $=s=>document.querySelector(s);
 $('#ex').onclick=()=>{const t=exportStr(app,getSt());(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>alert('コピーしました')).catch(()=>{$('#im').value=t;alert('下の欄の文字列を全選択してコピーしてください')})};
 $('#imb').onclick=()=>{try{setSt(importStr(app,$('#im').value,def));alert('復元しました');done()}catch(e){alert(e.message==='app'?'別のアプリの記録です。':'記録を読み込めませんでした')}}};

// ことば一覧（発音練習）：クイズではなく、一覧から好きな言葉を選んで、聞く・声に出す・録音して聞き比べる
// A: {DATA,groups:[[id,名前]],gid,text,read,mean,tip,spk,extra?,st,save,say,listen,sim,rec?,recStop?,tok,stop,wait,rate,home}
const words=A=>{const $=s=>document.querySelector(s),app=$('#app'),esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
 let q='',g='all',fo=false,playing=false;const S=()=>A.st();
 const vis=()=>A.DATA.filter(d=>(g==='all'||String(A.gid(d))===g)&&(!fo||S().fav[d.id])&&(!q||[A.text(d),A.read(d),A.mean(d)].join(' ').toLowerCase().includes(q)));
 const prTxt=d=>{const p=S().pr[d.id];return p?`練習 ${p.n}回${p.best!=null?'・最高 '+p.best+'点':''}`:'未練習'};
 function rows(){const L=vis();$('#wl').innerHTML=L.length?L.map(d=>`<button class="card" data-w="${esc(d.id)}"><b class="ko" style="font-size:1.25rem">${esc(A.text(d))}${S().fav[d.id]?' ⭐':''}</b>${A.read(d)?`<span>${esc(A.read(d))}</span>`:''}<em>${esc(A.mean(d))}　／　${prTxt(d)}</em></button>`).join(''):'<p class="foot">該当する言葉がありません。</p>';
  $('#cnt').textContent=L.length+'語';document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>detail(b.dataset.w))}
 function list(){A.stop();playing=false;
  app.innerHTML=`<div class="bar"><a href="#" id="bk">← ホーム</a><span>ことば一覧</span></div><h1>📚 ことば一覧<small>好きな言葉を選んで、発音を練習</small></h1><input id="q" type="search" placeholder="検索（言葉・読み・日本語）" value="${esc(q)}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;margin-bottom:8px"><div id="ch" style="display:flex;flex-wrap:wrap;gap:6px"></div><div class="row"><button class="play" id="pa">▶ 表示中を順に再生</button><button class="play" id="fv"></button></div><p class="foot" id="cnt"></p><div id="wl"></div>`;
  const chips=()=>{$('#ch').innerHTML=[['all','すべて'],...A.groups].map(x=>`<button class="hb${g===String(x[0])?' sel':''}" data-c="${esc(x[0])}" style="width:auto;padding:6px 10px">${esc(x[1])}</button>`).join('');document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{g=b.dataset.c;chips();rows()})};
  const fvl=()=>{$('#fv').textContent=fo?'⭐ すべて表示':'⭐ マイリストだけ'};
  $('#bk').onclick=e=>{e.preventDefault();A.stop();A.home()};$('#q').oninput=e=>{q=e.target.value.trim().toLowerCase();rows()};
  $('#fv').onclick=()=>{fo=!fo;fvl();rows()};chips();fvl();rows();
  $('#pa').onclick=async()=>{const b=$('#pa');if(playing){playing=false;A.stop();b.textContent='▶ 表示中を順に再生';return}
   playing=true;b.textContent='■ 停止';const my=A.tok();
   for(const d of vis()){if(!playing||A.tok()!==my)break;const e=document.querySelector(`[data-w="${d.id}"]`);if(e){document.querySelectorAll('[data-w]').forEach(x=>x.style.outline='');e.style.outline='2px solid var(--ac)';e.scrollIntoView&&e.scrollIntoView({block:'center'})}
    await A.say(A.spk(d),A.rate());if(!playing||A.tok()!==my)break;await A.wait(700)}
   if(A.tok()===my){playing=false;const bb=$('#pa');if(bb)bb.textContent='▶ 表示中を順に再生'}}}
 function detail(id){A.stop();playing=false;const d=A.DATA.find(x=>String(x.id)===String(id)),L=vis(),i=L.findIndex(x=>x.id===d.id),my=A.tok(),alive=()=>A.tok()===my,gn=(A.groups.find(x=>String(x[0])===String(A.gid(d)))||['',''])[1];
  app.innerHTML=`<div class="bar"><a href="#" id="bk">← 一覧へ</a><span>${i>=0?(i+1)+' / '+L.length:''}</span></div><div class="q"><small>${esc(gn)}</small><div class="ko" style="font-size:2rem;margin:6px 0">${esc(A.text(d))}</div>${A.read(d)?`<div class="ka">${esc(A.read(d))}</div>`:''}<div>${esc(A.mean(d))}</div><small style="text-align:left">${esc(A.tip(d))}</small>${A.extra?A.extra(d):''}<p class="foot" id="pr"></p></div><div class="row"><button class="play" id="p1">▶ 聞く</button><button class="play" id="p2">▶ ゆっくり</button></div><button class="play" id="p3">🎤 声に出して、一致度を見る</button>${A.rec?'<button class="play" id="p4">🎙 お手本のあとに録音して聞き比べ</button><div id="rc"></div>':''}<div id="fb" aria-live="polite"></div><div class="row"><button class="play" id="fv"></button></div><div class="row"><button id="pv" ${i>0?'':'disabled'}>◀ 前の言葉</button><button id="nx" ${i>=0&&i<L.length-1?'':'disabled'}>次の言葉 ▶</button></div>`;
  const upd=()=>{$('#pr').textContent=prTxt(d);$('#fv').textContent=S().fav[d.id]?'⭐ マイリストから外す':'☆ マイリストに追加'};upd();
  const bump=m=>{const p=S().pr[d.id]=S().pr[d.id]||{n:0,best:null};p.n++;if(m!=null)p.best=Math.max(p.best||0,m);A.save();upd()};
  $('#bk').onclick=e=>{e.preventDefault();A.stop();list()};$('#p1').onclick=()=>A.say(A.spk(d),A.rate());$('#p2').onclick=()=>A.say(A.spk(d),.6);
  $('#fv').onclick=()=>{const s=S();s.fav[d.id]?delete s.fav[d.id]:(s.fav[d.id]=1);A.save();upd()};
  $('#pv').onclick=()=>detail(L[i-1].id);$('#nx').onclick=()=>detail(L[i+1].id);
  $('#p3').onclick=async()=>{const fb=$('#fb');fb.innerHTML='<div class="exp g">🎤 声に出してください…（6秒）</div>';if(A.rec)$('#p4').disabled=true;const r=await A.listen();if(!alive())return;if(A.rec)$('#p4').disabled=false;
   if(r===null){fb.innerHTML='<div class="exp b">この端末は音声認識に未対応です。お手本をまねして言ってみましょう。</div><button class="play" id="dn">✓ 練習した</button>';$('#dn').onclick=()=>{bump(null);fb.innerHTML='<div class="exp g">練習回数を記録しました。</div>'};return}
   if(!r.length){fb.innerHTML='<div class="exp b">声を認識できませんでした。もう一度、はっきり話してみましょう。</div>';return}
   const m=Math.max(...r.map(t=>A.sim(t,A.spk(d))));bump(m);fb.innerHTML=`<div class="exp ${m>=70?'g':'b'}">認識結果：${esc(r[0])}<br>一致度 ${m}点　${m>=70?'いい発音です！':'もう一度、「ゆっくり」を聞いてまねしてみましょう。'}</div>`};
  if(A.rec){let clip='';const ids=['p1','p2','p3'];$('#p4').onclick=async()=>{const b=$('#p4');if(A.recStop()){return}
   ids.forEach(x=>$('#'+x).disabled=true);b.disabled=true;$('#rc').innerHTML='<div class="exp g">🔊 お手本のあと、録音が始まります（あなたの番）</div>';
   await A.say(A.spk(d),A.rate());if(!alive())return;
   b.disabled=false;b.textContent='■ 止める（6秒で自動停止）';$('#rc').innerHTML='<div class="exp g">🎙 あなたの番です。声に出してください！</div>';
   const rr=await A.rec(6000);if(!alive())return;ids.forEach(x=>$('#'+x).disabled=false);b.textContent='🎙 録音し直す';
   if(rr.err){$('#rc').innerHTML=`<div class="exp b">${esc(rr.err)}</div>`;return}
   if(clip)URL.revokeObjectURL(clip);clip=rr.url;bump(null);const ply=()=>new Audio(clip).play().catch(()=>{});
   $('#rc').innerHTML='<div class="exp g">録音できました。お手本と聞き比べましょう。</div><div class="row"><button class="play" id="c1">▶ お手本</button><button class="play" id="c2">▶ 自分の声</button></div><button class="play" id="c3">▶▶ 続けて聞き比べ（お手本→自分）</button>';
   $('#c1').onclick=()=>A.say(A.spk(d),A.rate());$('#c2').onclick=()=>{window.speechSynthesis&&speechSynthesis.cancel();ply()};$('#c3').onclick=async()=>{await A.say(A.spk(d),A.rate());if(alive()){await A.wait(400);ply()}}}}}
 return{list,detail}};
return{words,V,IV,today,addDays,sh,wait,load,save,fresh,migrate,exportStr,importStr,isDue,review,markDay,streak,pick,acc,backupUI,bindBackup}
})();
