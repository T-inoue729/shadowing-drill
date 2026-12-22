// 共通部品（シャドーイング／韓国語ドリルで同一ファイルを使用）
// 記録フォーマット v2: { v:2, cfg:{...}, miss:{id:1}, s:{key:{n,sum}}, rv:{id:{b:箱,d:次回日}}, days:['YYYY-MM-DD',...], today:{...} }
const Common=(()=>{
const V=2,IV=[1,3,7,14,30];
const fmt=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const today=()=>fmt(new Date()),addDays=(x,n)=>{const t=new Date(x+'T00:00:00');t.setDate(t.getDate()+n);return fmt(t)};
const sh=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 旧形式（v未設定）の記録もここで v2 に移行する
const migrate=(st,def)=>{st=st&&typeof st==='object'?st:{};st.v=V;st.cfg=Object.assign({},def,st.cfg);st.miss=st.miss||{};st.s=st.s||{};st.rv=st.rv||{};st.days=st.days||[];return st};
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
return{V,IV,today,addDays,sh,wait,load,save,fresh,migrate,exportStr,importStr,isDue,review,markDay,streak,pick,acc,backupUI,bindBackup}
})();
