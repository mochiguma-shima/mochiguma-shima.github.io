/* もちぐまの島 v3 */
const $=s=>document.querySelector(s);
const W=1672,H=941, KEY='mochiguma-island';
const DEV=new URLSearchParams(location.search).has('dev') && ['localhost','127.0.0.1'].includes(location.hostname); if(DEV) document.body.classList.add('devmode');
const S=Object.assign({done:0,log:[],island:0},JSON.parse(localStorage.getItem(KEY)||'{}'));
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
const HAS=new Set(window.ASSETS||[]);
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ================= 季節と時刻 ================= */
function timeOfDay(){ const v=$('#devTime').value; if(v) return v; const h=new Date().getHours(); return (h>=6&&h<17)?'day':'night'; }
function season(){ const v=$('#devSeason').value; if(v) return v; const m=new Date().getMonth()+1; return (m===12||m<=2)?'winter':(m<=5?'spring':'normal'); }
/* 絵の種類：昼は「day」、夜は季節（winter / spring / night） */
function variant(){ if(timeOfDay()==='day') return 'day'; const s=season(); return s==='normal'?'night':s; }
/* 名前の決まり：img/<base>_<variant>.jpg が無ければ img/<base>_night.jpg、それも無ければ img/<base>.jpg */
function img(base,v=variant()){ for(const n of [`${base}_${v}.jpg`,`${base}_night.jpg`,`${base}.jpg`]) if(HAS.has(n)) return 'img/'+n; return 'img/'+base+'.jpg'; }

/* ================= 島と建物 ================= */
/* need は「ぜんぶで何回の集中で建つか」。1日目だけ速く、あとは1日1つくらい（1日4回と仮定） */
const ISLANDS=[
  {id:'island1', name:'もちぐまの島', buildings:[
    {id:'home',  name:'丘の家',  need:0, x:830, y:185,rx:170,ry:120,room:'home'},
    {id:'books', name:'本屋',    need:1, x:645, y:500,rx:135,ry:110,room:'books'},
    {id:'light', name:'灯台',    need:4, x:240, y:405,rx:95, ry:135,room:'light'},
    {id:'bakery',name:'パン屋',  need:8, x:1010,y:465,rx:150,ry:115,room:'bakery'},
    {id:'dome',  name:'天文台',  need:12,x:1160,y:230,rx:110,ry:105,room:'dome'},
    {id:'houses',name:'坂の家々',need:16,x:1300,y:420,rx:150,ry:100,room:'houses'},
    {id:'pier',  name:'港の桟橋',need:20,x:1080,y:650,rx:200,ry:110, boat:true},
  ]},
  {id:'island2', name:'花と湯けむりの島', buildings:[
    {id:'i2pier',  name:'港の小屋',  need:20,x:930, y:730,rx:190,ry:100,room:'i2pier'},
    {id:'cafe',    name:'喫茶店',    need:24,x:500, y:580,rx:190,ry:120,room:'cafe'},
    {id:'mill',    name:'風車',      need:28,x:400, y:300,rx:110,ry:130,room:'mill'},
    {id:'bridge',  name:'つり橋',    need:32,x:860, y:420,rx:140,ry:75,room:'bridge'},
    {id:'green',   name:'温室',      need:36,x:1240,y:410,rx:160,ry:110,room:'green'},
    {id:'flowers', name:'花畑',      need:40,x:1250,y:560,rx:170,ry:70,room:'flowers'},
    {id:'inn',     name:'温泉宿',    need:44,x:900, y:160,rx:230,ry:120,room:'inn'},
  ]},
];
const isl=()=>ISLANDS[S.island], built=b=>S.done>=b.need;
const islandDone=i=>ISLANDS[i].buildings.length>0 && ISLANDS[i].buildings.every(built);
const unlockedIslands=()=>{ let n=1; for(let i=0;i<ISLANDS.length-1;i++){ if(islandDone(i)&&ISLANDS[i+1].buildings.length) n=i+2; else break; } return n; };
function nextB(){ for(const I of ISLANDS) for(const b of I.buildings) if(!built(b)) return {b,I}; return null; }

/* ================= 部屋 ================= */
const ROOMS={
  home:  {title:'丘の家の勉強部屋',    focus:'room_home_focus', rest:'room_home_rest', fx:'home'},
  light: {title:'灯台のてっぺんの部屋', focus:'room_light_focus', rest:'room_light_rest', fx:'rain', steam:[1255,560]},
  books: {title:'本屋の屋根裏',        focus:'room_books_focus', rest:'room_books_rest', fx:'dust'},
  bakery:{title:'パン屋の2階',         focus:'room_bakery_focus',rest:'room_bakery_rest',fx:'steam'},
  dome:  {title:'天文台のドーム',      focus:'room_dome_focus',  rest:'room_dome_rest',  fx:'stars'},
  houses:{title:'坂の上の屋根裏', focus:'room_houses_focus', rest:'room_houses_rest', fx:'dust'},
  i2pier:{title:'港の小屋', focus:'room_i2pier_focus', rest:'room_i2pier_rest', fx:'dust'},
  cafe:{title:'喫茶店の窓際', focus:'room_cafe_focus', rest:'room_cafe_rest', fx:'steam'},
  mill:{title:'風車小屋', focus:'room_mill_focus', rest:'room_mill_rest', fx:'dust'},
  bridge:{title:'小川のあずまや', focus:'room_bridge_focus', rest:'room_bridge_rest', fx:'fireflies'},
  green:{title:'ガラスの温室', focus:'room_green_focus', rest:'room_green_rest', fx:'fireflies'},
  flowers:{title:'花畑のテーブル', focus:'room_flowers_focus', rest:'room_flowers_rest', fx:'fireflies'},
  inn:{title:'温泉宿の和室', focus:'room_inn_focus', rest:'room_inn_rest', fx:'steam'},
};
let roomKey=S.room&&ROOMS[S.room]?S.room:'home';
const HOME_REST_EXTRA=['home_rest_bread','home_rest_blanket','home_rest_stretch'];
let restImg=null;
function chooseRest(){
  const r=ROOMS[roomKey];
  if(roomKey==='home' && variant()==='night'){ const opts=[r.rest,...HOME_REST_EXTRA].filter(b=>HAS.has(b+'.jpg')||HAS.has(b+'_night.jpg')); restImg=img(pick(opts)); }
  else restImg=img(r.rest);
}
function setRoom(){ const r=ROOMS[roomKey]; try{ ['','_day','_winter','_spring'].forEach(s=>{ mochiImg(`mochi_${roomKey}${s}.png`); mochiImg(`mochi_${roomKey}${s}_pen.png`); }); }catch(e){} $('#roomA').src=img(r.focus); if(!restImg) chooseRest(); $('#roomB').src=restImg; $('#title').textContent=r.title; setRest(mode==='break'||mode==='record'); }
function setRest(on){ $('#roomB').style.opacity=on?1:0; }

/* ================= 島の描画 ================= */
const ictx=$('#islandCanvas').getContext('2d');
const mask=document.createElement('canvas'); mask.width=W; mask.height=H; const mctx=mask.getContext('2d');
const layer=document.createElement('canvas'); layer.width=W; layer.height=H; const lctx=layer.getContext('2d');
const reveal={}; const imgCache={};
function im(src){ if(!imgCache[src]){ const i=new Image(); i.src=src; imgCache[src]=i; } return imgCache[src]; }
function islandImgs(){ const I=isl(); return [im(img(I.id+'_start')), im(img(I.id+'_full'))]; }
function drawIsland(now){
  requestAnimationFrame(drawIsland);
  if(!onIsland) return;
  const [a,b]=islandImgs(); if(!a.complete||!b.complete) return;
  ictx.drawImage(a,0,0,W,H); mctx.clearRect(0,0,W,H);
  isl().buildings.forEach(bd=>{ const r=reveal[bd.id]||0; if(r<=0) return;
    mctx.save(); mctx.translate(bd.x,bd.y); mctx.scale(bd.rx/100,bd.ry/100);
    const g=mctx.createRadialGradient(0,0,10,0,0,100); g.addColorStop(0,`rgba(0,0,0,${r})`); g.addColorStop(.7,`rgba(0,0,0,${r})`); g.addColorStop(1,'rgba(0,0,0,0)');
    mctx.fillStyle=g; mctx.beginPath(); mctx.arc(0,0,100,0,7); mctx.fill(); mctx.restore(); });
  lctx.globalCompositeOperation='source-over'; lctx.clearRect(0,0,W,H); lctx.drawImage(b,0,0,W,H);
  lctx.globalCompositeOperation='destination-in'; lctx.drawImage(mask,0,0); ictx.drawImage(layer,0,0);
  isl().buildings.forEach(bd=>{ const r=reveal[bd.id]||0; if(r>0&&r<1){ ictx.save(); ictx.globalCompositeOperation='screen';
    const g=ictx.createRadialGradient(bd.x,bd.y,0,bd.x,bd.y,bd.rx*1.3); g.addColorStop(0,`rgba(255,215,140,${.55*(1-r)})`); g.addColorStop(1,'rgba(255,215,140,0)');
    ictx.fillStyle=g; ictx.fillRect(bd.x-bd.rx*1.4,bd.y-bd.ry*1.6,bd.rx*2.8,bd.ry*3.2); ictx.restore(); }});
  if(variant()!=='day'){ const tt=now/1000; ictx.save(); ictx.globalCompositeOperation='screen';
    for(let i=0;i<26;i++){ const x=(i*137)%W, y=760+((i*53)%170); ictx.fillStyle=`rgba(255,220,150,${.12+.12*Math.sin(tt*1.7+i)})`; ictx.fillRect(x+Math.sin(tt+i)*6,y,18,2); }
    ictx.restore(); }
}
let pendingReveal=[];
function initReveal(){ ISLANDS.forEach(I=>I.buildings.forEach(b=>{ if(!pendingReveal.includes(b.id)) reveal[b.id]=built(b)?1:0; })); }
function playReveal(){
  const here=pendingReveal.filter(id=>isl().buildings.some(b=>b.id===id));
  here.forEach(id=>{ const st=performance.now()+700; reveal[id]=0.001; const step=n=>{ reveal[id]=Math.max(0.001,Math.min(1,(n-st)/2400)); if(reveal[id]<1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  pendingReveal=pendingReveal.filter(id=>!here.includes(id));
}
function buildSpots(){
  const box=$('#spots'); box.innerHTML='';
  isl().buildings.forEach(b=>{
    const s=document.createElement('div'); s.className='spot';
    Object.assign(s.style,{left:(b.x-b.rx*.8)/W*100+'%',top:(b.y-b.ry*.8)/H*100+'%',width:b.rx*1.6/W*100+'%',height:b.ry*1.6/H*100+'%'});
    const t=document.createElement('div'); t.className='tag'; t.style.left=b.x/W*100+'%'; t.style.top=(b.y-b.ry*.8)/H*100+'%';
    const n=b.need-S.done, canSail=b.boat && islandDone(S.island) && ISLANDS[S.island+1]?.buildings.length;
    t.textContent= !built(b) ? `${b.name}：あと${n}回の集中で建つ`
      : canSail ? `${b.name}　▶ 船で次の島へ`
      : b.room ? `${b.name}　▶ ここで勉強する` : `${b.name}（中はまだ準備中）`;
    s.onclick=()=>{
      if(built(b)&&canSail){ sailTo(S.island+1); return; }
      if(built(b)&&b.room){ roomKey=b.room; S.room=roomKey; save(); restImg=null; goRoom(b); return; }
      t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1600);
    };
    box.append(s,t);
  });
  const u=unlockedIslands(); $('#islandNav').style.display=(onIsland&&u>1)?'':'none';
}
function sailTo(i){
  const iv=$('#islandView'); iv.style.transition='transform 1.4s ease-in, opacity 1s'; iv.style.transform='translateX(-30%) scale(.8)'; iv.style.opacity=0;
  setTimeout(()=>{ S.island=i; save(); iv.style.transition='none'; iv.style.transform='translateX(30%) scale(.8)'; buildSpots(); renderTitle();
    requestAnimationFrame(()=>{ iv.style.transition='transform 1.4s ease-out, opacity 1s'; iv.style.transform='none'; iv.style.opacity=1; playReveal(); });
    setTimeout(()=>iv.style.transition='',1500);
    if(!S['visited'+i]){ S['visited'+i]=1; save(); toast(`${ISLANDS[i].name}に着いた！ ここもいっしょに育てよう`,4200); }
  },1300);
}
$('#prevIsland').onclick=()=>{ if(S.island>0){ S.island--; save(); buildSpots(); renderTitle(); playReveal(); } };
$('#nextIsland').onclick=()=>{ if(S.island<unlockedIslands()-1){ S.island++; save(); buildSpots(); renderTitle(); playReveal(); } };
function renderTitle(){ if(onIsland) $('#title').textContent=isl().name; }
function dayStr(d=new Date()){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function renderProg(){
  const nx=nextB(), today=S.log.filter(l=>l.d===dayStr()).length;
  $('#prog').textContent=`今日 ${today}回 ・ ぜんぶで ${S.done}回（${S.done*25}分）`+(nx?` ・ 次は${nx.b.name}（あと${nx.b.need-S.done}回）`:' ・ ぜんぶの島が完成！');
}

/* ================= 画面の行き来 ================= */
let onIsland=false;
function goIsland(){
  if(mode==='focus'||mode==='paused'){ say('休憩になったら、いっしょに見に行こう'); return; }
  // 新しく建った建物がある島を優先して見せる
  const pi=ISLANDS.findIndex(I=>I.buildings.some(b=>pendingReveal.includes(b.id))); if(pi>=0&&pi<unlockedIslands()) S.island=pi;
  onIsland=true; hideItem(); buildSpots();
  $('#roomView').classList.add('hide'); const iv=$('#islandView'); iv.style.transform='none'; iv.style.opacity=1;
  renderTitle(); $('#backBtn').style.display=''; playReveal(); render();
}
function goRoom(b){
  const iv=$('#islandView');
  if(b){ const s=2.2, lim=(s-1)/2*100, cl=v=>Math.max(-lim,Math.min(lim,v));
    iv.style.transform=`translate(${cl((W/2-b.x)/W*100*s)}%,${cl((H/2-b.y)/H*100*s)}%) scale(${s})`; }
  setTimeout(()=>{ onIsland=false; setRoom(); $('#roomView').classList.remove('hide'); iv.style.opacity=0;
    $('#backBtn').style.display='none'; $('#islandNav').style.display='none'; render(); },b?900:0);
}
$('#islandBtn').onclick=goIsland; $('#backBtn').onclick=()=>goRoom(null);

/* ================= もちぐまのことば ================= */
/* 名前：S.name（この端末だけに保存）。セリフの半分くらいで呼ぶ */
function callName(p=.5){ return S.name && Math.random()<p ? S.name : ''; }
const hey=(n,msg)=> n? `${n}、${msg}` : msg;
function say(msg,ms=2600){ const b=$('#bubble'); b.textContent=msg; b.classList.add('show'); clearTimeout(say.h); say.h=setTimeout(()=>b.classList.remove('show'),ms); }
function toast(msg,ms=3400){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.h); toast.h=setTimeout(()=>t.classList.remove('show'),ms); }
const FOCUS_LINES=['まだだよ、いっしょにがんばろ','いいかんじ','あとちょっと…かも','もちぐまも集中してる','えらい'];
$('#mochiHit').onclick=()=>{ if(mode==='focus') say(hey(callName(.3),pick(FOCUS_LINES))); else if(mode==='break') say(hey(callName(.3),pick(['ひと休み〜','島を見てきてもいいよ','のびのび〜']))); else say(hey(callName(.6),'いっしょにやる？')); };

/* ================= 休憩中のできごと ================= */
const LETTERS=[
  ['灯台守さんより','夜の海を照らしていると、丘の家の窓の灯りが見えます。きょうもがんばっていますね。'],
  ['パン屋さんより','あしたの朝は、くるみパンを焼く予定です。勉強のあとにどうぞ。'],
  ['本屋さんより','がんばったぶんだけ、棚の本が少しずつ増えていく気がします。'],
  ['天文台の先生より','今夜は星がよく見えます。ひと休みに空を見上げてみてください。'],
  ['港のおじさんより','船の手入れをしておきました。いつか次の島へ行けるといいですね。'],
];
function hideItem(){ $('#itemEl').classList.remove('show'); $('#itemEl').onclick=null; }
function showItem(name,pos,onclick){ const e=$('#itemEl'); e.src='img/'+name+'.png'; Object.assign(e.style,pos); e.onclick=onclick; requestAnimationFrame(()=>e.classList.add('show')); }
const shooting=[];
function breakEvent(force){
  if(!force && Math.random()<.35) return;
  const night=variant()!=='day', opts=[];
  if(night) opts.push('star');
  if(HAS.has('item_bread.png') && ISLANDS[0].buildings.find(b=>b.id==='bakery'&&built(b))) opts.push('bread');
  if(HAS.has('item_letter.png')) opts.push('letter');
  if(HAS.has('item_cat.png')) opts.push('cat');
  if(!opts.length) return;
  const e=pick(opts);
  setTimeout(()=>{
    if(mode!=='break'||onIsland) return;
    if(e==='star'){ for(let k=0;k<3;k++) setTimeout(()=>shooting.push({t:0,x:500+Math.random()*700,y:80+Math.random()*120}),k*900); say('あっ、流れ星！ 願いごとした？',4000); }
    if(e==='bread'){ showItem('item_bread',{left:'22%',bottom:'18%'},()=>{ say('もぐもぐ… おいしい！'); hideItem(); }); say('パン屋さんから差し入れが届いたよ',4000); }
    if(e==='letter'){ const [from,body]=pick(LETTERS); showItem('item_letter',{left:'66%',bottom:'17%',width:'8%'},()=>{ openLetter(from,body); hideItem(); }); say('お手紙が届いてる！ タップしてみて',4000); }
    if(e==='cat'){ showItem('item_cat',{left:'70%',bottom:'16%',width:'9%'},()=>{ say(pick(['にゃ〜','ねこさん、遊びに来たの？','いっしょに休憩しよ'])); }); say('あれ、ねこが遊びに来たよ',4000); }
  },1500);
}
function openLetter(from,body){ $('#letterTitle').textContent=from; $('#letterBody').textContent=(S.name?`${S.name}へ\n\n`:'')+body; $('#exportBtn').style.display='none'; $('#importBtn').style.display='none'; $('#nameBtn').style.display='none'; $('#letterModal').classList.add('open'); }

/* ================= タイマー（見えている間だけ進む） ================= */
let fast=false; const LEN=()=>fast?{f:8,b:10}:{f:25*60,b:5*60};
const GRACE=90;
let mode='ready', left=LEN().f, last=0, away=0, awayLost=0, iv=null, pip=null;
function visibleNow(){ return document.visibilityState==='visible' || (pip && !pip.closed); }
const fmt=s=>{ s=Math.max(0,Math.ceil(s)); return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); };
function tick(){
  const now=performance.now(), dt=(now-last)/1000; last=now;
  if(mode!=='focus'&&mode!=='break') return render();
  if(visibleNow()) left-=dt;
  else { const g=Math.max(0,GRACE-away); left-=Math.min(dt,g); if(dt>g) awayLost+=dt-Math.min(dt,g); away+=dt; }
  if(left<=0) finish();
  render();
}
function onVisible(){ tick(); if(document.visibilityState!=='visible') return;
  if(awayLost>1 && mode==='focus') say(hey(S.name,`待ってたよ。いなかった${Math.round(awayLost/60)||1}分ぶんは数えないね`),4200);
  awayLost=0; }
document.addEventListener('visibilitychange',onVisible);
function start(){ last=performance.now(); clearInterval(iv); iv=setInterval(tick,500); }
/* ================= 集中おわり：ほめる・喜ぶ ================= */
/* 今日1回目は「ほめる」、2回目からは「いっしょに喜ぶ」。絵・動き・飾り・言葉はそれぞれ数種類から選ぶ */
const CHEER_POSES={
  praise:[['cheer_clap','m-clap','sparkle'],['cheer_good','m-nod','sparkle'],['cheer_hanamaru','m-bob','petal'],['cheer_pat','m-sway','sparkle']],
  joy:[['joy_banzai','m-hop','confetti'],['joy_cheeks','m-wiggle','heart'],['joy_dance','m-dance','note'],['joy_flower','m-bob','petal']],
};
const PRAISE_LINES=N=>[
  ...(N?[[`${N}、えらい！`,'25分、さいごまでがんばれたね'],[`さすが${N}！`,'もちぐま、となりで見てて感心しちゃった']]:[]),
  ['25分おつかれさま！','さいごまで集中できたね。えらい！'],
  ['すごい！','25分、ちゃんとやりきったね'],
  ['はなまる！','きょうの1回目、しっかりできたよ'],
  ['よくがんばりました','もちぐま、となりでずっと見てたよ'],
  ['えらいえらい','集中してる顔、かっこよかったよ'],
  ['やりきったね！','はじめるのがいちばんむずかしいのに、ちゃんとできたね'],
];
const JOY_LINES=(n,N)=>[
  ...(N?[[`${N}、すごい！`,`${N}ががんばってると、もちぐまもうれしい`],[`やったね、${N}！`,`きょうは${n}回目。いっしょにいられてうれしいな`]]:[]),
  [`きょう${n}回目！`,`もう${n*25}分も！ もちぐま、うれしい〜`],
  ['やったー！',`きょうは${n}回もがんばれたね！`],
  ['うれしい！','がんばってるのを見てると、もちぐまも元気になるよ'],
  ['すごすぎる…！',`きょうだけで${n*25}分。ほんとうにえらい`],
  ['いっしょに喜ぼ！','またいっしょにがんばってくれて、ありがとう'],
  ['さすが！','つづけてできるの、ほんとうにすごいことだよ'],
];
function cheerLine(n){
  if(n===4) return ['100分たっせい！','きょうはもう、たっぷりがんばったね。もちぐま、おどっちゃう'];
  if(n>=6) return [`きょう${n}回目…！`,'ほんとうにすごい。でも、むりはしないで、ちゃんと休んでね'];
  const total=S.done+1;
  if([10,25,50,100,200].includes(total)) return [`ぜんぶで${total}回目！`,`これまでで${total*25}分。ここまで来たの、ほんとうにすごいよ`];
  return null;
}
function pickNew(arr,key){ const last=+(localStorage.getItem(KEY+'-'+key)??-1); let i=Math.floor(Math.random()*arr.length); if(arr.length>1&&i===last) i=(i+1)%arr.length; localStorage.setItem(KEY+'-'+key,i); return arr[i]; }
function chime(joy){
  if(!AC) return; const t0=AC.currentTime+.05, notes=joy?[784,988,1175,1568]:[880,1319];
  notes.forEach((f,i)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.value=f;
    const t=t0+i*(joy?.11:.16); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.16,t+.01); g.gain.exponentialRampToValueAtTime(.0005,t+1.4);
    o.connect(g); g.connect(master||AC.destination); o.start(t); o.stop(t+1.5); });
}
let cheerParts=[], cheerKind='', cheerOn=false, cheerDone=null, cheerAuto=null;
function showCheer(after){
  const today=S.log.filter(l=>l.d===dayStr()).length+1, joy=today>=2;
  const poses=CHEER_POSES[joy?'joy':'praise'].filter(p=>HAS.has(p[0]+'.png'));
  const [imgName,anim,kind]=poses.length? pickNew(poses,joy?'cj':'cp') : [null,'m-bob',joy?'confetti':'sparkle'];
  let [big,small]=cheerLine(today)||pickNew(joy?JOY_LINES(today,S.name):PRAISE_LINES(S.name), joy?'lj':'lp');
  if(S.name && !big.includes(S.name) && !small.includes(S.name) && !small.startsWith('もちぐま') && Math.random()<.5) small=hey(S.name,small);
  const im=$('#cheerImg'); im.className=anim; im.style.display=imgName?'':'none'; if(imgName) im.src='img/'+imgName+'.png';
  const m=$('#cheerMochi'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
  $('#cheerBig').textContent=big; $('#cheerSmall').textContent=small;
  ['#cheerBig','#cheerSmall','#cheerNext'].forEach(s=>{ const e=$(s); e.style.animation='none'; void e.offsetWidth; e.style.animation=''; });
  cheerKind=kind; cheerParts=[]; cheerOn=true; cheerDone=after; $('#cheer').classList.add('show'); document.body.classList.add('cheering');
  chime(joy); requestAnimationFrame(drawCheer);
  /* 画面を見ているときだけ、しばらくしたら自動で記録へ */
  clearTimeout(cheerAuto); const arm=()=>{ clearTimeout(cheerAuto); cheerAuto=setTimeout(()=>{ if(document.visibilityState==='visible') closeCheer(); else arm(); },8000); }; arm();
}
function closeCheer(){ if(!cheerOn) return; cheerOn=false; clearTimeout(cheerAuto); $('#cheer').classList.remove('show'); document.body.classList.remove('cheering'); const f=cheerDone; cheerDone=null; f&&f(); }
$('#cheer').onclick=closeCheer;
/* 確認用：?dev で「ほめる」「喜ぶ」を出す */
function testCheer(n){ const keep=S.log; S.log=Array.from({length:n-1},()=>({d:dayStr()})); showCheer(()=>{}); S.log=keep; }
function drawCheer(){
  if(!cheerOn) return; const c=$('#cheerFx').getContext('2d'); c.clearRect(0,0,W,H);
  const spawn=cheerKind==='confetti'?3:cheerKind==='heart'?.6:cheerKind==='note'?.35:cheerKind==='petal'?.8:1;
  for(let k=Math.random()<spawn%1?Math.ceil(spawn):Math.floor(spawn);k>0;k--){
    const p={t:0,kind:cheerKind,r:Math.random()*6.28,vr:(Math.random()-.5)*.15,hue:[350,40,50,190,280,130][Math.floor(Math.random()*6)]};
    if(p.kind==='confetti'||p.kind==='petal'){ p.x=Math.random()*W; p.y=-20; p.vx=(Math.random()-.5)*2; p.vy=(p.kind==='petal'?1.2:3)+Math.random()*2; }
    else if(p.kind==='sparkle'){ const a=Math.random()*6.28, d=180+Math.random()*260; p.x=W/2+Math.cos(a)*d*1.3; p.y=H*.58+Math.sin(a)*d*.8; p.vx=0; p.vy=0; p.life=60+Math.random()*40; p.s=8+Math.random()*14; }
    else { p.x=W/2+(Math.random()-.5)*420; p.y=H*.72; p.vx=(Math.random()-.5)*1.4; p.vy=-(1.6+Math.random()*1.6); p.s=18+Math.random()*16; p.life=150; p.ch=p.kind==='heart'?'♥':(Math.random()<.5?'♪':'♫'); }
    cheerParts.push(p);
  }
  cheerParts=cheerParts.filter(p=>{ p.t++; p.x+=p.vx+(p.kind==='petal'?Math.sin(p.t/20)*1.2:0); p.y+=p.vy; p.r+=p.vr;
    if(p.kind==='confetti'||p.kind==='petal') return p.y<H+30;
    return p.t<p.life; });
  for(const p of cheerParts){
    c.save(); c.translate(p.x,p.y);
    if(p.kind==='confetti'){ c.rotate(p.r); c.scale(1,Math.abs(Math.cos(p.t/8))); c.fillStyle=`hsl(${p.hue},85%,65%)`; c.fillRect(-7,-4,14,8); }
    else if(p.kind==='petal'){ c.rotate(p.r); c.fillStyle=`hsla(${[345,50,330][p.hue%3]},85%,82%,.95)`; c.beginPath(); c.ellipse(0,0,9,5,0,0,6.28); c.fill(); }
    else if(p.kind==='sparkle'){ const a=Math.sin(p.t/p.life*Math.PI); c.globalAlpha=a; c.fillStyle='#fff3c4'; c.shadowColor='#ffcf7a'; c.shadowBlur=14; const s=p.s*a;
      c.beginPath(); for(let i=0;i<8;i++){ const rr=i%2?s*.28:s, an=i*Math.PI/4; c.lineTo(Math.cos(an)*rr,Math.sin(an)*rr); } c.fill(); }
    else { const a=Math.min(1,p.t/15)*Math.min(1,(p.life-p.t)/40); c.globalAlpha=a; c.font=`${p.s}px sans-serif`; c.textAlign='center'; c.textBaseline='middle';
      c.fillStyle=p.kind==='heart'?'#ff7aa2':'#ffe08a'; c.shadowColor='rgba(0,0,0,.35)'; c.shadowBlur=6; c.rotate(Math.sin(p.t/18)*.25); c.fillText(p.ch,0,0); }
    c.restore();
  }
  requestAnimationFrame(drawCheer);
}
function openRecord(){ $('#recText').value=''; $('#recOk').disabled=true; $('#recModal').classList.add('open'); setTimeout(()=>$('#recText').focus(),100); }
function finish(){
  if(mode==='focus'){ mode='record'; clearInterval(iv); chooseRest(); $('#roomB').src=restImg; setRest(true); document.body.classList.remove('focus');
    showCheer(openRecord); }
  else if(mode==='break'){ mode='ready'; left=LEN().f; clearInterval(iv); setRest(false); hideItem();
    if(onIsland) goRoom(null); say(hey(callName(),'休憩おわり。つぎもいっしょにやる？'),4000); }
}
function render(){
  $('#clock').textContent=fmt(left);
  $('#label').textContent={ready:'READY',focus:'FOCUS',break:'BREAK',paused:'PAUSE',record:'DONE'}[mode];
  $('#startBtn').textContent= mode==='focus'?'一時停止': mode==='paused'?'再開': mode==='break'?'休憩をおわる':'はじめる';
  $('#islandBtn').disabled=(mode==='focus'||mode==='paused');
  if(onIsland && mode==='break') $('#prog').textContent=`休憩のこり ${fmt(left)}`; else renderProg();
  updatePip();
}
$('#startBtn').onclick=()=>{
  ensureAudio();
  if(mode==='ready'){ mode='focus'; left=LEN().f; away=0; awayLost=0; document.body.classList.add('focus'); setRest(false); hideItem(); start(); say(hey(callName(),'いっしょにがんばろ')); }
  else if(mode==='focus'){ mode='paused'; clearInterval(iv); document.body.classList.remove('focus'); say('ちょっと休憩？ 待ってるね'); }
  else if(mode==='paused'){ mode='focus'; document.body.classList.add('focus'); start(); }
  else if(mode==='break'){ left=0; finish(); }
  render();
};
$('#recText').oninput=()=>{ $('#recOk').disabled=$('#recText').value.trim().length<2; };
$('#recText').onkeydown=e=>{ if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); if(!$('#recOk').disabled) $('#recOk').click(); } };
function addDone(text){
  const before=new Set(); ISLANDS.forEach(I=>I.buildings.forEach(b=>{ if(built(b)) before.add(b.id); }));
  S.done++; if(text) S.log.push({d:dayStr(),t:new Date().toTimeString().slice(0,5),m:25,text}); save();
  const fresh=[]; ISLANDS.forEach(I=>I.buildings.forEach(b=>{ if(built(b)&&!before.has(b.id)) fresh.push(b); }));
  pendingReveal.push(...fresh.map(b=>b.id)); fresh.forEach(b=>reveal[b.id]=0);
  return fresh;
}
$('#recOk').onclick=()=>{
  $('#recModal').classList.remove('open');
  const fresh=addDone($('#recText').value.trim());
  mode='break'; left=LEN().b; start(); setRest(true);
  const firstDone=islandDone(S.island)&&fresh.some(b=>b.boat);
  toast(firstDone? '島が完成！ 港から船が出せるようになったよ'
    : fresh.length? `${fresh.map(b=>b.name).join('・')}が建ったよ！ 休憩中に島を見に行ってみて` : '島に灯りがひとつ増えたよ。休憩中に見に行けるよ',4000);
  say('ひと休み〜'); breakEvent(); render();
};

/* ================= 記録とおてがみ ================= */
$('#letterBtn').onclick=()=>{
  $('#letterTitle').textContent='もちぐまからのおてがみ'; $('#exportBtn').style.display=''; $('#importBtn').style.display=''; $('#nameBtn').style.display='';
  const now=new Date(), week=[]; for(let i=0;i<7;i++){ const d=new Date(now); d.setDate(now.getDate()-i); week.push(dayStr(d)); }
  const items=S.log.filter(l=>week.includes(l.d)), days=new Set(items.map(l=>l.d)).size;
  let body= (S.name?`${S.name}へ\n\n`:'') + (items.length? `この7日間で ${items.length}回（${items.length*25}分）、${days}日がんばったね。\nもちぐまはちゃんと見てたよ。\n\n` : 'まだ記録がないよ。はじめの25分、いっしょにやってみよう。\n');
  const byDay={}; items.forEach(l=>(byDay[l.d]=byDay[l.d]||[]).push(l));
  Object.keys(byDay).sort().reverse().forEach(d=>{ body+=`■ ${d.slice(5).replace('-','/')}\n`+byDay[d].map(l=>`　${l.t}　${l.text}`).join('\n')+'\n'; });
  if(items.length) body+='\nこの調子で、また明日もいっしょにやろうね。\n　　　　　　　　　　もちぐまより';
  $('#letterBody').textContent=body; $('#letterModal').classList.add('open');
};
$('#letterClose').onclick=()=>$('#letterModal').classList.remove('open');
$('#exportBtn').onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'})); a.download=`もちぐまの島_記録_${dayStr()}.json`; a.click(); };
$('#importBtn').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{ try{ const d=JSON.parse(await e.target.files[0].text()); if(typeof d.done!=='number'||!Array.isArray(d.log)) throw 0;
  if(!confirm(`記録を読み込みますか？（集中${d.done}回ぶん。今の記録は置きかわります）`)) return; Object.keys(S).forEach(k=>delete S[k]); Object.assign(S,d); save(); location.reload(); }catch(_){ alert('このファイルは読み込めませんでした'); } };

/* ================= 部屋と島の動き ================= */
const fx=$('#fx').getContext('2d'), ifx=$('#islandFx').getContext('2d');
const drops=Array.from({length:150},()=>({x:Math.random()*W,y:Math.random()*H,v:7+Math.random()*7,l:12+Math.random()*18}));
const flakes=Array.from({length:120},()=>({x:Math.random()*W,y:Math.random()*H,v:.6+Math.random()*1.4,r:1.2+Math.random()*2.4,p:Math.random()*6}));
const petals=Array.from({length:40},()=>({x:Math.random()*W,y:Math.random()*H,v:.8+Math.random()*1.2,r:3+Math.random()*3,p:Math.random()*6}));
const steam=Array.from({length:14},(_,i)=>({p:i/14}));
const motes=Array.from({length:40},()=>({x:Math.random()*W,y:Math.random()*H,p:Math.random()*6}));
function seasonParticles(c,clip){
  const v=variant(), t=performance.now()/1000;
  if(v==='winter'){ c.save(); if(clip) clip(c); c.fillStyle='rgba(255,255,255,.85)';
    flakes.forEach(f=>{ f.y+=f.v; f.x+=Math.sin(t+f.p)*.5; if(f.y>H){f.y=-5;f.x=Math.random()*W;} c.beginPath(); c.arc(f.x,f.y,f.r,0,7); c.fill(); }); c.restore(); }
  if(v==='spring'){ c.save(); if(clip) clip(c); c.fillStyle='rgba(255,190,210,.85)';
    petals.forEach(f=>{ f.y+=f.v; f.x+=Math.sin(t*.8+f.p)*1.2+.4; if(f.y>H||f.x>W){f.y=-5;f.x=Math.random()*W;} c.beginPath(); c.ellipse(f.x,f.y,f.r,f.r*.55,t+f.p,0,7); c.fill(); }); c.restore(); }
}
const homeWindow=c=>{ c.beginPath(); c.rect(450,40,790,490); c.clip(); };

/* ================= もちぐまの小さな動き（呼吸と、集中中の鉛筆） ================= */
var mochiImgs={};
function mochiImg(name){ name=(window.MOCHI_FILES||{})[name]||name; if(!HAS.has(name)) return null; if(!mochiImgs[name]){ const i=new Image(); i.src='img/'+name; mochiImgs[name]=i; } const i=mochiImgs[name]; return i.complete&&i.naturalWidth?i:null; }
const writing={on:false,until:0};
function drawMochi(now){
  const M=(window.MOCHI||{})[roomKey]; if(!M) return;
  if(mode==='break'||mode==='record') return;            // 休憩中は別の絵なので動かさない
  const suf=roomKey==='home'&&variant()!=='night'?'_'+variant():'';
  const body=mochiImg(`mochi_${roomKey}${suf}.png`)||mochiImg(`mochi_${roomKey}.png`); if(!body) return;
  const [x,y,w,h,hand]=M, t=now/1000;
  if(hand && !(mochiImg(`mochi_${roomKey}${suf}_pen.png`)||mochiImg(`mochi_${roomKey}_pen.png`))) return;   // 鉛筆の部品がまだなら元の絵のまま
  const b=(1-Math.cos(t*2*Math.PI/4.2))/2;                 // 4.2秒で1呼吸
  fx.save(); fx.translate(x+w/2,y+h); fx.scale(1+.004*b,1+.016*b); fx.drawImage(body,-w/2,-h);
  if(hand){
    if(mode==='focus'){ if(now>writing.until){ writing.on=!writing.on; writing.until=now+(writing.on?2200+Math.random()*3500:900+Math.random()*2200); } }
    else writing.on=false;
    // 鉛筆は丸ごと別の部品。指のあたり（支点）を中心に少し傾けて、ペン先を動かす
    const pen=mochiImg(`mochi_${roomKey}${suf}_pen.png`)||mochiImg(`mochi_${roomKey}_pen.png`);
    if(pen){ const [px,py,gx,gy]=hand; let ang=0, sx=0;
      if(writing.on){ ang=.055*Math.sin(t*8.5)+.02*Math.sin(t*21); sx=1.2*Math.sin(t*2.1); }
      fx.save(); fx.translate(-w/2+gx+sx,-h+gy); fx.rotate(ang); fx.drawImage(pen,px-gx,py-gy); fx.restore(); }
  }
  fx.restore();
}
function drawFx(){
  requestAnimationFrame(drawFx);
  fx.clearRect(0,0,W,H); ifx.clearRect(0,0,W,H);
  if(onIsland){ seasonParticles(ifx); return; }
  const r=ROOMS[roomKey];
  drawMochi(performance.now());
  if(roomKey==='home') seasonParticles(fx,homeWindow);
  if(r.fx==='rain'){ fx.save(); fx.beginPath(); [[838,375,165],[515,375,115],[1170,375,115],[270,355,90],[1545,345,100]].forEach(([x,y,rr])=>{fx.moveTo(x+rr,y);fx.arc(x,y,rr,0,7);}); fx.clip();
    fx.strokeStyle='rgba(205,220,255,.55)'; fx.lineWidth=1.6;
    drops.forEach(d=>{ fx.beginPath(); fx.moveTo(d.x,d.y); fx.lineTo(d.x-2,d.y+d.l); fx.stroke(); d.y+=d.v; d.x-=.4; if(d.y>H){d.y=-20;d.x=Math.random()*W;} }); fx.restore(); }
  if(r.steam){ const [sx,sy]=r.steam; steam.forEach(s=>{ s.p+=.004; if(s.p>1) s.p=0; const y=sy-s.p*120, x=sx+Math.sin(s.p*6+performance.now()/900)*10;
    fx.fillStyle=`rgba(255,250,240,${.18*(1-s.p)})`; fx.beginPath(); fx.arc(x,y,8+s.p*14,0,7); fx.fill(); }); }
  if(r.fx==='dust'||r.fx==='steam'){ const t=performance.now()/1000; motes.forEach(m=>{ const a=.15+.15*Math.sin(t*.7+m.p); fx.fillStyle=`rgba(255,230,180,${a})`;
    const x=m.x+Math.sin(t*.2+m.p)*20, y=m.y+Math.cos(t*.15+m.p)*14; fx.beginPath(); fx.arc(x,y,1.6,0,7); fx.fill(); }); }
  if(r.fx==='fireflies'){ const t=performance.now()/1000; for(let i=0;i<22;i++){ const x=(i*523+Math.sin(t*.3+i)*60+W)%W, y=380+((i*211)%420)+Math.sin(t*.5+i*2)*30, a=Math.max(0,Math.sin(t*1.1+i*1.9));
    const g=fx.createRadialGradient(x,y,0,x,y,14); g.addColorStop(0,`rgba(230,255,150,${.8*a})`); g.addColorStop(1,'rgba(230,255,150,0)'); fx.fillStyle=g; fx.fillRect(x-14,y-14,28,28); } }
  if(r.fx==='stars'){ const t=performance.now()/1000; for(let i=0;i<50;i++){ const x=(i*331)%W, y=(i*97)%420; fx.fillStyle=`rgba(255,255,240,${.25+.35*Math.max(0,Math.sin(t*1.3+i*1.7))})`; fx.fillRect(x,y,2,2); } }
  // 流れ星
  shooting.forEach(s=>{ s.t+=.02; const x=s.x+s.t*420, y=s.y+s.t*160, a=Math.max(0,1-s.t);
    const g=fx.createLinearGradient(x-120,y-46,x,y); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(1,`rgba(255,250,220,${a})`);
    fx.strokeStyle=g; fx.lineWidth=2.5; fx.beginPath(); fx.moveTo(x-120,y-46); fx.lineTo(x,y); fx.stroke(); });
  for(let i=shooting.length-1;i>=0;i--) if(shooting[i].t>1) shooting.splice(i,1);
}

/* ================= 環境音（その場で合成） ================= */
/* 焚き火：低いゴーッ（炎の息づかい）＋炎のゆらぎ＋パチパチの群れ＋薪のはぜる音＋ときどき樹液のシュー＋小さな部屋の残響 */
function roomVerb(){ const len=AC.sampleRate*1.6, b=AC.createBuffer(2,len,AC.sampleRate);
  for(let c=0;c<2;c++){ const d=b.getChannelData(c); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)*(i<AC.sampleRate*.01?i/(AC.sampleRate*.01):1); }
  const cv=AC.createConvolver(); cv.buffer=b; return cv; }
function pinkBuf(){ if(NB.pink) return NB.pink; const n=AC.sampleRate*6, b=AC.createBuffer(1,n,AC.sampleRate), d=b.getChannelData(0); let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
  for(let i=0;i<n;i++){ const w=Math.random()*2-1; b0=.99886*b0+w*.0555179; b1=.99332*b1+w*.0750759; b2=.969*b2+w*.153852; b3=.8665*b3+w*.3104856; b4=.55*b4+w*.5329522; b5=-.7616*b5-w*.016898;
    d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11; b6=w*.115926; } return NB.pink=b; }
function fireSound(out,nodes,timers){
  const dry=AC.createGain(), wet=AC.createGain(), verb=roomVerb(); dry.gain.value=.85; wet.gain.value=.22;
  const bus=AC.createGain(); bus.connect(dry).connect(out); bus.connect(verb).connect(wet).connect(out); nodes.push(dry,wet,verb,bus);
  // 1) 炎の低いうなり：ブラウンノイズ＋ゆっくり不規則に強弱
  const roar=loopNoise('brown'), rl=AC.createBiquadFilter(), rg=AC.createGain(); rl.type='lowpass'; rl.frequency.value=220; rg.gain.value=.55; roar.connect(rl).connect(rg).connect(bus); nodes.push(roar,rl,rg);
  // 2) 炎の体：ピンクノイズを帯域で絞って、ゆらゆら
  const body=AC.createBufferSource(); body.buffer=pinkBuf(); body.loop=true; body.start(); const bb=AC.createBiquadFilter(), bg=AC.createGain(); bb.type='bandpass'; bb.frequency.value=900; bb.Q.value=.7; bg.gain.value=.10;
  body.connect(bb).connect(bg).connect(bus); nodes.push(body,bb,bg);
  const breathe=()=>{ const t=AC.currentTime, d=.6+Math.random()*1.6;
    rg.gain.setTargetAtTime(.35+Math.random()*.45,t,d/3); bg.gain.setTargetAtTime(.05+Math.random()*.12,t,d/3); bb.frequency.setTargetAtTime(600+Math.random()*900,t,d/2); rl.frequency.setTargetAtTime(160+Math.random()*140,t,d/2); };
  breathe(); timers.push(setInterval(breathe,900));
  // 3) パチパチ：短いクリックを「群れ」で。音程・強さ・左右をばらす
  const click=(t,amp)=>{ const o=AC.createBufferSource(); o.buffer=noiseBuf('white'); const f=AC.createBiquadFilter(), g=AC.createGain(), p=AC.createStereoPanner?AC.createStereoPanner():null;
    f.type='bandpass'; f.frequency.value=1800+Math.random()*5200; f.Q.value=1.5+Math.random()*4; const dur=.004+Math.random()*.018;
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(amp,t+.0008); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    let n=o.connect(f).connect(g); if(p){ p.pan.value=Math.random()*1.2-.6; n=n.connect(p); } n.connect(bus); o.start(t,Math.random()*3); o.stop(t+dur+.02); };
  // 4) 薪のはぜる「パキッ」：低めの芯＋高い割れ音
  const pop=t=>{ click(t,.6+Math.random()*.4); const o=AC.createBufferSource(); o.buffer=noiseBuf('white'); const f=AC.createBiquadFilter(), g=AC.createGain(); f.type='bandpass'; f.frequency.value=350+Math.random()*500; f.Q.value=3;
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.5,t+.002); g.gain.exponentialRampToValueAtTime(.0001,t+.09+Math.random()*.08); o.connect(f).connect(g).connect(bus); o.start(t,Math.random()*3); o.stop(t+.2);
    for(let k=0,tt=t+.01;k<3+Math.random()*6;k++){ tt+=.008+Math.random()*.05; click(tt,.05+Math.random()*.25); } };
  // 5) 樹液のシュー
  const hiss=t=>{ const o=AC.createBufferSource(); o.buffer=noiseBuf('white'); const f=AC.createBiquadFilter(), g=AC.createGain(); f.type='bandpass'; f.Q.value=6; const d=.6+Math.random()*1.4, f0=3000+Math.random()*2000;
    f.frequency.setValueAtTime(f0,t); f.frequency.linearRampToValueAtTime(f0*(.8+Math.random()*.5),t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.03+Math.random()*.03,t+d*.3); g.gain.linearRampToValueAtTime(.0001,t+d);
    o.connect(f).connect(g).connect(bus); o.start(t,Math.random()*3); o.stop(t+d+.05); };
  let heat=.5;
  timers.push(setInterval(()=>{ const t=AC.currentTime+.05; heat=Math.min(1,Math.max(.15,heat+(Math.random()-.5)*.25));
    if(Math.random()<.35*heat){ const n=1+Math.floor(Math.random()*5*heat); let tt=t; for(let k=0;k<n;k++){ tt+=Math.random()*.06; click(tt,.03+Math.random()*.18*heat); } }
    if(Math.random()<.025*heat) pop(t+Math.random()*.1);
    if(Math.random()<.006) hiss(t); },70));
}

/* ===== オルゴール曲 =====
   mel: 「音名 長さ」の並び（R=休み、長さは unit 単位）。ch: 「和音:長さ」の並び（-=和音なし）。
   埴生の宿（H.R.ビショップ 1823）・さくらんぼの実る頃（A.ルナール 1868）は著作権の切れた原曲メロディーをもとに、
   オルゴール用の伴奏をつけたもの。もちぐまのワルツはこのアプリのオリジナル曲。 */
const MB_SONGS={
  musicbox:{ bpm:92, acc:1,
    mel:`G4 1 C5 1 E5 1  F#5 2 E5 1  D5 2 B4 1  E5 3  C5 1 E5 1 A5 1  G5 1 F#5 1 D5 1  E5 1.5 D5 .5 B4 1  D5 3
         G4 1 C5 1 E5 1  F#5 2 A5 1  B5 2 F#5 1  G5 2 E5 1  C5 1 E5 1 A5 1  G5 1.5 F#5 .5 E5 1  D5 2 F#5 1  G5 3
         B5 2 A5 1  G5 2 E5 1  D5 2 G5 1  F#5 3  E5 2 G5 1  F#5 2 D5 1  C5 1 E5 1 G5 1  F#5 2 D5 1
         G4 1 C5 1 E5 1  F#5 2 A5 1  B5 2 F#5 1  G5 2 E5 1  C5 1 E5 1 A5 1  G5 1.5 F#5 .5 E5 1  D5 2 F#5 1  G5 3`,
    ch:`C:3 D:3 Bm:3 Em:3 Am:3 D:3 G:3 G:3  C:3 D:3 Bm:3 Em:3 Am:3 D:3 G:3 G:3
        Em:3 C:3 G:3 D:3 C:3 Bm:3 Am:3 D:3  C:3 D:3 Bm:3 Em:3 Am:3 D:3 G:3 G:3` },
  mb_train:{ bpm:80, acc:1,  /* オリジナル：ゆうぐれの海をわたる汽車。短調でなつかしく始まり、後半で明るくひらける */
    mel:`A4 1 C5 1 E5 1  A5 2 G5 1  E5 2 C5 1  D5 3  F5 1 E5 1 D5 1  G#4 1 B4 1 E5 1  C5 2 B4 1  A4 3
         A4 1 C5 1 E5 1  A5 2 C6 1  G5 2 E5 1  D5 1.5 E5 .5 G5 1  A5 2 G5 1  B5 2 G#5 1  A5 3  A5 3
         C6 2 A5 1  B5 2 G5 1  G5 2 E5 1  E5 1 A5 1 C6 1  D6 2 C6 1  B5 1 A5 1 G5 1  E5 2 G5 1  C6 3
         A5 2 C6 1  D6 2 B5 1  G5 1 B5 1 E6 1  C6 3  F5 1 A5 1 D6 1  B5 2 G#5 1  A5 3  E5 1 C5 1 B4 1`,
    ch:`Am:3 F:3 C:3 G:3 Dm:3 E:3 Am:3 Am:3  Am:3 F:3 C:3 G:3 F:3 E:3 Am:3 Am:3
        F:3 G:3 Em:3 Am:3 Dm:3 G:3 C:3 C:3  F:3 G:3 Em:3 Am:3 Dm:3 E:3 Am:3 Am:3` },
  mb_home:{ bpm:72, acc:1,
    mel:`F5 .75 G5 .25
         A5 1.5 Bb5 .5 Bb5 1.5 C6 .5  C6 1.5 A5 .5 A5 1 C6 1  Bb5 1.5 A5 .5 Bb5 1 G5 1  A5 3 F5 .75 G5 .25
         A5 1.5 Bb5 .5 Bb5 1.5 C6 .5  C6 2 A5 1 C6 1  Bb5 1.5 A5 .5 Bb5 1 G5 1  F5 2 R 1 C6 .5 C6 .5
         F6 1.5 E6 .5 D6 1.5 C6 .5  C6 2 A5 1 C6 1  Bb5 1.5 A5 .5 Bb5 1 G5 1  A5 3 C6 .5 C6 .5
         F6 1.5 E6 .5 D6 1.5 C6 .5  C6 2 A5 1 C6 1  C6 1 Bb5 2 G5 1  F5 3 R 1
         C6 4  Bb5 2 G5 2  F5 1 R 1 G5 1 R 1  A5 2 R 1 C6 1
         F6 1.5 E6 .5 D6 1.5 C6 .5  C6 2 A5 1 C6 1  Bb5 1.5 A5 .5 Bb5 1 G5 1  F5 3`,
    ch:`-:1 F:4 F:4 C:4 F:4 F:4 F:4 C:4 F:4 Bb:4 F:4 C:4 F:4 Bb:4 F:4 C:4 F:4
        F:4 C:4 F:4 F:4 Bb:4 F:4 C:4 F:3` },
  mb_cerises:{ bpm:160, acc:1,
    mel:`R 2 C5 1 F5 1 F5 1 F5 1  F5 2 F5 1 G5 1 G5 1 G5 1  G5 1 G5 1 G5 1 A5 1 A5 1 A5 1  A5 2 A5 1 Bb5 1 Bb5 1 Bb5 1
         Bb5 1 R 1 A5 1 A5 1 A5 1 Bb5 1  A5 3 G5 3  F5 1 R 1 F5 1 Bb5 1 Bb5 1 Bb5 1  Bb5 2 Bb5 1 Bb5 1 D6 1 Bb5 1
         Bb5 1 A5 1 A5 1 A5 1 A5 1 A5 1  C6 2 A5 1 A5 1 G5 1 F5 1  G5 7 R 1 C5 1 F5 1 F5 1 F5 1
         F5 2 F5 1 G5 1 G5 1 G5 1  G5 1 G5 1 G5 1 A5 1 A5 1 A5 1  C6 2 A5 1 A5 1 G5 1 F5 1  F5 6`,
    ch:`F:3 F:3 F:3 C:3 C:3 F:3 F:3 Bb:3 F:3 F:3 F:3 C:3 F:3 Bb:3 Bb:3 Bb:3
        Bb:3 F:3 F:3 C:3 C:3 C:3 C:3 F:3 F:3 C:3 C:3 F:3 F:3 C:3 F:3 F:3` },
  /* オリジナル：かぜのうた。竪琴（ライアー）風の音色、民謡のような素朴な3拍子。ニ長調の5音音階 */
  mb_lyre:{ bpm:88, acc:.5, timbre:'lyre', arp:['r0','50','r1','31','51','31'],
    mel:`A4 2 F#5 1  E5 1 D5 1 B4 1  D5 2 A4 1  E5 3  F#5 2 B5 1  A5 1 F#5 1 E5 1  D5 1 E5 1 A4 1  D5 3
         A4 2 F#5 1  E5 1 D5 1 B4 1  D5 2 F#5 1  B5 3  A5 1 B5 1 A5 1  F#5 2 E5 1  E5 1 D5 1 E5 1  D5 3
         B5 2 A5 1  F#5 2 D5 1  E5 1 F#5 1 B5 1  A5 3  B5 2 D6 1  A5 2 F#5 1  E5 1 F#5 1 A5 1  E5 2 A4 1
         A4 2 F#5 1  E5 1 D5 1 B4 1  D5 2 F#5 1  B5 3  A5 1 B5 1 A5 1  F#5 2 E5 1  E5 1 D5 1 E5 1  D5 3`,
    ch:`D:3 G:3 D:3 A:3 Bm:3 G:3 A:3 D:3  D:3 G:3 D:3 Bm:3 G:3 A:3 A:3 D:3
        G:3 D:3 Em:3 A:3 G:3 F#m:3 Em:3 A:3  D:3 G:3 D:3 Bm:3 G:3 A:3 A:3 D:3` },
  /* オリジナル：なつのおわりの駅。静かなピアノ風、ホ短調で切なく始まり、後半でゆっくり盛り上がる */
  mb_piano:{ bpm:66, acc:1, timbre:'piano', arp:['r0','51','31','51'],
    mel:`B4 1 E5 1 G5 2  E5 1.5 G5 .5 C6 2  B5 1 A5 1 G5 1 D5 1  F#5 4
         E5 1 A5 1 C6 2  B5 1.5 G5 .5 E5 2  D#5 1 F#5 1 A5 1 F#5 1  E5 4
         E5 1 G5 1 C6 2  D6 1.5 C6 .5 A5 2  B5 2 D6 1 B5 1  G5 4
         A5 1 C6 1 E6 2  D6 1 C6 1 A5 1 F#5 1  G5 2 B5 1 D6 1  F#5 2 D#5 2
         E6 2 C6 1 G5 1  F#5 1 A5 1 D6 2  B5 1.5 A5 .5 F#5 2  G5 2 E5 2
         C6 2 B5 1 A5 1  B5 2 F#5 1 D#5 1  E5 1 G5 1 B5 1 G5 1  E5 4`,
    ch:`Em:4 C:4 G:4 D:4 Am:4 Em:4 B:4 Em:4  C:4 D:4 G:4 Em:4 Am:4 D:4 G:4 B:4
        C:4 D:4 Bm:4 Em:4 Am:4 B:4 Em:4 Em:4` },
};
/* 音色ごとの倍音 [倍率, 強さ] と、鳴り終わるまでの長さ */
const TIMBRE={
  box:  {wave:'sine',     parts:[[1,1],[2.01,.25],[3.02,.06]],          ring:3,   atk:.006},
  lyre: {wave:'sine',     parts:[[1,1],[2,.18],[3,.05]],                ring:1.8, atk:.004, echo:.12, sync:true},
  piano:{wave:'sine',     parts:[[1,1],[2,.35],[3.003,.12],[4.01,.04]], ring:4,   atk:.01},
};
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function noteMidi(s){ const m=/^([A-G])(#|b)?(\d)$/.exec(s); return 12*(+m[3]+1)+PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0); }
function parseSong(song){
  const ev=[]; let t=0; const tk=song.mel.trim().split(/\s+/);
  for(let i=0;i<tk.length;i+=2){ const d=+tk[i+1]; if(tk[i]!=='R') ev.push({t,m:noteMidi(tk[i]),v:.12,d}); t+=d; }
  let c=0; song.ch.trim().split(/\s+/).forEach(x=>{ const [name,ds]=x.split(':'), d=+ds;
    if(name!=='-'){ const m=/^([A-G])(#|b)?(m)?$/.exec(name), pc=PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0), tri=m[3]?[0,3,7]:[0,4,7];
      const arp=song.arp||['r0','31','51'], bass=48+((pc+12)%12);
      for(let k=0;k*song.acc<d-1e-6;k++){ const tt=c+k*song.acc, a=arp[k===0?0:1+(k-1)%(arp.length-1)];
        const m=bass+{r:0,3:tri[1],5:tri[2]}[a[0]]+12*(+a[1]);
        ev.push(k===0?{t:tt,m,v:.07,d:song.acc*2,bass:1}:{t:tt,m,v:.035,d:song.acc}); } }
    c+=d; });
  ev.sort((a,b)=>a.t-b.t); return {ev,len:Math.max(t,c)};
}
function musicBoxSong(song,out,nodes,timers){
  const {ev,len}=parseSong(song), spu=60/song.bpm;
  const T=TIMBRE[song.timbre||'box'];
  /* 残響：sync の音色は拍ぴったりに遅らせ、伴奏とずれて二重に聞こえないようにする */
  const dl=AC.createDelay(2), fb=AC.createGain(), wet=AC.createGain(); dl.delayTime.value=T.sync?spu:.29; fb.gain.value=T.sync?.15:.25; wet.gain.value=T.echo??.5;
  dl.connect(fb).connect(dl); dl.connect(wet).connect(out); nodes.push(dl,fb,wet);
  const tone=(t,m,v,d)=>{ const f=440*Math.pow(2,(m-69)/12), ring=Math.min(T.ring,1.2+d*spu);
    T.parts.forEach(([mul,a],j)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.type=j?'sine':T.wave; o.frequency.value=f*mul;
      g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v*a,t+T.atk);
      if(song.timbre==='piano') g.gain.exponentialRampToValueAtTime(v*a*.45,t+.25);
      g.gain.exponentialRampToValueAtTime(.0001,t+ring/mul);
      o.connect(g); g.connect(out); g.connect(dl); o.start(t); o.stop(t+ring/mul+.05); }); };
  let origin=AC.currentTime+.15, i=0;
  const tick=()=>{ const until=AC.currentTime+.3;
    while(origin+ev[i].t*spu<until){ const e=ev[i]; tone(origin+e.t*spu,e.m+(e.bass?Math.max(MB_SHIFT,-5):MB_SHIFT),e.v,e.d); /* 低音は下げすぎるとスマホのスピーカーで聞こえないので -5 まで */ i++; if(i>=ev.length){ i=0; origin+=len*spu; } } };
  tick(); timers.push(setInterval(tick,60));
}

let AC=null, master=null, cur=null;
function ensureAudio(){
  /* iPhone はマナーモード（消音スイッチ）だと Web の音が消える。「再生」扱いにしてマナーモードでも鳴るようにする */
  try{ if(navigator.audioSession && navigator.audioSession.type!=='playback') navigator.audioSession.type='playback'; }catch(e){}
  if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=+$('#vol').value; master.connect(AC.destination); }
  if(AC.state!=='running') AC.resume().catch(()=>{});
}
/* スマホのブラウザは「指を離した／タップした」ときしか音の再生を許さない。最初のタップで音を使える状態にする。
   アプリを裏に回して戻ったときに止まった音も、ここで再開する */
let pendingSound=null;
function unlockAudio(){ ensureAudio();
  const b=AC.createBuffer(1,1,22050), s=AC.createBufferSource(); s.buffer=b; s.connect(AC.destination); s.start(0);  /* 無音を1回鳴らすと iPhone で音が解禁される */
  AC.resume().then(()=>{ if(pendingSound){ const k=pendingSound; pendingSound=null; if($('#sound').value===k) playSound(k); } }).catch(()=>{}); }
['pointerup','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ if(pendingSound||!AC||AC.state!=='running') unlockAudio(); },{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&AC&&AC.state!=='running') AC.resume().catch(()=>{}); });
/* オルゴールの高さ（半音いくつ下げるか）。たかめ=もとの高さ */
let MB_SHIFT=+(localStorage.getItem(KEY+'-pitch')??-5);
const MB_KINDS=['musicbox','mb_train','mb_lyre','mb_piano','mb_home','mb_cerises','mb_random'];
const NB={}; function noiseBuf(kind){ if(NB[kind]) return NB[kind]; const n=AC.sampleRate*4, b=AC.createBuffer(1,n,AC.sampleRate), d=b.getChannelData(0); let l=0;
  for(let i=0;i<n;i++){ const w=Math.random()*2-1; if(kind==='brown'){ l=(l+0.02*w)/1.02; d[i]=l*3.5; } else d[i]=w; } return NB[kind]=b; }
function loopNoise(kind){ const s=AC.createBufferSource(); s.buffer=noiseBuf(kind); s.loop=true; s.start(); return s; }
function stopSound(){ if(cur){ cur.nodes.forEach(n=>{ try{n.stop&&n.stop();}catch(e){} try{n.disconnect();}catch(e){} }); cur.timers.forEach(clearInterval); cur=null; } }
function playSound(kind){
  stopSound(); localStorage.setItem(KEY+'-sound',kind); if(kind==='off') return; ensureAudio();
  const nodes=[], timers=[], out=AC.createGain(); out.connect(master); nodes.push(out);
  if(kind==='rain'){ /* しとしと雨：やわらかい遠い雨音に、ときどき近くの雨粒。強さがゆっくり波打つ */
    const n=loopNoise('white'), hp=AC.createBiquadFilter(), lp=AC.createBiquadFilter(), g=AC.createGain(), lfo=AC.createOscillator(), lg=AC.createGain();
    hp.type='highpass'; hp.frequency.value=400; lp.type='lowpass'; lp.frequency.value=1800; g.gain.value=.07; lfo.frequency.value=.05; lg.gain.value=.025; lfo.connect(lg).connect(g.gain); lfo.start();
    n.connect(hp).connect(lp).connect(g).connect(out); nodes.push(n,hp,lp,g,lfo,lg);
    timers.push(setInterval(()=>{ if(Math.random()<.45){ const o=AC.createBufferSource(); o.buffer=noiseBuf('white'); const bp=AC.createBiquadFilter(), gg=AC.createGain(); bp.type='bandpass'; bp.frequency.value=1800+Math.random()*2500; bp.Q.value=10;
      const t=AC.currentTime+Math.random()*.2; gg.gain.setValueAtTime(0,t); gg.gain.linearRampToValueAtTime(.02+.07*Math.random(),t+.003); gg.gain.exponentialRampToValueAtTime(.0001,t+.05); o.connect(bp).connect(gg).connect(out); o.start(t); o.stop(t+.07); } },160)); }
  if(kind==='waves'){ const n=loopNoise('brown'), lp=AC.createBiquadFilter(), g=AC.createGain(), lfo=AC.createOscillator(), lg=AC.createGain();
    lp.type='lowpass'; lp.frequency.value=700; g.gain.value=.35; lfo.frequency.value=.09; lg.gain.value=.3; lfo.connect(lg).connect(g.gain); lfo.start();
    n.connect(lp).connect(g).connect(out); nodes.push(n,lp,g,lfo,lg); }
  if(kind==='fire') fireSound(out,nodes,timers);
  if(MB_SONGS[kind]) musicBoxSong(MB_SONGS[kind],out,nodes,timers);
  if(kind==='mb_random'){ const scale=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.5].map(f=>f*Math.pow(2,MB_SHIFT/12)); const dl=AC.createDelay(), fb=AC.createGain(); dl.delayTime.value=.33; fb.gain.value=.32; dl.connect(fb).connect(dl); dl.connect(out); nodes.push(dl,fb);
    const note=()=>{ const f=pick(scale), t=AC.currentTime; [1,2.01].forEach((m,i)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.value=f*m;
      g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(i?.03:.12,t+.01); g.gain.exponentialRampToValueAtTime(.0001,t+2.2); o.connect(g); g.connect(out); g.connect(dl); o.start(t); o.stop(t+2.3); }); };
    timers.push(setInterval(()=>{ if(Math.random()<.75) note(); },650)); }
  cur={nodes,timers};
}
$('#sound').onchange=e=>playSound(e.target.value);
$('#vol').oninput=e=>{ ensureAudio(); master.gain.value=+e.target.value; localStorage.setItem(KEY+'-vol',e.target.value); };
$('#pitch').value=String(MB_SHIFT);
$('#pitch').onchange=e=>{ MB_SHIFT=+e.target.value; localStorage.setItem(KEY+'-pitch',e.target.value); const k=$('#sound').value; if(MB_KINDS.includes(k)) playSound(k); };
/* 前回の音は、最初のタップ（指を離したとき）で鳴らしはじめる */
{ const sv=localStorage.getItem(KEY+'-vol'); if(sv) $('#vol').value=sv; const ss=localStorage.getItem(KEY+'-sound'); if(ss&&ss!=='off'){ $('#sound').value=ss; pendingSound=ss; } }

/* ================= 小窓 ================= */
async function openPip(){
  if(!('documentPictureInPicture' in window)){ toast('この小窓は Chrome か Edge で使えます'); return; }
  if(pip&&!pip.closed){ pip.close(); return; }
  pip=await documentPictureInPicture.requestWindow({width:340,height:230});
  pip.document.head.innerHTML=`<style>body{margin:0;background:#140f22;color:#f6eddc;font-family:"Yu Gothic UI",sans-serif;overflow:hidden}
    .bg{position:fixed;inset:0;background-size:cover;background-position:center 70%;filter:brightness(.8)}
    .t{position:fixed;left:12px;bottom:10px;text-shadow:0 2px 8px #000}.l{font-size:11px;letter-spacing:.3em}.c{font-size:44px;font-weight:300;font-variant-numeric:tabular-nums}</style>`;
  pip.document.body.innerHTML=`<div class="bg" id="pbg"></div><div class="t"><div class="l" id="pl"></div><div class="c" id="pc"></div></div>`;
  pip.addEventListener('pagehide',()=>{ pip=null; onVisible(); });
  updatePip();
}
function updatePip(){ if(!pip||pip.closed) return; const r=ROOMS[roomKey];
  pip.document.getElementById('pbg').style.backgroundImage=`url(${new URL(mode==='break'?(restImg||img(r.rest)):img(r.focus),location.href)})`;
  pip.document.getElementById('pl').textContent=$('#label').textContent; pip.document.getElementById('pc').textContent=$('#clock').textContent; }
$('#pipBtn').onclick=openPip; if(!('documentPictureInPicture' in window)) $('#pipBtn').style.display='none';

/* ================= 確認用（?dev のときだけ表示） ================= */
$('#fastBtn').onclick=()=>{ fast=!fast; $('#fastBtn').textContent='早送り：'+(fast?'ON':'OFF'); if(mode==='ready'){ left=LEN().f; render(); } };
$('#plusBtn').onclick=()=>{ addDone('（確認用）'); if(onIsland){ buildSpots(); playReveal(); } render(); };
$('#plus5Btn').onclick=()=>{ for(let i=0;i<5;i++) addDone('（確認用）'); if(onIsland){ buildSpots(); playReveal(); } render(); };
$('#devTime').onchange=$('#devSeason').onchange=()=>{ restImg=null; setRoom(); if(onIsland) buildSpots(); };
$('#cheer1Btn').onclick=()=>testCheer(1); $('#cheer2Btn').onclick=()=>testCheer(2);
$('#eventBtn').onclick=()=>{ if(mode!=='break'){ mode='break'; left=LEN().b; start(); setRest(true); } breakEvent(true); render(); };
$('#wipeBtn').onclick=()=>{ if(!confirm('記録を全部消して最初からにしますか？')) return; localStorage.removeItem(KEY); location.reload(); };

/* ================= はじまり ================= */
if(S.island>=unlockedIslands()) S.island=0;
initReveal(); setRoom(); render();
requestAnimationFrame(drawIsland); requestAnimationFrame(drawFx);
setTimeout(()=>say(S.done? hey(S.name,'おかえり。今日もいっしょにやる？') : hey(S.name,'はじめまして、もちぐまだよ。いっしょに勉強しよ'),4000),800);
// 季節・時刻が変わったら絵を切り替える（1分ごとに確認）
let lastV=variant(); setInterval(()=>{ const v=variant(); if(v!==lastV){ lastV=v; restImg=null; setRoom(); } },60000);

/* ================= 使い方ガイド（初めて開いたときに自動で出る／？ボタンでいつでも） ================= */
const GUIDE=[
  {img:'img/room_home_focus_night.jpg', t:'もちぐまといっしょに勉強しよう',
   p:'「はじめる」を押すと25分の集中タイム。\nもちぐまも隣でいっしょに勉強するよ。\n25分がんばれたら、もちぐまがほめてくれる。\nそのあと5分の休憩。これをくり返そう。'},
  {img:'img/room_home_rest_night.jpg', t:'集中中は、この画面を開いたままで',
   p:'ほかのタブやアプリに切りかえると、時計が止まるよ。\nちょっとよそ見しても、1回の集中で合計90秒まではセーフ。\n音楽はPCで流してOK。\nほかの画面も使いたいときは「小窓」を出しておけば、時間が進むよ。'},
  {img:'img/room_books_focus.jpg', t:'終わったら、ひとこと記録',
   p:'集中が終わったら「何をしたか」をひとこと書こう。\n（例：英単語50個、数学の問題集p.30まで）\n書くと1回ぶんとして島に反映されるよ。'},
  {img:'img/island1_full_night.jpg', t:'島は休憩中だけ見られる',
   p:'集中するたびに、島に新しい建物が建っていく。\n島を見られるのは休憩中だけ。「島を見る」で見に行こう。\n休憩中は、流れ星や手紙、ねこの訪問など、ちいさなできごとも。'},
  {img:'img/room_dome_focus.jpg', t:'建物に入って、そこで勉強',
   p:'建った建物をタップすると、その部屋に入れるよ。\n本屋の屋根裏、灯台、パン屋の2階、天文台…\n島が全部そろったら、港から船で次の島へ。'},
  {img:'img/island1_full_winter.jpg', t:'季節と時間で景色が変わる',
   p:'昼は青空、夜は星空。冬は雪、春は桜。\n下の「音」で雨・波・焚き火・オルゴールを流せるよ。\n「記録」には、これまでの記録と、もちぐまからの手紙。'},
  {img:'icons/icon-512.png', t:'アプリとして入れておくと便利',
   p:'PC（Chrome・Edge）：アドレスバーの右の「インストール」ボタン。\nスマホ：共有メニューから「ホーム画面に追加」。\n記録はこの端末に保存されるよ。「記録」→「記録を保存」でバックアップもできるよ。'},
];
let gi=0;
function showGuide(i){ gi=Math.max(0,Math.min(GUIDE.length-1,i)); const g=GUIDE[gi];
  $('#gStep').textContent=`つかいかた ${gi+1} / ${GUIDE.length}`; $('#gImg').src=g.img; $('#gTitle').textContent=g.t; $('#gText').textContent=g.p;
  $('#gDots').innerHTML=GUIDE.map((_,k)=>`<i class="${k===gi?'on':''}"></i>`).join('');
  $('#gPrev').style.visibility=gi?'visible':'hidden'; $('#gNext').textContent=gi===GUIDE.length-1?'はじめよう':'つぎへ'; $('#helpModal').classList.add('open'); }
function closeGuide(){ $('#helpModal').classList.remove('open'); if(!S.guided){ S.guided=1; save(); } if(!S.askedName) setTimeout(openName,400); }
/* ================= 名前 ================= */
function openName(){ $('#nameText').value=S.name||''; $('#nameOk').disabled=!S.name; $('#nameModal').classList.add('open'); setTimeout(()=>$('#nameText').focus(),100); }
function closeName(){ $('#nameModal').classList.remove('open'); S.askedName=1; save(); }
$('#nameText').oninput=()=>{ $('#nameOk').disabled=!$('#nameText').value.trim(); };
$('#nameText').onkeydown=e=>{ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); if(!$('#nameOk').disabled) $('#nameOk').click(); } };
$('#nameOk').onclick=()=>{ const n=$('#nameText').value.trim().slice(0,12); if(!n) return; const first=!S.name; S.name=n; closeName(); say(first?`${n}、よろしくね！ いっしょにがんばろ`:`これから「${n}」って呼ぶね`,4500); };
$('#nameLater').onclick=()=>{ closeName(); if(!S.name) say('名前は「記録」からいつでも教えてね',4000); };
$('#nameBtn').onclick=()=>{ $('#letterModal').classList.remove('open'); openName(); };
$('#helpBtn').onclick=()=>showGuide(0);
$('#gPrev').onclick=()=>showGuide(gi-1);
$('#gNext').onclick=()=>gi===GUIDE.length-1?closeGuide():showGuide(gi+1);
$('#gSkip').onclick=closeGuide;
if(!S.guided) setTimeout(()=>showGuide(0),600); else if(!S.askedName) setTimeout(openName,1200);
