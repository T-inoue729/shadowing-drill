const $=s=>document.querySelector(s),KEY='shadowing-v1',app=$('#app');
const DEF={rate:.9,twice:1,hide:1,sc:'すべて'};
let st=Common.load(KEY,DEF);
const save=()=>Common.save(KEY,st);
const sh=Common.sh;
const wait=Common.wait;
const tts='speechSynthesis'in window,SR=window.SpeechRecognition||window.webkitSpeechRecognition;let tok=0;const hooks=[];
const SC=['すべて',...new Set(DATA.map(d=>d.ph))];
// 文の長さ（語数）で5ステージに自動分類。DATA に文を足すだけで該当ステージに入る
const STG=[[1,'ひとこと','2〜3語','例：Excuse me.'],[2,'短文','4〜5語','例：Can you help me?'],[3,'ふつう','6〜7語','例：Can I have a glass of water?'],[4,'やや長め','8〜9語','例：Do you have this in a larger size?'],[5,'長文','10語以上','例：Could you tell me how to get to the station?']];
const stage=d=>{const n=d.t.split(/\s+/).length;return n<=3?1:n<=5?2:n<=7?3:n<=9?4:5};
function voice(){const v=tts?speechSynthesis.getVoices().filter(x=>/^en/i.test(x.lang)):[],us=v.filter(x=>/en[-_]US/i.test(x.lang));return(us.find(x=>x.localService)||us[0]||v[0])}
// 読み上げ。終了時に再生にかかった時間(ms)を返す
const say=(t,rate)=>new Promise(res=>{if(!tts)return res(0);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';const v=voice();if(v)u.voice=v;u.rate=rate;let t0=0;u.onstart=()=>t0=Date.now();u.onend=()=>res(t0?Date.now()-t0:0);u.onerror=()=>res(0);speechSynthesis.speak(u)});
const stop=()=>{tok++;hooks.splice(0).forEach(f=>f());tts&&speechSynthesis.cancel()};
const acc=k=>Common.acc(st,k);
const norm=s=>s.toLowerCase().replace(/[’‘']/g,'').replace(/\b10\b/g,'ten').replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean);
function lcs(a,b){const n=a.length,m=b.length,d=[];for(let i=0;i<=n;i++){d[i]=Array(m+1).fill(0)}
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);
 const ok=[];let i=n,j=m;while(i>0&&j>0){if(a[i-1]===b[j-1]){ok[i-1]=1;i--;j--}else if(d[i-1][j]>=d[i][j-1])i--;else j--}return ok}
// 採点：単語の正確さ60% ＋ リズム20% ＋ 連結・脱落ポイント20%（音声認識にもとづく目安）
function grade(d,r){const ws=d.t.split(/\s+/),tk=ws.map(w=>norm(w).join('')),heard=norm(r.tr);if(!heard.length)return null;
 const ok=lcs(tk,heard),acc=Math.round(100*ok.filter(Boolean).length/tk.length);
 let rh=null;if(r.t1&&r.t2>r.t1&&r.ms)rh=Math.round(Math.max(0,100-Math.abs(1-(r.t2-r.t1)/r.ms)*150));
 const pts=d.pts.map(p=>{const pw=norm(p[0]);let s=-1;for(let i=0;i+pw.length<=tk.length&&s<0;i++)if(pw.every((w,j)=>tk[i+j]===w))s=i;return[p,s<0?'－':pw.every((_,j)=>ok[s+j])?'○':'△']});
 const lk=pts.length?Math.round(100*pts.filter(x=>x[1]==='○').length/pts.length):null;
 const P=[[acc,.6],[rh,.2],[lk,.2]].filter(x=>x[0]!==null),total=Math.round(P.reduce((a,x)=>a+x[0]*x[1],0)/P.reduce((a,x)=>a+x[1],0));
 return{ws,ok,acc,rh,lk,pts,total}}
// お手本の再生と同時に録音・音声認識。どちらかが使えれば続行
async function shadow(d,rate){let tr='',t1=0,t2=0,rc=null,rec=null,mic=null,ch=[],url='';
 if(SR)try{rc=new SR();rc.lang='en-US';rc.interimResults=true;rc.continuous=true;rc.onresult=e=>{tr=[...e.results].map(r=>r[0].transcript).join(' ');const n=Date.now();t1=t1||n;t2=n};rc.onerror=()=>{};rc.start()}catch(e){rc=null}
 try{mic=await navigator.mediaDevices.getUserMedia({audio:true});rec=new MediaRecorder(mic);rec.ondataavailable=e=>e.data.size&&ch.push(e.data);rec.start()}catch(e){rec=null}
 if(!rc&&!rec)return null;
 const dur=await say(d.t,rate);await wait(1500);
 if(rc)try{rc.stop()}catch(e){}
 if(rec&&rec.state!=='inactive'){await new Promise(r=>{rec.onstop=r;rec.stop()});mic.getTracks().forEach(t=>t.stop());url=URL.createObjectURL(new Blob(ch,{type:rec.mimeType||'audio/mp4'}))}
 await wait(700);return{tr,t1,t2,ms:dur,url}}
// 英語の音声認識と一致度（単語の一致率）
const SR0=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(){return new Promise(res=>{if(!SR0)return res(null);let t=[],r;try{r=new SR0()}catch(e){return res(null)}
 r.lang='en-US';r.maxAlternatives=3;r.onresult=e=>{t=[...e.results[0]].map(a=>a.transcript)};r.onend=()=>res(t);r.onerror=()=>res(t);
 try{r.start()}catch(e){return res(null)}setTimeout(()=>{try{r.stop()}catch(e){}setTimeout(()=>res(t),1500)},6000)})}
const sim=(a,b)=>{a=norm(a);b=norm(b);return a.length&&b.length?Math.round(100*lcs(b,a).filter(Boolean).length/b.length):0};
const tdy=Common.today,wc=d=>d.t.split(/\s+/).length;
function dcard(){const T=tdy(),S=st.today,done=S&&S.d===T&&S.i>=S.ids.length,nd=DATA.filter(d=>Common.isDue(st,d.id,T)).length;
 return `<button class="card" id="dy" style="border:2px solid var(--ac)"><b>📅 今日の5問${done?'　✓ 完了':''}</b><span>苦手な文から、毎日5問だけ復習</span><em>連続 ${Common.streak(st)}日　復習待ち ${nd}文</em></button>`}
function home(){stop();const nm=Object.keys(st.miss).length;
 app.innerHTML=`<h1>シャドーイング<small>日常会話を聞いて、追いかけて、採点する</small></h1>${tts?'':'<p class="exp b">この端末は音声合成に未対応です。</p>'}${dcard()}<div class="rv"><b>はじめての方へ</b><div class="row"><button class="play" data-st="1">① 音のルール</button><button class="play" data-st="2">② ステージ1</button><button class="play" data-st="3">③ 今日の5問</button></div></div>
 <div class="menu"><button class="card" id="wd"><b>📚 ことば一覧（発音練習）</b><span>好きな言葉を選んで、聞く・声に出す・録音して聞き比べ</span><em>${DATA.length}語</em></button>${STG.map(g=>`<button class="card" data-g="${g[0]}"><b>ステージ${g[0]}：${g[1]}（${g[2]}）</b><span>${g[3]}</span><em>${acc('g'+g[0])}　${DATA.filter(d=>stage(d)===g[0]).length}文</em></button>`).join('')}<button class="card" id="rv" ${nm?'':'disabled'}><b>苦手の復習（70点未満）</b><span>全ステージから出題（70点以上で消えます）</span><em>${nm?nm+'文が復習待ち':'復習する文はありません'}</em></button></div>
 <p class="foot">※ 採点は音声認識にもとづく目安です。端末・ブラウザによっては認識にネット接続が必要です（お手本の再生と録音はオフラインでも使えます）。イヤホン推奨。</p><p class="foot"><a href="#" id="cf">⚙ 設定</a>　<a href="#" id="rl">音の変化のルール</a></p>`;
 $('#dy').onclick=()=>daily();$('#wd').onclick=()=>WORDS.list();document.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{const k=b.dataset.st;k==='1'?rules():k==='2'?run(1):daily()});
 document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>run(+b.dataset.g));$('#rv').onclick=()=>run(0,1);
 $('#cf').onclick=e=>{e.preventDefault();settings()};$('#rl').onclick=e=>{e.preventDefault();rules()}}
function settings(){const c=st.cfg;app.innerHTML=`<div class="bar"><a href="#" id="bk">← ホーム</a><span>設定</span></div><h1>⚙ 設定</h1><div class="set">音声の速度 <select id="rt">${[.6,.7,.8,.9,1,1.1,1.2].map(r=>`<option ${r==c.rate?'selected':''}>${r}</option>`).join('')}</select></div><div class="set"><label><input type="checkbox" id="tw" ${c.twice?'checked':''}> 最初にゆっくりも聞く</label></div><div class="set"><label><input type="checkbox" id="hd" ${c.hide?'checked':''}> 英文を隠して聞く</label></div><div class="set">場面 <select id="sc">${SC.map(p=>`<option ${p===c.sc?'selected':''}>${p}</option>`).join('')}</select></div><button class="card" id="tst"><b>音声テスト</b><span>Nice to meet you. を再生します</span></button>${Common.backupUI()}<p class="foot"><a href="#" id="rs">記録をリセット</a></p>`;
 $('#bk').onclick=e=>{e.preventDefault();home()};const cf=()=>{c.rate=+$('#rt').value;c.twice=+$('#tw').checked;c.hide=+$('#hd').checked;c.sc=$('#sc').value;save()};['rt','tw','hd','sc'].forEach(i=>$('#'+i).onchange=cf);
 $('#tst').onclick=()=>say("Nice to meet you. I'm glad to see you.",c.rate);
 Common.bindBackup('shadowing',DEF,()=>st,v=>{st=v;save()},home);
 $('#rs').onclick=e=>{e.preventDefault();if(confirm('記録を消しますか？')){st=Common.fresh(c,DEF);save();home()}}}
// 今日の5問：韓国語ドリルと同じ仕組み（苦手・期限切れを優先、足りなければ新しい文を短い順に補充）
function daily(fresh){stop();const T=tdy(),c=st.cfg,my=tok,alive=()=>my===tok;
 if(fresh||!st.today||st.today.d!==T){st.today={d:T,ids:Common.pick(st,DATA,T,5,wc),i:0,ok:0};save()}
 const S=st.today,L=S.ids.map(id=>DATA.find(d=>d.id===id));
 const item=async()=>{if(!alive())return;if(S.i>=L.length)return end();const d=L[S.i],A=S.i%2===0,opts=sh([d,...sh(DATA.filter(x=>x.id!==d.id&&x.j!==d.j)).slice(0,3)]);
  app.innerHTML=`<div class="bar"><a href="#" id="bk">← 戻る</a><span>今日の5問　${S.i+1} / ${L.length}</span></div><div class="q"><small>${st.rv[d.id]?'復習'+(st.miss[d.id]?'（苦手）':''):'新しい文'}</small><div>${A?'🔊 聞いて、意味を選んでください':`<b>${d.j}</b><br><small style="text-align:left">英語はどれ？</small>`}</div></div>${A?'<button class="play" id="pl">▶ もう一度聞く</button>':''}<div class="ch" id="cc">${opts.map((x,j)=>`<button data-j="${j}">${'ABCD'[j]}. ${A?x.j:x.t}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`;
  $('#bk').onclick=e=>{e.preventDefault();stop();home()};if(A)$('#pl').onclick=()=>say(d.t,c.rate);
  document.querySelectorAll('#cc button').forEach(b=>b.onclick=()=>{const g=opts[+b.dataset.j]===d;document.querySelectorAll('#cc button').forEach((x,k)=>{x.disabled=true;if(opts[k]===d)x.classList.add('ok');else if(x===b)x.classList.add('ng')});
   const r=Common.review(st,d.id,g,T);if(g)S.ok++;S.i++;Common.markDay(st,T);save();
   $('#fb').innerHTML=`<div class="exp ${g?'g':'b'}"><b>${g?'正解！':'おしい！'}</b>　${g?'次の復習は '+Common.IV[r.b-1]+'日後':'明日もう一度出ます'}<br><b>${d.t}</b><br>${d.j}<br>${d.pts.map(p=>p[0]+'：'+p[1]).join('<br>')}<br>${d.e}</div><div class="row"><button class="play" id="rp">▶ 聞く</button></div><button class="next">${S.i<L.length?'次へ':'結果を見る'}</button>`;
   $('#rp').onclick=()=>say(d.t,c.rate);$('.next').onclick=item;say(d.t,c.rate)});
  if(A)await say(d.t,c.rate)};
 const end=()=>{Common.markDay(st,T);save();app.innerHTML=`<h1>今日の5問<small>おつかれさまでした</small></h1><p class="score">${S.ok} / ${L.length}</p><p>連続 <b>${Common.streak(st)}</b> 日</p>${L.map(d=>{const r=st.rv[d.id]||{b:0};return`<div class="rv"><b>${d.t}</b><br>${d.j}　<small>${r.b?'次の復習：'+Common.IV[r.b-1]+'日後':'明日もう一度'}</small></div>`}).join('')}<div class="row"><button class="card" id="more">もう5問</button><button class="card" id="hm">ホームへ</button></div><p class="foot">正解を重ねるほど、復習の間隔がのびます（1→3→7→14→30日）。</p>`;$('#more').onclick=()=>daily(true);$('#hm').onclick=home};
 item()}
function rules(){app.innerHTML=`<div class="bar"><a href="#" id="bk">← 戻る</a><span>音の変化のルール</span></div><h1>音の変化のルール</h1>${RULES.map(r=>`<div class="rv"><span class="tag">${r[0]}</span><p style="margin:.4em 0">${r[1]}</p></div>`).join('')}`;$('#bk').onclick=e=>{e.preventDefault();home()}}
function run(level,rv){const c=st.cfg;stop();const L=sh(DATA.filter(d=>rv?st.miss[d.id]:stage(d)===level&&(c.sc==='すべて'||d.ph===c.sc))).slice(0,8);if(!L.length){alert('この条件の文がありません。場面を「すべて」にしてください。');return home()}
 const my=tok,alive=()=>my===tok;let i=0;const sc=[],weak=[];
 const item=async()=>{if(!alive())return;if(i>=L.length)return end();const d=L[i];
  app.innerHTML=`<div class="bar"><a href="#" id="bk">← 戻る</a><span>${level?'ステージ'+level:'復習'}　${i+1} / ${L.length}</span></div><div class="q"><span class="tag">${d.ph}</span><span id="stt"></span><div id="en" class="en ${c.hide?'hid':''}">${d.t}<small>${d.j}</small></div><small>英文をタップで表示／非表示</small></div><div id="ac"></div><div id="fb" aria-live="polite"></div>`;
  const stt=$('#stt'),en=$('#en');$('#bk').onclick=e=>{e.preventDefault();stop();home()};en.onclick=()=>en.classList.toggle('hid');
  stt.textContent='　🔊 聞いてください';await say(d.t,c.rate);if(!alive())return;
  if(c.twice){await wait(700);if(!alive())return;stt.textContent='　🔊 ゆっくり';await say(d.t,.7);if(!alive())return}
  stt.textContent='　準備ができたら開始';
  $('#ac').innerHTML=`<button class="play" id="rp">▶ もう一度聞く</button><button class="play" id="go">🎤 シャドーイング開始</button><p class="foot">お手本を少し遅れて追いかけて声に出します。</p>`;$('#rp').onclick=()=>say(d.t,c.rate);
  if(!await new Promise(r=>{hooks.length=0;hooks.push(()=>r(0));$('#go').onclick=()=>r(1)}))return;
  $('#ac').innerHTML='';stt.textContent='　🎤 追いかけて声に出そう';
  const r=await shadow(d,c.rate);if(!alive())return;stt.textContent='';const g=r&&grade(d,r);en.className='en';
  en.innerHTML=(g?g.ws.map((w,j)=>`<span class="${g.ok[j]?'gd':'bd'}">${w}</span>`).join(' '):d.t)+`<small>${d.j}</small>`;
  let body;if(g){const z=st.s['g'+level]=st.s['g'+level]||{n:0,sum:0},y=st.s[d.ph]=st.s[d.ph]||{n:0,sum:0};z.n++;z.sum+=g.total;y.n++;y.sum+=g.total;sc.push(g.total);
   if(g.total<70){st.miss[d.id]=1;weak.push(d)}else delete st.miss[d.id];save();
   body=`<div class="exp ${g.total>=70?'g':'b'}"><div class="score">${g.total}点</div><div class="sc3"><div>単語の正確さ<b>${g.acc}</b></div><div>リズム<b>${g.rh??'－'}</b></div><div>連結・脱落<b>${g.lk??'－'}</b></div></div><span class="foot">赤い下線は聞き取れなかった語です。</span></div>`
   +`<div class="rv"><b>リンキング・脱落のポイント</b>${g.pts.map(([p,s])=>`<div class="pt"><b>${s}</b><div><b>${p[0]}</b>　${p[1]}</div></div>`).join('')}<span class="foot">○ 認識された　△ 聞き取れず（崩し方・明瞭さを確認）</span></div>`}
  else body=`<div class="exp b">${r?'声を認識できませんでした。もう少し大きな声で、イヤホンを使って試してください。':'マイクまたは音声認識を使えませんでした。許可とブラウザ（Safari/Chrome）を確認してください。録音・採点なしで、お手本の聞き取りだけ練習できます。'}</div>`;
  $('#fb').innerHTML=`${body}<div class="exp g">${d.e}</div><div class="row"><button class="play" id="m1">▶ お手本</button><button class="play" id="m2" ${r&&r.url?'':'disabled'}>▶ 自分の声</button></div><button class="next">${i+1<L.length?'次へ':'結果を見る'}</button>`;
  $('#m1').onclick=()=>say(d.t,c.rate);$('#m2').onclick=()=>{tts&&speechSynthesis.cancel();new Audio(r.url).play().catch(()=>{})};$('.next').onclick=()=>{i++;item()}};
 const end=()=>{stop();const av=sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length):null;app.innerHTML=`<h1>結果<small>${level?'ステージ'+level:'復習'}</small></h1><p class="score">${av===null?'－':av+'点'}</p>${weak.length?`<h2>70点未満の文（復習リストに追加）</h2>${weak.map(d=>`<div class="rv"><span class="tag">${d.ph}</span> <b>${d.t}</b>　${d.j}<br>${d.pts.map(p=>p[0]+'：'+p[1]).join('<br>')}</div>`).join('')}`:'<p>よくできました！</p>'}<div class="row"><button class="card" id="ag">もう一度</button><button class="card" id="hm">ホームへ</button></div>`;$('#ag').onclick=()=>run(level,rv);$('#hm').onclick=home};
 item()}
// ことば一覧（発音練習）：共通部品 Common.words（録音の聞き比べは練習画面側にあります）
const WORDS=Common.words({DATA,groups:STG.map(g=>[g[0],g[1]+'（'+g[2]+'）']),gid:stage,text:d=>d.t,read:d=>'',mean:d=>d.j,tip:d=>d.e,spk:d=>d.t,
 extra:d=>`<div class="rv" style="margin-top:8px;text-align:left"><b>リンキング・脱落のポイント</b>${d.pts.map(p=>`<div class="pt"><div><b>${p[0]}</b>　${p[1]}</div></div>`).join('')}</div>`,
 st:()=>st,save,say,listen,sim,tok:()=>tok,stop,wait,rate:()=>st.cfg.rate,home:()=>home()});
home();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
