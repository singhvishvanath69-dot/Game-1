// ===== PSB Arena : game =====
const $=id=>document.getElementById(id),rnd=Math.random,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const GUNS=[{n:'AK',h:220,hm:140,b:61,bm:32,r:120,m:30},{n:'P.S.B',h:195,b:15,r:700,m:8},{n:'DD',h:195,b:40,r:500,m:10},{n:'S.P.',h:60,b:25,r:250,m:20},{n:'M4',h:185,hm:120,b:53,bm:29,r:110,m:30},{n:'AWM',h:1100,hm:225,b:150,bm:90,r:1400,m:5},{n:'Deagle',h:495,b:90,r:400,m:7},{n:'MP40',h:148,hm:100,b:48,bm:27,r:90,m:32},{n:'M1887',h:550,hm:250,b:100,r:900,m:2},{n:'LMG',h:80,b:35,r:100,m:80},{n:'पिस्तौल',h:160,hm:90,b:34,bm:20,r:230,m:15},{n:'चाकू',h:75,b:75,r:420,m:1,melee:2.4},{n:'तलवार',h:110,b:110,r:650,m:1,melee:3.2},{n:'घूंसा',h:40,b:40,r:550,m:1,melee:2.4}],NG=10,SIDES=[10,11,12],FIST=13,GCOL=[0xd9a441,0xe8e8e8,0x66a3ff,0xff6b6b];
// 8m तक पूरा डैमेज, 35m से आगे सबसे कम, बीच में धीरे-धीरे घटता
function gunDmg(G,head,dist){const hi=head?G.h:G.b,lo=(head?G.hm:G.bm)??hi,t=Math.max(0,Math.min(1,(dist-8)/27));return Math.round(hi-(hi-lo)*t)}
const rng=(a,b)=>b===undefined||b===a?''+a:b+'-'+a;
const OUT=[[0x2b2d33,0xff6a1a,'Tactical',0],[0x9c8a5f,0x3b3a2a,'Desert',300],[0x3f5a38,0xc9b458,'Forest',400],[0xcfd6dc,0x3a6ea5,'Arctic',500],[0x7a1f1f,0xffffff,'Crimson',600],[0x1f3550,0x40c4ff,'Navy',700],[0x4b2a6b,0xffd23f,'Violet',800],[0x8a6a1c,0x111111,'Gold',1000]];
const PANT=[0x2e3036,0x1f3a5f,0x5a4630,0x3f5a38,0x111111,0x8a8f98,0x6b1f1f,0xd8cfb8],CLOTH=['Tactical','T-Shirt','Jacket','Hoodie'],HAIRS=['Crop','Spiky','Long','Cap'],HCOL=[0x1a1a1a,0x4a2f1b,0xe0c060,0xb03a1a,0xdddddd,0x2a5fc9,0xe05a9a,0x2fa04a];
let S=JSON.parse(localStorage.psb||'null')||{id:'PSB'+Math.floor(1e5*rnd()),name:'Player',coins:1000,min:0,own:[0],eq:0,hs:0,hc:0,friends:[]};
S.sens=S.sens||10;S.diff=S.diff===undefined?1:S.diff;S.gc=S.gc||0;S.pn=S.pn||0;S.cl=S.cl||0;S.w=S.w||0;S.aim=S.aim||100;S.aa=S.aa===undefined?1:S.aa;S.sz=S.sz||{};S.inv=!!S.inv;S.hs=S.hs||0;S.hc=S.hc||0;S.own=S.own||[0];S.friends=S.friends||[];
const save=()=>localStorage.psb=JSON.stringify(S),uid=S.id,LK=()=>({o:S.eq,hs:S.hs,hc:S.hc,pn:S.pn,cl:S.cl,w:S.w||0}),ray=new THREE.Raycaster();
let STAT,linked=false,ping=0,bat='',BT,RT,GT,SUN=null,gen=0,BND=null,db=null,online={},users={},party=null,mode='single',oppId=null,mid=null,R,sc,cam,obs=[],wallM=[],flags=[],pods=[],me,opp,keys={},yaw=0,pitch=0,joy={x:0,y:0},firing=false,scoped=false,playing=false,last=0,score=[0,0],roundOver=false,roundT=0,phase=0,selT=0,cdT=0,pick=[],tgt=null,lastSend=0,xrayT=0,jumpReq=false,pHp=200,glT=0,camD=3,camP=null,EDIT=false,exitT=0,team=false,isHost=false,botT=null,mate,jumpHold=false,autoRun=false,AC,CT,dp,invT;
const dbe=e=>toast('Database error: '+((e&&(e.code||e.message))||e)+' — Firebase Rules में read/write true करें');
const toast=t=>{const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2500)};
const clampP=p=>Math.max(-.75,Math.min(.75,p)),sens=()=>S.sens/10*(scoped?.4*(S.ssc??100)/100:1);
function setAim(v){S.aim=+v;$('av').textContent=v+'%';aimSize();save()}
function aimSize(){const k=(S.aim||100)/100;for(const id of['cross','aimpv']){const e=$(id);if(e){e.style.width=e.style.height=44*k+'px'}}}
function setSens(v){S.sens=+v;$('sv').textContent=v;save()}
function level(){let l=1,m=S.min;while(m>=15*l){m-=15*l;l++}return l} // Lv1->2: 15 min, Lv2->3: 30 min ...
setInterval(()=>{S.min+=1/6;save()},10000);

// ---------- Login ----------
async function social(p){if(!window.FB_OK)return toast('Firebase लोड नहीं हुआ (नेटवर्क/ad-blocker जाँचें), अभी Guest खेलें');
 try{const r=await firebase.auth().signInWithPopup(p==='g'?new firebase.auth.GoogleAuthProvider():new firebase.auth.FacebookAuthProvider());S.photo=r.user.photoURL||'';goLobby(S.uname||r.user.displayName||'Player')}catch(e){toast(e.message)}}
function guest(){goLobby(S.uname||'Player')}
// ---------- Username: सबका अलग (names/{नाम} = खिलाड़ी की id) ----------
const unKey=n=>n.normalize('NFC').toLowerCase().replace(/\s+/g,'');
const unGood=n=>[...n].length>=3&&[...n].length<=20&&/^[\p{L}\p{M}\p{N} _-]+$/u.test(n)&&[...unKey(n)].length>=3;
function askName(msg){$('unbox').hidden=false;$('unm').textContent=msg||'';if(!$('un').value)$('un').value=S.uname||(S.name&&S.name!=='Player'?[...S.name].slice(0,20).join(''):'')}
// true = मिल गया, false = किसी और का है, null = अभी जाँच नहीं हो सकी
async function claimName(n){if(!db||!linked)return null;try{const r=await Promise.race([db.ref('names/'+unKey(n)).transaction(v=>v&&v!==uid?v:uid),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),7000))]);return r.snapshot.val()===uid}catch(e){console.warn('username:',e.message);return null}}
async function unameOk(){const n=$('un').value.trim().replace(/\s+/g,' ');if(!unGood(n))return $('unm').textContent='3 से 20 अक्षर: अक्षर, अंक, space, _ या -';
 $('unok').disabled=true;$('unm').textContent='जाँच रहे हैं...';const ok=await claimName(n);$('unok').disabled=false;
 if(ok===false)return $('unm').textContent='यह username पहले से किसी का है, दूसरा डालें';
 S.uname=S.name=n;S.unOk=ok===true;save();$('unbox').hidden=true;$('unm').textContent='';refresh();if(db){db.ref('online/'+uid).update({name:n}).catch(dbe);db.ref('users/'+uid).update({name:n}).catch(dbe)}
 if(ok===null)toast('अभी जाँच नहीं हो सकी, internet मिलने पर पक्का होगा')}
let unBusy=false;
async function unSync(){if(unBusy||!S.in||!S.uname||S.unOk||!linked)return;unBusy=true;const ok=await claimName(S.uname);unBusy=false;if(ok===true){S.unOk=true;save()}else if(ok===false){const old=S.uname;S.uname='';save();$('un').value=old;askName('यह username किसी और ने ले लिया है, दूसरा डालें')}}
setInterval(unSync,5000);
function logout(e){e.stopPropagation();S.in=false;save();try{firebase.auth().signOut()}catch(_){}location.reload()}
// ===== बर्फ़ीली रात का अपना बैकग्राउंड (code से बना) =====
function winterArt(cv){const w=cv.clientWidth,hh=cv.clientHeight;if(!w||!hh)return;const d=Math.min(2,window.devicePixelRatio||1);if(cv.width===Math.round(w*d)&&cv.height===Math.round(hh*d))return;cv.width=Math.round(w*d);cv.height=Math.round(hh*d);
 const x=cv.getContext('2d'),W=1000,H=1000*hh/w;x.setTransform(cv.width/W,0,0,cv.width/W,0,0);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,gy=H*.66;
 const G=(y0,y1,...c)=>{const g=x.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g},P=(f,...p)=>{x.fillStyle=f;x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill()},glow=(cx,cy,R,c)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,c);g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(cx-R,cy-R,R*2,R*2)};
 x.fillStyle=G(0,gy,'#171443','#3a3f8f','#8fb4e8');x.fillRect(0,0,W,H);glow(W*.24,H*.2,300,'#8f6bff55');glow(W*.72,H*.12,340,'#3fd8ff44');glow(W*.5,gy,420,'#e8f6ff99');
 for(let i=0;i<90;i++){x.fillStyle=`rgba(255,255,255,${.3+r()*.6})`;x.fillRect(r()*W,r()*gy*.55,1.6,1.6)}
 [[.34,'#6f7fc0','#c9d8f4'],[.22,'#4d5c9e','#a9c0ec']].forEach(([k,c1,c2])=>{for(let px=-80;px<W+80;px+=110+r()*90){const t=gy-H*k*(.55+r()*.45),bw=90+r()*80;P(c1,[px-bw,gy],[px,t],[px+bw,gy]);P(c2,[px-bw*.28,t+(gy-t)*.28],[px,t],[px+bw*.3,t+(gy-t)*.3],[px+bw*.08,t+(gy-t)*.23],[px-bw*.08,t+(gy-t)*.34])}});
 // बर्फ़ के नुकीले स्तंभ
 const spire=(cx,h,bw)=>{P(G(gy-h,gy,'#f2fbff','#6fb7f0'),[cx-bw,gy],[cx-bw*.5,gy-h*.72],[cx,gy-h],[cx+bw*.12,gy]);P(G(gy-h,gy,'#a8d8ff','#3f7fd0'),[cx+bw*.12,gy],[cx,gy-h],[cx+bw*.55,gy-h*.62],[cx+bw,gy])};
 [[.17,.3,26],[.21,.44,34],[.25,.24,22],[.76,.26,24],[.8,.48,36],[.85,.3,26]].forEach(a=>spire(W*a[0],H*a[1],a[2]));
 const pine=(cx,b,h)=>{x.fillStyle='#3b2b22';x.fillRect(cx-h*.04,b-h*.1,h*.08,h*.12);for(let i=0;i<5;i++){const y=b-h*.08-i*h*.17,bw=h*.34*(1-i*.15);P('#14503f',[cx-bw,y],[cx,y-h*.3],[cx+bw,y]);P('#eaf6ff',[cx-bw*.45,y-h*.165],[cx,y-h*.3],[cx+bw*.45,y-h*.165],[cx+bw*.14,y-h*.14],[cx-bw*.1,y-h*.19])}};
 pine(W*.05,gy+22,H*.5);pine(W*.12,gy+8,H*.3);pine(W*.95,gy+22,H*.52);pine(W*.89,gy+6,H*.28);
 // जमी हुई झील
 x.fillStyle=G(gy,H,'#e3f6ff','#4fb4e6','#14578f');x.fillRect(0,gy,W,H-gy);x.save();x.translate(W*.5,gy+(H-gy)*.6);x.scale(1,.28);glow(0,0,300,'#ffffffaa');x.strokeStyle='#ffffffcc';x.lineWidth=3;for(const R of[150,215]){x.beginPath();x.arc(0,0,R,0,7);x.stroke()}x.restore();
 x.strokeStyle='#ffffff66';x.lineWidth=1.2;for(let i=0;i<26;i++){let px=r()*W,py=gy+r()*(H-gy);x.beginPath();x.moveTo(px,py);for(let k=0;k<3;k++){px+=(r()-.5)*90;py+=(r()-.3)*16;x.lineTo(px,py)}x.stroke()}
 const gift=(cx,cy,a,col)=>{x.fillStyle='#0004';x.beginPath();x.ellipse(cx,cy+a*.5,a*.8,a*.18,0,0,7);x.fill();x.fillStyle=col;x.fillRect(cx-a/2,cy-a/2,a,a);x.fillStyle='#ffd75a';x.fillRect(cx-a*.08,cy-a/2,a*.16,a);x.fillRect(cx-a/2,cy-a*.08,a,a*.16);x.fillStyle='#f4fbff';x.fillRect(cx-a*.55,cy-a*.62,a*1.1,a*.16)};
 gift(W*.075,H*.8,62,'#b3262f');gift(W*.135,H*.85,40,'#1f7a55');gift(W*.93,H*.81,58,'#1f5fa8');gift(W*.865,H*.86,38,'#b3262f');
 if(cv.dataset.hero)glow(W*.5,H*.4,230,'#ffffff55');
 for(let i=0;i<160;i++){x.fillStyle=`rgba(255,255,255,${.35+r()*.6})`;x.beginPath();x.arc(r()*W,r()*H,.8+r()*2.4,0,7);x.fill()}}
const drawArt=()=>document.querySelectorAll('.wart').forEach(winterArt);addEventListener('resize',()=>setTimeout(drawArt,200));setInterval(drawArt,700);
function lobbyStyle(){const l=$('lobby');l.classList.toggle('v2',!S.oldlob);if($('oldlob'))$('oldlob').checked=!!S.oldlob;drawArt()}
function termsOk(){S.terms=1;save();$('terms').hidden=true}
// ===== लोडिंग: 3D मॉडल आने तक (ज़्यादा से ज़्यादा 15 सेकेंड) =====
function loading(){const t0=Date.now();let p=0;drawArt();const id=setInterval(()=>{const t=Date.now()-t0,real=(GLB.got[0]+GLB.got[1])/2,over=!GLB.busy&&t>1800;
 p=Math.max(p,Math.min(99,Math.max(Math.min(t/2200,1)*30,30+real*70)));if(over||t>15000)p=100;$('lbi').style.width=p+'%';$('lbt').textContent='गेम लोड हो रहा है, कृपया इंतज़ार करें... '+Math.round(p)+'%';
 if(p>=100){clearInterval(id);setTimeout(()=>{$('load').hidden=true;if(!S.terms)$('terms').hidden=false},350)}},120)}
function goLobby(n){S.name=S.uname||n||S.name;S.in=true;save();$('splash').hidden=true;$('lobby').hidden=false;lobbyStyle();connect();refresh();initPreview();bigRank();adLobby();fs();if(!S.uname)askName()}
let seen=false;
function connect(){if(db||!S.in||!window.FB_OK||(window.NODE_WAIT&&!window.NODE_DB))return;db=window.NODE_DB||firebase.database();presence()}
window.onFB=connect;setInterval(connect,3000);
setTimeout(()=>{if(!window.FB_OK)$('net').textContent='🔴 Firebase load नहीं हुआ (internet/ad-blocker जाँचें)'},12000);
function togglePlayers(){const a=$('side');if(a.classList.toggle('float'))document.body.appendChild(a);else $('lobby').appendChild(a);renderOnline()}
function refresh(){noteBest();$('sens').value=S.sens;if($('aa'))$('aa').checked=!!S.aa;if($('aim')){$('aim').value=S.aim;$('av').textContent=S.aim+'%';aimSize()}$('sv').textContent=S.sens;$('invy').checked=S.inv;$('hdc').checked=!!S.hd;$('lite').checked=liteOn();$('mu').checked=!!S.mu;$('unl').checked=!!S.unl;$('dbtn').textContent='Bot: '+LV[S.diff];rankUI();mapUI();if(db)db.ref('users/'+uid).update({crp:S.crp||0,rp:S.rp||0,best:bestPub(),g:S.guild||'',coins:S.coins});{const q=S.ts||{k:0,m:0,h:0,n:0,d:0};$('stats').textContent='Kills '+q.k+' · Matches '+q.m+' · HS '+(q.n?Math.round(q.h*100/q.n):0)+'% · Damage '+q.d}$('pn').textContent=S.name;$('pl').textContent=$('pl2').textContent=level();$('cn').textContent=S.coins;$('pid').textContent=$('myid').textContent=S.id;$('pt').textContent='Playtime: '+Math.floor(S.min)+' min';shop();renderOnline()}
function upd(){save();refresh();paintPrev();if(db)db.ref('online/'+uid).update(LK())}
const PARA=[['तिरंगा नारंगी',0,0xff9933],['हरा',300,0x138808],['नीला',500,0x1e6fd9],['Gold',900,0xf5b301]],SKINS=[['Default',0,0x4a4f57],['Red Dragon',500,0xb3261e],['Blue Ice',700,0x2a8fd6],['Golden',1200,0xd9a21b],['Neon Green',900,0x2ecc71]];
function buy(own,key,i,name,cost,col,btn){S[own]=S[own]||[0];const has=S[own].includes(i);btn(name+(has?((S[key]||0)===i?' ✔':''):' Ⓟ'+cost),()=>{if(!has){if(S.coins<cost)return toast('Coins कम हैं');S.coins-=cost;S[own].push(i)}S[key]=i;upd()},(S[key]||0)===i,col)}
// ---------- Online / Friends / Party ----------
function presence(){['starts','accepts','invites','left'].forEach(k=>db.ref(k+'/'+uid).remove().catch(dbe));
 db.ref('req/'+uid).on('value',s=>{reqs=s.val()||{};for(const i in reqs)if(reqs[i].acc){addF(i);toast(reqs[i].n+' अब आपका friend है');delete reqs[i];db.ref(`req/${uid}/${i}`).remove()}$('mn').textContent=Object.keys(reqs).length||''});
 db.ref('config/version').on('value',s=>{if(s.val()>3)$('upd').hidden=false});
 db.ref('.info/connected').on('value',s=>{linked=!!s.val();netUI();$('net').textContent=s.val()?'🟢 Online जुड़े हैं':'🔴 Online server से जुड़ रहे हैं...';if(!s.val())return;const r=db.ref('online/'+uid);r.onDisconnect().remove();r.set({name:S.name,lvl:level(),st:playing?'playing':'lobby',photo:S.photo||'',...LK()}).catch(dbe)});
 db.ref('left/'+uid).on('value',s=>{const v=s.val();if(!v)return;db.ref('left/'+uid).remove();if(playing&&v===mid){toast('दोस्त मैच से बाहर चला गया');toLobby()}});
 if(!S.born){S.born=Date.now();save()}db.ref('users/'+uid).set({born:S.born,best:bestPub(),coins:S.coins,name:S.name,lvl:level(),t:Date.now(),last:Date.now(),min:Math.round(S.min),photo:S.photo||'',o:S.eq,rp:S.rp||0,crp:S.crp||0,g:S.guild||''});adminListen();
 db.ref('online').on('value',s=>{const n=s.val()||{};if(seen)Object.keys(n).forEach(i=>{if(i!==uid&&!online[i]&&n[i].name)toast('🟢 '+n[i].name+' online आया')});seen=true;online=n;renderOnline()},dbe);
 db.ref('users').limitToLast(60).on('value',s=>{users=s.val()||{};renderOnline()},dbe);
 db.ref('invites/'+uid).on('value',s=>{const v=s.val();if(!v)return;db.ref('invites/'+uid).remove();if(BLOCK[v.from]>Date.now())return;showInvite.from=v.from;showInvite(v.name);
  $('ivb').onclick=()=>{$('inv').hidden=true;if(playing)leaveMatch();db.ref('accepts/'+v.from).set({by:uid,name:S.name,look:LK()}).catch(dbe);party={role:'guest',pid:v.from,pname:v.name};renderParty()};
  clearTimeout(invT);invT=setTimeout(()=>$('inv').hidden=true,4000)}); // 4 सेकंड में Accept
 db.ref('accepts/'+uid).on('value',s=>{const v=s.val();if(!v)return;db.ref('accepts/'+uid).remove();if(playing)leaveMatch();party={role:'host',pid:v.by,pname:v.name,look:v.look,pm:'vs'};renderParty();toast(v.name+' जुड़ गया');showMaps()});
 db.ref('starts/'+uid).on('value',s=>{const v=s.val();if(!v)return;db.ref('starts/'+uid).remove();if(banned)return;if(v.mm){mmStop&&mmStop();if(!playing)begin('online',v.host,v.mid,'vs',false);return}if(v.cs){if(!party&&mmStop){mmStop();party={role:'guest',pid:v.pid,pname:(online[v.pid]||{}).name||'Friend',tmp:true}}if(playing)leaveMatch();csN=v.n;sel='cs'+v.cs;mapUI();beginCS(v.cs,v.room)}else if(v.br){if(playing)leaveMatch();sel='br';mapUI();startBR({id:v.br,t:v.t})}else begin('online',v.host,v.mid,v.pm,false)})}
function ava(n,ph,o){const d=document.createElement('div');d.className='av';d.style.background='#'+(OUT[o||0]||OUT[0])[1].toString(16).padStart(6,'0');d.textContent=(n||'?')[0].toUpperCase();
 if(ph&&/^https:\/\//.test(ph)){const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>{d.textContent='';d.style.backgroundImage='url("'+ph.replace(/["\\()\s]/g,'')+'")';d.style.backgroundSize='cover';d.style.backgroundPosition='center'};im.src=ph}return d}
function renderOnline(){if(party&&online[uid]&&!online[party.pid]){party=null;toast('दोस्त Offline हो गया');renderParty()}if(playing&&me.online&&online[uid]&&!online[oppId]){toast('सामने वाला disconnect हो गया');toLobby()}
 const q=($('fid').value||'').toLowerCase(),all=[...new Set([...Object.keys(users),...Object.keys(online)])].filter(i=>i!==uid),ids=all.filter(i=>!q||i.toLowerCase().includes(q)||((online[i]||users[i]||{}).name||'').toLowerCase().includes(q));
 const on=all.filter(i=>online[i]).length;$('oc').textContent='Online: '+on+' | Offline: '+(all.length-on);
 ids.sort((a,b)=>(online[a]?0:2)+(S.friends.includes(a)?0:1)-(online[b]?0:2)-(S.friends.includes(b)?0:1));const l=$('ol');l.innerHTML='';
 ids.forEach(i=>{const u=online[i]||users[i]||{},d=document.createElement('div');d.className='row2';const av=ava(u.name,u.photo||(users[i]||{}).photo,u.o);if(online[i])av.className='av on';av.onclick=()=>showProfile(i);d.appendChild(av);
  const t=document.createElement('div');t.className='nm';const n=document.createElement('b');n.textContent=(S.friends.includes(i)?'★':'')+(u.name||i);n.onclick=()=>showProfile(i);t.appendChild(n);const rk=document.createElement('span'),ri=rankIdx((users[i]||{}).rp||0);rk.className='urk';rk.innerHTML=badge(ri,'mini')+RANKS[ri][0];t.appendChild(rk);if(!online[i]){const ls=document.createElement('small');ls.className='seen';ls.textContent=seenText((users[i]||{}).last||(users[i]||{}).t);t.appendChild(ls)}
  const p=document.createElement('button');p.textContent='➕';p.onclick=()=>sendReq(i);t.appendChild(p);d.appendChild(t);
  if(online[i]){const c=document.createElement('button');c.textContent='⚔\nChallenge';c.onclick=()=>invite(i);d.appendChild(c)}l.appendChild(d)})}
let reqs={},sel='br';
const seenText=t=>{if(!t)return'आख़िरी बार: पता नहीं';const m=Math.max(0,Math.floor((Date.now()-t)/60000));return'आख़िरी बार: '+(m<1?'अभी-अभी':m<60?m+' मिनट पहले':m<1440?Math.floor(m/60)+' घंटे पहले':Math.floor(m/1440)+' दिन पहले')};
function sendReq(i){if(!db)return toast('Online नहीं हैं');db.ref(`req/${i}/${uid}`).set({n:S.name}).catch(dbe);toast('Friend request भेजी (Offline को बाद में दिखेगी)')}
function addF(i){if(!S.friends.includes(i)){S.friends.push(i);save()}}
function modal(t){$('mdt').textContent=t;const b=$('mdb');b.innerHTML='';$('md').hidden=false;return b}
function line(b,text,label,f){const d=document.createElement('div');d.textContent=text+' ';if(label){const x=document.createElement('button');x.textContent=label;x.onclick=f;d.appendChild(x)}b.appendChild(d)}
function showMail(){const b=modal('Friend Requests');const k=Object.keys(reqs);if(!k.length)line(b,'कोई request नहीं');k.forEach(i=>line(b,reqs[i].n+' ('+i+')','Accept',()=>{addF(i);db.ref(`req/${uid}/${i}`).remove();db.ref(`req/${i}/${uid}`).set({n:S.name,acc:1});$('md').hidden=true}))}
function showFriends(){const b=modal('Friends');if(!S.friends.length)line(b,'अभी कोई friend नहीं');S.friends.forEach(i=>line(b,((online[i]||users[i]||{}).name||i)+(online[i]?' 🟢':' ⚪'),online[i]?'⚔ Challenge':null,()=>{invite(i);$('md').hidden=true}))}
async function showBoard(cs){const title=cs?'C.S. Leaderboard':'B.R. Leaderboard',b=modal(title),key=cs?'crp':'rp';
 const tabs=document.createElement('div');[['🏝 B.R.',0],['⚔ C.S.',1]].forEach(([t,v])=>{const x=document.createElement('button');x.textContent=t;if(!!cs===!!v)x.className='on';x.onclick=()=>showBoard(v);tabs.appendChild(x)});b.appendChild(tabs);
 const wait=document.createElement('div');wait.textContent='लोड हो रहा है...';b.appendChild(wait);let all=users;
 if(db&&linked)try{all=(await db.ref('users').once('value')).val()||users}catch(_){}
 if(!wait.isConnected)return;wait.remove();
 const m={...all,[uid]:{...all[uid],name:S.name,[key]:S[key]||0}},list=Object.entries(m).filter(([i,u])=>u&&u.name&&(i===uid||u[key]>0)).sort((x,y)=>(y[1][key]||0)-(x[1][key]||0)),mine=list.findIndex(x=>x[0]===uid);
 const row=(k)=>{const[i,u]=list[k],p=u[key]||0,d=document.createElement('div');d.className='lbr'+(i===uid?' me':'');const n=document.createElement('b');n.textContent='#'+(k+1);const nm=document.createElement('span');nm.textContent=u.name+(i===uid?' (आप)':'');const rk=document.createElement('small');rk.textContent=RANKS[rankIdx(p)][0]+' · '+p+' RP';const bd=document.createElement('span');bd.innerHTML=badge(rankIdx(p),'mini');d.append(n,bd,nm,rk);b.appendChild(d)};
 for(let k=0;k<Math.min(20,list.length);k++)row(k);if(mine>=20)row(mine);
 if(!db||!linked){const d=document.createElement('small');d.textContent='Offline: सिर्फ़ इस फ़ोन पर सेव जानकारी';b.appendChild(d)}}
function showMaps(){$('maps').hidden=false}
function mapUI(){$('bsz').textContent='BR: '+['Solo','Duo','Trio','Squad'][teamN-1];$('bts').textContent='BR Bots: '+(S.nobot?'Off':'On');$('tsz').textContent='Team: '+csN+'v'+csN;if(sel[0]==='c'){$('mt').textContent='CLASH SQUAD';$('ms').textContent=csN+'v'+csN+' · पहले 4 Round';return}$('mt').textContent=sel==='br'?'BATTLE ROYALE':'WAREHOUSE 1v1';$('ms').textContent=sel==='br'?'(Taj Mahal / Peak Map) · 30 Players · 5-Min Zone':'Containers · Best of 5 Rounds'}
function pickMap(m){sel=m;mapUI();$('maps').hidden=true;toast($('mt').textContent+' चुना गया')}
// ===== Background music: game खुलते ही loop में, match में बंद =====
// Web Audio से बजता है, इसलिए फ़ोन के म्यूज़िक प्लेयर / notification में नहीं आता
let MC=null,mGain=null;
function bgmInit(){const C=window.AudioContext||window.webkitAudioContext,O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(MC||!C)return;MC=new C();mGain=MC.createGain();mGain.gain.value=(S.vm??100)/100;mGain.connect(MC.destination);
 fetch('music.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((ok,no)=>(O?new O(1,1,22050):MC).decodeAudioData(d,ok,no))).then(buf=>{ // mono 22kHz: कम मेमोरी
  const n=buf.length,one=MC.createBuffer(1,n,buf.sampleRate),out=one.getChannelData(0);for(let c=0;c<buf.numberOfChannels;c++){const x=buf.getChannelData(c);for(let i=0;i<n;i++)out[i]+=x[i]/buf.numberOfChannels}
  const src=MC.createBufferSource();src.buffer=one;src.loop=true;src.connect(mGain);src.start()}).catch(()=>{})}
function bgm(){if(document.hidden||(playing&&!S.mu)){if(MC&&MC.state==='running')MC.suspend()}else{bgmInit();if(MC&&MC.state!=='running')MC.resume().catch(()=>{})}}
function bgmStop(){MC&&MC.suspend();AC&&AC.suspend()}
addEventListener('pointerdown',bgm,true);document.addEventListener('visibilitychange',()=>{if(document.hidden)bgmStop();else bgm()});addEventListener('pagehide',bgmStop);document.addEventListener('freeze',bgmStop);setInterval(bgm,300);
function go(){if(mmStop||cntId||brWait)return cancelSearch();if(party&&party.role!=='host')return toast('Host START दबाएगा');go0()}
// START दबाने के बाद वही बटन CANCEL बन जाता है
function cancelSearch(){if(party)return toast('टीम मैच शुरू हो रहा है, अब रद्द नहीं होगा');
 if(mmStop){mmStop();return toast('खोज रद्द की गई')}
 if(brWait){brCancel=true;$('wait').hidden=true;return toast('खोज रद्द की गई')}
 if(cntId){if(!cntCan)return toast('सामने वाला खिलाड़ी तैयार है, अब रद्द नहीं होगा');clearInterval(cntId);cntId=null;$('wait').hidden=true;toast('रद्द किया गया')}}
setInterval(()=>{const b=$('gob');if(!b)return;const on=!!(mmStop||cntId||(brWait&&!brCancel));if(b.classList.contains('cancel')!==on){b.classList.toggle('cancel',on);b.innerHTML=on?'CANCEL<small>रद्द करें</small>':'START<small>MATCH</small>'}},150);
function go0(){if(banned)return toast('Account ban है');if(cntId||brWait)return toast('मैच शुरू हो रहा है...');if(mmStop)return toast('खिलाड़ी ढूँढ रहे हैं...');if(sel[0]==='c')return party||csN<2?beginCS(+sel[2]):startCS(+sel[2]);if(sel==='br'){if(party&&party.role!=='host')return toast('Host START दबाएगा');return startBR()}startBtn()}
function invite(id){if(!db)return toast('Firebase चालू नहीं है');db.ref('invites/'+id).set({from:uid,name:S.name,t:Date.now()}).catch(dbe);toast('Request भेजा')}
function addFriend(){const v=$('fid').value.trim();if(!v||v===uid)return;if(!S.friends.includes(v)){S.friends.push(v);save()}renderOnline();if(online[v])invite(v);else toast('Friend जुड़ा, पर अभी Offline है')} // जोड़ते ही Online हो तो request जाती है
function renderParty(){$('lv').hidden=!party;$('mbtn').textContent=party?(party.role!=='host'?'Mode: Host चुनेगा':party.pm==='team'?'Mode: दोस्त के साथ (Team)':'Mode: दोस्त के विरोध में (1v1)'):(mode==='single'?'Mode: Single':'Mode: Opponent');$('gob').style.opacity=party&&party.role!=='host'?.5:1;paintPrev()}
function leaveParty(){party=null;renderParty()}
function toggleMode(){if(party){if(party.role!=='host')return toast('Mode सिर्फ़ Host बदलेगा');party.pm=party.pm==='team'?'vs':'team';return renderParty()}mode=mode==='single'?'opp':'single';renderParty()}
function startBtn(){if(navigator.onLine===false){party=null;renderParty();toast('नेट नहीं है: Offline, Bot के साथ');return begin('bot')}if(party){if(party.role!=='host')return toast('Host START दबाएगा');const m=uid+'_'+party.pid+'_'+Date.now();db.ref('starts/'+party.pid).set({host:uid,mid:m,pm:party.pm}).catch(dbe);return begin('online',party.pid,m,party.pm,true)}
 if(mode==='single')return startWH();const ids=Object.keys(online).filter(i=>i!==uid&&online[i].st==='lobby');if(!db||!ids.length)return toast('Opponent मोड: पहले किसी को Invite करें');invite(ids[0])}
// लॉबी preview: दोनों खिलाड़ी साथ-साथ
let pr,ps,pc,pA,pB,pw=0,ph=0;

// ---------- Character (tactical operator) ----------
function capGeo(r,hh){const pts=[],n=8;for(let i=0;i<=n;i++){const a=-Math.PI/2+i*Math.PI/2/n;pts.push(new THREE.Vector2(Math.max(.0001,Math.cos(a)*r),Math.sin(a)*r-hh/2))}for(let i=0;i<=n;i++){const a=i*Math.PI/2/n;pts.push(new THREE.Vector2(Math.max(.0001,Math.cos(a)*r),Math.sin(a)*r+hh/2))}return new THREE.LatheGeometry(pts,20)}
// AK (assault rifle), P.S.B (sniper), DD (shotgun), S.P. (SMG)
// ===== 3D GLB मॉडल: सोल्जर कैरेक्टर और असली बंदूकें =====
// पहली बार अपने-आप डाउनलोड होकर लग जाते हैं; न मिलें तो पुराने (classic) मॉडल चलते हैं
const GLB={sol:null,guns:null,busy:false,got:[0,0]},GLBF=[['sol','hero.glb',2718224],['guns','weapons.glb',3445228]];
const useSol=()=>!!GLB.sol&&!S.gch,useGun=()=>!!GLB.guns&&!S.ggn;
function dlShow(){const e=$('dl'),need=GLBF.filter(f=>!GLB[f[0]]);if(!e)return;e.hidden=!need.length||!GLB.busy;e.textContent='⬇ 3D मॉडल डाउनलोड हो रहे हैं '+Math.round((GLB.got[0]+GLB.got[1])*50)+'%'}
const GERR={};
// GLTFLoader index.html में न हो (पुरानी फ़ाइल) तो यहीं से जोड़ लें
function needLoader(){if(needLoader.on)return;needLoader.on=true;const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
 s.onload=()=>{needLoader.on=false;delete GERR.loader;loadGLB()};s.onerror=()=>{needLoader.on=false;s.remove();GERR.loader='GLTFLoader डाउनलोड नहीं हुआ';toast(GERR.loader)};document.head.appendChild(s)}
function loadGLB(){if(GLB.busy||GLBF.every(f=>GLB[f[0]]))return;if(typeof THREE.GLTFLoader!=='function')return needLoader();GLB.busy=true;const L=new THREE.GLTFLoader();let left=0;
 const done=()=>{if(--left)return;GLB.busy=false;dlShow()};
 GLBF.forEach(([k,url,size],i)=>{if(GLB[k])return;left++;delete GERR[k];
  L.load(url,g=>{GLB[k]=g;GLB.got[i]=1;try{refreshModels();toast(k==='sol'?'✔ नया कैरेक्टर लग गया':'✔ नई बंदूकें लग गईं')}catch(e){glbFail(k,e)}done()},e=>{GLB.got[i]=Math.min(.99,e.loaded/size);dlShow()},
   err=>{console.warn(url,err);const st=err&&err.target&&err.target.status||/\b(404|403|500)\b/.exec(err&&err.message||'')?.[1];GERR[k]=url+(st==404?' वेबसाइट पर नहीं मिली (404)':' नहीं खुली: '+String(st||err&&err.message||'नेट').slice(0,60));toast(GERR[k]);done()})});dlShow()}
function glbFail(k,e){console.warn(k,e);GERR[k]=(k==='sol'?'कैरेक्टर':'बंदूक')+' लगाने में एरर: '+String(e&&e.message||e).slice(0,90);GLB[k]=null;toast(GERR[k])}
// शॉप में दिखने वाली हालत, ताकि दिक्कत पता चले
function glbStat(){const one=(k,n)=>n+': '+(GLB[k]?'✔ लोड है':GERR[k]?'✖ '+GERR[k]:GLB.busy?'⬇ डाउनलोड हो रहा है':'✖ लोड नहीं');return one('sol','कैरेक्टर')+(S.gch?' (आपने Classic चुना है)':'')+' · '+one('guns','बंदूकें')+(GERR.loader?' · ✖ '+GERR.loader:'')}
addEventListener('online',loadGLB);
// लॉबी तुरंत बदलती है; चालू मैच में बदलाव अगले मैच से
function refreshModels(){PICS=null;if(!playing){paintPrev()}}

// ---- बंदूकें: GUNS के क्रम में GLB का नाम और आगे-पीछे की जगह ----
const GUNMAP=['AK47','M82B','M1014','G36','M4A1','AWP','DesertEagle','MiniUzi','M1873','M249','M9','Knife_02','Katana_01'],GUNZ=[.06,.06,.06,.04,.06,.06,0,.02,0,.06,0,.05,.05],GUNK=.0105,GMAT=new Map();
function glbGun(i){const key=GUNMAP[i];if(!useGun()||!key)return null;let src;GLB.guns.scene.traverse(o=>{if(!src&&o.isMesh&&o.name.replace('ThirdPerson','').startsWith(key+'_'))src=o});if(!src)return null;
 let mt=src.material;const sk=S.gs||0;if(sk){const k=mt.uuid+sk;if(!GMAT.has(k)){const c=mt.clone();c.color.set(SKINS[sk][2]);GMAT.set(k,c)}mt=GMAT.get(k)} // gun skin का रंग
 const g=new THREE.Group(),m=new THREE.Mesh(src.geometry,mt);m.scale.set(GUNK,GUNK,GUNK);m.rotation.y=Math.PI/2;m.position.z=GUNZ[i];g.add(m);
 if(!src.geometry.boundingBox)src.geometry.computeBoundingBox();const mz=new THREE.Object3D();mz.position.set(0,.02,GUNZ[i]-src.geometry.boundingBox.min.x*GUNK);g.add(mz);g.userData.mz=mz;return g}

// ---- 3D कैरेक्टर: पुराना ढाँचा (hitbox + हरकत) वही, ऊपर से GLB शरीर जो उसकी नक़ल करता है ----
const wpos=o=>o.getWorldPosition(new THREE.Vector3());
function solClone(src){const c=src.clone(true),a=[],b=[];src.traverse(o=>a.push(o));c.traverse(o=>b.push(o));const map=new Map(a.map((o,i)=>[o,b[i]]));
 a.forEach((o,i)=>{if(o.isSkinnedMesh){const m=b[i];m.bind(new THREE.Skeleton(o.skeleton.bones.map(x=>map.get(x)),o.skeleton.boneInverses),new THREE.Matrix4());m.frustumCulled=false}});return c}
function solAttach(g){const model=solClone(GLB.sol.scene),wrap=new THREE.Group(),B={};wrap.add(model);
 model.traverse(o=>{const m=/^mixamorig(HeadTopEnd|Hips|(?:Left|Right)(?:Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase))\d/.exec((o.name||'').replace(/[^A-Za-z0-9]/g,''));if(m&&!B[m[1]])B[m[1]]=o});
 if(['HeadTopEnd','Hips','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'].some(n=>!B[n]))return;
 wrap.updateMatrixWorld(true);const f=wpos(B.LeftToeBase).sub(wpos(B.LeftFoot));wrap.rotation.y=-Math.atan2(f.x,f.z);wrap.updateMatrixWorld(true); // सामने +z
 const toe=()=>Math.min(wpos(B.LeftToeBase).y,wpos(B.RightToeBase).y),k=1.84/(wpos(B.HeadTopEnd).y-toe());wrap.scale.set(k,k,k);wrap.updateMatrixWorld(true);
 const h=wpos(B.Hips);wrap.position.set(-h.x,.02-toe(),-h.z);wrap.updateMatrixWorld(true);
 const plus=wpos(B.LeftArm).x>wpos(B.RightArm).x?'Left':'Right',minus=plus==='Left'?'Right':'Left';
 const limb=(s,u,m,e)=>[B[s+u],B[s+m],B[s+e]];
 const arms=[[g.armR,limb(plus,'Arm','ForeArm','Hand')],[g.armL,limb(minus,'Arm','ForeArm','Hand')]],legs=[[g.legR,limb(plus,'UpLeg','Leg','Foot')],[g.legL,limb(minus,'UpLeg','Leg','Foot')]];
 const rest=[...arms,...legs].flatMap(x=>x[1]).map(o=>[o,o.quaternion.clone()]),ankle=(wpos(B.LeftFoot).y+wpos(B.RightFoot).y)/2;
 // पुराना शरीर छिपाएँ (hitbox फिर भी काम करता है), बंदूक-फूल-छाया रहने दें
 const keep=new Set([g.gun,g.flower,g.xray,g.shadow]),hide=o=>{if(keep.has(o))return;if(o.isMesh)o.visible=false;o.children.forEach(hide)};g.children.forEach(hide);
 g.add(wrap);g.sol={wrap,arms,legs,rest,ankle}}
// हड्डी को घुमाकर उसका अगला जोड़ target की तरफ़
function aimBone(bone,child,to){const a=wpos(bone),cur=wpos(child).sub(a).normalize(),des=to.clone().sub(a).normalize(),q=new THREE.Quaternion().setFromUnitVectors(cur,des),
 wq=bone.getWorldQuaternion(new THREE.Quaternion()),pq=bone.parent.getWorldQuaternion(new THREE.Quaternion());bone.quaternion.copy(pq.invert().multiply(q.multiply(wq)));bone.updateMatrixWorld(true)}
function boneIK([u,f,e],target,pole){const S0=wpos(u),a=wpos(f).distanceTo(S0),b=wpos(e).distanceTo(wpos(f)),T=target.clone().sub(S0),d=Math.max(Math.abs(a-b)+.01,Math.min(a+b-.001,T.length())),n=T.normalize(),
 p=pole.clone().sub(S0),side=p.addScaledVector(n,-p.dot(n)).normalize(),c=(a*a+d*d-b*b)/(2*a*d),s=Math.sqrt(Math.max(0,1-c*c));
 aimBone(u,f,S0.clone().addScaledVector(n,c*a).addScaledVector(side,s*a));aimBone(f,e,S0.clone().addScaledVector(n,d))}
function solPose(g){const s=g&&g.sol;if(!s||!g.visible)return;for(const[o,q]of s.rest)o.quaternion.copy(q);g.updateMatrixWorld(true);
 for(const[arm,bones]of s.arms)boneIK(bones,arm.el.localToWorld(V(0,-.33,.01)),wpos(arm.el));
 const fw=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()));
 for(const[leg,bones]of s.legs){const t=g.worldToLocal(leg.knee.localToWorld(V(0,-.37,0)));t.y+=s.ankle-.06;boneIK(bones,g.localToWorld(t),wpos(leg.knee).addScaledVector(fw,.4))}}
function dropLook(g){if(g&&g.sol)g.sol.wrap.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.dispose)o.skeleton.dispose()})}

function mkGun(i){const gg=glbGun(i);if(gg)return gg;const g=new THREE.Group(),M=(c,m=.55,r=.4)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 const st=M(SKINS[S.gs||0][2]),dk=M(0x1a1b1f,.35,.55),wd=M(0x8a4b22,.05,.6),tn=M(0xa58a5c,.2,.6);
 const B=(w,h,d,m,y,z,rx=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(0,y,z);o.rotation.x=rx;g.add(o);return o};
 const C=(r,l,m,y,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,14),m);o.rotation.x=Math.PI/2;o.position.set(0,y,z);g.add(o);return o};
 let mzz;
 if(i===0){B(.065,.1,.36,st,0,0);B(.055,.035,.3,dk,.065,-.02);C(.016,.34,dk,.02,.5);C(.02,.2,st,.055,.28);B(.075,.08,.2,wd,-.005,.28);B(.055,.09,.26,wd,-.04,-.3,-.16);B(.045,.13,.055,wd,-.11,-.11,.3);
  B(.045,.09,.085,st,-.09,.08,-.15);B(.045,.09,.085,st,-.165,.105,-.4);B(.045,.06,.08,st,-.22,.15,-.65);B(.012,.06,.015,dk,.06,.62);B(.03,.03,.02,dk,.095,.14);mzz=.68}
 else if(i===1){B(.07,.11,.42,tn,0,0);C(.018,.62,dk,.02,.52);C(.03,.09,dk,.02,.86);C(.035,.3,dk,.13,0);C(.05,.08,dk,.13,.18);C(.043,.06,dk,.13,-.17);B(.02,.05,.03,st,.08,.08);B(.02,.05,.03,st,.08,-.08);
  B(.06,.13,.3,tn,-.02,-.34);B(.05,.1,.09,dk,-.1,.06);B(.045,.12,.05,dk,-.11,-.14,.3);[1,-1].forEach(s=>{const o=B(.012,.2,.012,st,-.09,.36);o.position.x=s*.06;o.rotation.z=s*.45});mzz=.92}
 else if(i===2){B(.075,.11,.34,dk,0,0);C(.026,.52,st,.035,.42);C(.022,.4,dk,-.025,.36);C(.044,.16,wd,-.025,.34);B(.06,.1,.3,wd,-.045,-.3,-.18);B(.045,.12,.055,wd,-.11,-.11,.35);B(.012,.02,.012,tn,.07,.66);mzz=.69}
 else if(i===3){B(.07,.11,.3,dk,0,0);B(.04,.025,.26,st,.07,0);C(.018,.1,st,.01,.2);C(.034,.18,dk,.01,.32);B(.045,.22,.06,st,-.15,.07);B(.045,.13,.055,dk,-.11,-.09,.2);B(.012,.012,.2,st,.02,-.24);B(.012,.1,.02,st,-.03,-.34);B(.04,.045,.07,st,.11,-.03);mzz=.42}
 else if(i===4){B(.065,.1,.34,dk,0,0);B(.05,.03,.4,st,.065,.08);C(.015,.34,dk,.015,.52);B(.075,.08,.24,dk,0,.3);B(.05,.1,.22,dk,-.02,-.33);C(.016,.14,st,.01,-.22);B(.045,.2,.08,st,-.14,.07,-.2);B(.045,.12,.05,dk,-.11,-.1,.3);B(.02,.09,.02,dk,.1,.52);B(.035,.04,.07,dk,.105,0);mzz=.7}
 else if(i===5){const gr=M(0x55753c,.2,.6);B(.075,.12,.5,gr,0,-.02);C(.022,.7,dk,.02,.56);C(.036,.12,dk,.02,.95);C(.042,.36,dk,.15,0);C(.06,.08,dk,.15,.21);C(.048,.06,dk,.15,-.2);B(.02,.06,.03,st,.09,.1);B(.02,.06,.03,st,.09,-.1);B(.065,.16,.28,gr,-.04,-.38);B(.05,.08,.09,dk,-.11,.08);B(.045,.11,.05,dk,-.12,-.16,.3);mzz=1.02}
 else if(i===6){const sv=M(0xc9ced6,.6,.3);B(.055,.08,.3,sv,.03,.05);B(.05,.05,.2,st,-.03,0);B(.05,.17,.08,dk,-.12,-.08,.28);C(.012,.04,dk,.04,.21);B(.012,.02,.015,dk,.08,.18);B(.012,.012,.09,st,-.085,.02);mzz=.24}
 else if(i===7){B(.06,.07,.34,dk,0,0);C(.032,.34,st,.03,0);C(.015,.16,dk,.02,.25);B(.038,.28,.05,dk,-.16,.1);B(.045,.12,.05,wd,-.1,-.1,.25);B(.012,.012,.24,st,-.02,-.28);B(.012,.1,.02,st,-.06,-.4);mzz=.34}
 else if(i===8){B(.07,.11,.2,st,0,0);C(.028,.5,dk,.04,.34);C(.022,.44,st,-.015,.31);B(.065,.05,.16,wd,-.025,.2);B(.055,.1,.28,wd,-.06,-.22,-.28);B(.012,.012,.16,st,-.12,-.02);B(.012,.08,.012,st,-.09,.06);B(.012,.08,.012,st,-.09,-.1);mzz=.6}
 else if(i===10){B(.05,.075,.24,dk,.035,.05);B(.052,.02,.22,st,.08,.05);B(.045,.14,.07,dk,-.065,-.04,.25);C(.012,.04,st,.04,.19);mzz=.22}
  else if(i===11){const bl=M(0xd9dee6,.75,.25);B(.03,.045,.13,wd,0,-.02);B(.04,.09,.02,dk,0,.055);B(.012,.06,.24,bl,.008,.19);B(.012,.035,.07,bl,.02,.33,-.35);mzz=.36}
  else if(i===12){const bl=M(0xd9dee6,.8,.2);B(.035,.045,.2,wd,0,-.05);B(.045,.05,.03,tn,0,-.16);B(.05,.18,.028,tn,0,.065);B(.014,.07,.72,bl,0,.45);B(.012,.045,.1,bl,0,.84,-.25);mzz=.9}
  else if(i===FIST){mzz=.05}
 else{B(.09,.13,.44,dk,0,0);C(.022,.5,st,.02,.47);C(.012,.3,dk,.065,.35);B(.13,.14,.14,M(0x66793f,.2,.6),-.14,.06);B(.06,.13,.24,dk,-.01,-.33);B(.045,.12,.05,dk,-.11,-.14,.3);B(.02,.02,.16,st,.12,.02);B(.02,.05,.02,st,.09,-.04);[1,-1].forEach(s=>{const o=B(.012,.2,.012,st,-.09,.45);o.position.x=s*.06;o.rotation.z=s*.45});mzz=.74}
 const mz=new THREE.Object3D();mz.position.set(0,.02,mzz);g.add(mz);g.userData.mz=mz;return g}
// 3D कैरेक्टर के कपड़े: texture में शर्ट, पैंट और बाँह के हिस्से रंगे जाते हैं। L.w: 1=ऊपर, 2=पैंट, 4=Style
const DRESS=new Map();
function dressTex(mesh,tex,L){const w=L.w||0,o=L.o||0,pn=L.pn||0,cl=L.cl||0,key=[w&1?o:'-',w&2?pn:'-',w&4?cl:'-'].join();if(DRESS.has(key))return DRESS.get(key);
 const img=tex.image,N=img.width,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.drawImage(img,0,0);const D=x.getImageData(0,0,N,N),p=D.data;
 const geo=mesh.geometry,P=geo.attributes.position,U=geo.attributes.uv,I=geo.index,n=(I?I.count:P.count)/3,s=Math.floor(N/Math.ceil(Math.sqrt(Math.ceil(n/2))));
 const rgb=h=>[h>>16&255,h>>8&255,h&255],[mc,ac]=OUT[o]||OUT[0],top=w&1?rgb(mc):[38,56,68],acc=rgb(ac),low=rgb(PANT[pn]||PANT[0]),vest=[58,61,68],dark=[22,23,27],st=w&4?cl:1;
 for(let t=0;t<n;t++){const Q=[],W=[];for(let k=0;k<3;k++){const a=I?I.getX(t*3+k):t*3+k;Q.push([P.getX(a),P.getY(a),P.getZ(a)]);W.push([U.getX(a)*N,U.getY(a)*N])}
  const u=(W[0][0]+W[1][0]+W[2][0])/3,v=(W[0][1]+W[1][1]+W[2][1])/3,ci=(Math.floor(v)*N+Math.floor(u))*4,skin=p[ci]-p[ci+2]>20,mx=(Q[0][0]+Q[1][0]+Q[2][0])/3,my=(Q[0][1]+Q[1][1]+Q[2][1])/3;
  const fore=Math.abs(mx)>.19&&my>.05&&my<.215; // कोहनी से नीचे की बाँह
  if(my>.34||my<-.455)continue;
  // इस triangle का atlas वाला आधा खाना; हर pixel की 3D जगह से डिज़ाइन के किनारे साफ़ रहते हैं
  const ax0=W[1][0]-W[0][0],ay0=W[1][1]-W[0][1],bx=W[2][0]-W[0][0],by=W[2][1]-W[0][1],det=ax0*by-bx*ay0||1,ox=Math.floor(u/s)*s,oy=Math.floor(v/s)*s,h=(u-ox)+(v-oy)>s;
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){if((i+j+1>s)!==h)continue;const dx=ox+i+.5-W[0][0],dy=oy+j+.5-W[0][1];
   let b=Math.max(0,(dx*by-bx*dy)/det),c2=Math.max(0,(ax0*dy-dx*ay0)/det);const sum=b+c2;if(sum>1){b/=sum;c2/=sum}
   const at=k=>Q[0][k]+b*(Q[1][k]-Q[0][k])+c2*(Q[2][k]-Q[0][k]),px=at(0),py=at(1),pz=at(2),ax=Math.abs(px);let col=null,ref=52;
   if(fore||skin){if((st===2||st===3)&&ax>.12&&py>.05&&py<.3&&(ax-.358)*.97-(py-.148)*.243<-.008){col=top;ref=skin?150:52}}
   else if(py>-.038){if(w&1)col=top;
    if(w&4){const torso=ax<.11&&py<.3;
     if(st===0&&torso&&py>.02&&py<.27){col=vest;if(py>.235)col=acc;else if(pz>0&&py>.055&&py<.115&&ax>.018&&ax<.08)col=dark}
     else if(st===2&&pz>0&&ax<.009&&py<.31)col=acc;
     else if(st===3&&pz>0&&ax<.07&&py>.01&&py<.07)col=acc}}
   else if(w&2){col=low;ref=29}
   if(!col)continue;const q=((oy+j)*N+ox+i)*4,r=fore?(p[q]-p[q+2]>20?150:100):ref,f=Math.max(.55,Math.min(1.5,(p[q]*.3+p[q+1]*.59+p[q+2]*.11)/r)); // रोशनी-छाया पुरानी रहती है
   p[q]=col[0]*f;p[q+1]=col[1]*f;p[q+2]=col[2]*f}}
 x.putImageData(D,0,0);const small=document.createElement('canvas');small.width=small.height=1024;small.getContext('2d').drawImage(c,0,0,1024,1024);
 const T=new THREE.CanvasTexture(small);T.flipY=false;T.encoding=tex.encoding;T.anisotropy=tex.anisotropy;
 if(DRESS.size>=8){const k=DRESS.keys().next().value;DRESS.get(k).dispose();DRESS.delete(k)}DRESS.set(key,T);return T}
function dressSol(g,L){if(!L.w)return;g.sol.wrap.traverse(o=>{if(!o.isSkinnedMesh||!o.material||!o.material.map||o.material.name==='face')return;const m=o.material.clone();m.map=dressTex(o,o.material.map,L);m.needsUpdate=true;o.material=m})}
function mkChar(L){const g=new THREE.Group(),hit=[],[mc,ac]=OUT[L.o]||OUT[0],M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:.05});
 const bk=M(0x1b1c20),main=M(mc),acc=M(ac),sk=M(0xe0b090),hair=M(HCOL[L.hc]||0x1a1a1a),gray=M(0x3a3d44),pants=M(PANT[L.pn||0]),SP=r=>new THREE.SphereGeometry(r,20,16),CY=(a,b,hh,s=20)=>new THREE.CylinderGeometry(a,b,hh,s);
 const A=(geo,m,x,y,z,p,nm,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);(p||g).add(o);if(nm){o.name=nm;hit.push(o)}return o};
 g.torso=A(CY(.24,.2,.64),main,0,1.2,0,g,'body',1,1,.62);
 const cl=L.cl||0;A(CY(.205,.205,.06),bk,0,.92,0,g,0,1,1,.65);
 if(cl===0){A(CY(.265,.23,.44),gray,0,1.25,0,g,0,1,1,.72);A(new THREE.BoxGeometry(.46,.04,.02),acc,0,1.4,.19);A(new THREE.BoxGeometry(.1,.12,.05),bk,.1,1.14,.2);A(new THREE.BoxGeometry(.1,.12,.05),bk,-.1,1.14,.2)}
 else if(cl===1)A(new THREE.BoxGeometry(.2,.12,.02),acc,0,1.3,.155);
 else if(cl===2){A(CY(.255,.235,.68),main,0,1.17,0,g,0,1,1,.68);A(new THREE.BoxGeometry(.035,.6,.02),acc,0,1.18,.175);A(CY(.1,.13,.09),acc,0,1.52,0)}
 else{A(CY(.255,.23,.66),main,0,1.18,0,g,0,1,1,.68);A(SP(.17),main,0,1.56,-.13,g,0,1,.9,.8);A(new THREE.BoxGeometry(.28,.14,.03),acc,0,1.02,.165)}
 A(CY(.065,.075,.12,10),sk,0,1.58,0);const tm=A(new THREE.TorusGeometry(.1,.035,8,14),bk,0,1.56,0);tm.rotation.x=Math.PI/2; // गले का scarf
 A(SP(.15),sk,0,1.71,0,g,'head',1,1.12,1.05);A(SP(.1),sk,0,1.64,.045,g,0,1.05,.8,.95);A(new THREE.BoxGeometry(.05,.012,.012),bk,.055,1.765,.14);A(new THREE.BoxGeometry(.05,.012,.012),bk,-.055,1.765,.14);A(new THREE.BoxGeometry(.05,.01,.01),M(0x8a4545),0,1.645,.15);A(SP(.018),bk,.055,1.73,.14);A(SP(.018),bk,-.055,1.73,.14);A(SP(.024),sk,0,1.69,.16);A(SP(.035),sk,.15,1.7,0);A(SP(.035),sk,-.15,1.7,0);
 const hs=L.hs||0,cap=new THREE.SphereGeometry(.158,14,8,0,Math.PI*2,0,Math.PI*.52);
 if(hs===0)A(cap,hair,0,1.71,-.005,g,0,1,1.05,1.08);
 else if(hs===1){A(cap,hair,0,1.71,-.005,g,0,1,1,1.08);for(let i=0;i<7;i++){const a=i/7*Math.PI*2,c=A(new THREE.ConeGeometry(.035,.13,6),hair,Math.sin(a)*.07,1.87,Math.cos(a)*.07);c.rotation.set(Math.cos(a)*.5,0,-Math.sin(a)*.5)}A(new THREE.ConeGeometry(.04,.15,6),hair,0,1.9,0)}
 else if(hs===2){A(cap,hair,0,1.71,-.01,g,0,1,1.05,1.12);A(CY(.14,.1,.34,10),hair,0,1.58,-.1,g,0,1,1,.6);A(CY(.03,.03,.2,6),hair,.14,1.66,-.02);A(CY(.03,.03,.2,6),hair,-.14,1.66,-.02)}
 else{A(cap,acc,0,1.72,-.005,g,0,1.02,1,1.08);const br=A(CY(.12,.12,.02,12),bk,0,1.74,.16,g,0,1,1,.9);br.rotation.x=.12}
 [1,-1].forEach(s=>{A(SP(.1),main,s*.29,1.46,0,g,'body');if(!L.cl)A(SP(.11),gray,s*.31,1.5,0,g,0,1,.6,1.2)});
 const arm=s=>{const p=new THREE.Group();p.position.set(s*.3,1.46,0);p.rotation.z=-s*.25;g.add(p);A(capGeo(.055,.2),main,0,-.16,0,p,'body');const el=new THREE.Group();el.position.y=-.31;el.rotation.x=-.3;p.add(el);p.el=el;A(capGeo(.05,.2),L.cl>=2?main:sk,0,-.15,0,el,'body');A(CY(.056,.056,.07,10),bk,0,-.27,0,el);A(SP(.065),bk,0,-.33,.01,el,'body');A(SP(.03),bk,.045,-.31,.04,el);return p};
 g.armR=arm(1);g.armL=arm(-1);
 const leg=s=>{const p=new THREE.Group();p.position.set(s*.12,.9,0);g.add(p);A(capGeo(.085,.3),pants,0,-.24,0,p,'body');const kn=new THREE.Group();kn.position.y=-.47;p.add(kn);A(capGeo(.07,.26),pants,0,-.2,0,kn,'body');A(SP(.075),bk,0,0,.04,kn,0,1,.8,.9);A(SP(.07),bk,0,-.37,.045,kn,'body',1.1,.75,1.8);p.knee=kn;return p};
 g.legR=leg(1);g.legL=leg(-1);
 const gun=new THREE.Group();gun.position.set(0,1.36,.45);g.add(gun);g.gun=gun;g.models=GUNS.map((_,i)=>{const m=mkGun(i);m.visible=i===0;gun.add(m);return m});g.muzzle=g.models[0].userData.mz;
 const fl=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshBasicMaterial({color:0xffcc33}));fl.position.set(0,.02,.73);fl.visible=false;gun.add(fl);g.flash=fl;
 const fw=new THREE.Group();A(CY(.012,.012,.3,6),M(0x2f8f3a),0,0,0,fw);A(SP(.09),M(0xff6ab0),0,.18,0,fw);fw.position.set(0,-.62,.05);fw.visible=false;g.armR.add(fw);g.flower=fw;
 const hh=A(new THREE.BoxGeometry(.38,.38,.38),new THREE.MeshBasicMaterial(),0,1.7,0,g,'head');hh.material.visible=false;const hb=A(new THREE.BoxGeometry(.62,1.15,.42),new THREE.MeshBasicMaterial(),0,.95,0,g,'body');hb.material.visible=false; // बड़े अदृश्य hitbox
 const xr=new THREE.Mesh(new THREE.BoxGeometry(.7,1.9,.5),new THREE.MeshBasicMaterial({color:0xff2222,transparent:true,opacity:.4,depthTest:false}));xr.position.y=1;xr.renderOrder=999;xr.visible=false;g.add(xr);g.xray=xr;
 const sh=new THREE.Mesh(new THREE.CircleGeometry(.5,18),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);g.shadow=sh;
 g.hit=hit;if(useSol()&&!L.classic){try{solAttach(g);if(!g.sol)throw Error('हड्डियाँ नहीं मिलीं')}catch(e){glbFail('sol',e)}if(g.sol)try{dressSol(g,L)}catch(e){console.warn('dress',e);toast('3D कपड़े नहीं लग पाए')}}return g}
function mkPlayer(){return{g:null,pos:V(0,0,0),y:0,vy:0,gr:true,yaw:0,hp:200,dead:false,gun:0,guns:[0,1],ammo:GUNS.map(x=>x.m),med:2,smed:1,glc:3,heal:0,reload:0,last:0,t:0,sp:0,hitT:0,crouch:false,run:false,emote:0,et:0,fall:0}}
function setLook(p,L){if(p.g){dropLook(p.g);(p.g.parent||sc).remove(p.g)}p.g=mkChar(L);sc.add(p.g)}

// ---------- Warehouse map (आपकी map image के अनुसार) ----------
const MK=1.5,MS=1.25,CH=3.5,WH=11,BXM=20.4*MK,BZ0=-12*MK,BZ1=13*MK,GLC=[0x4fb8ee,0xff6a1a,0x2ecc71,0xe74c3c,0xb86bff,0xffd23f,0xffffff,0x222222];
function mkTex(draw,rp){const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;if(rp){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rp[0],rp[1])}return t}
function box(x,z,w,d,r,h,col,rib,b=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h-b,d),new THREE.MeshStandardMaterial({color:col,map:rib===2?BT:rib===3?RT:rib?CT:null,roughness:rib===1?.65:.9,metalness:rib===1?.35:0,side:THREE.DoubleSide}));m.position.set(x,(h+b)/2,z);m.rotation.y=r;sc.add(m);obs.push({x,z,w,d,r,h,b,m});wallM.push(m)}
function ramp(x,z,w,d,r,h,base=0){const a=Math.atan2(h,d),m=new THREE.Mesh(new THREE.BoxGeometry(w,.15,Math.hypot(h,d)),new THREE.MeshStandardMaterial({color:0x6d7075,roughness:.5,metalness:.6}));m.position.set(x,base+h/2,z);m.rotation.order='YXZ';m.rotation.set(-a,r,0);sc.add(m);wallM.push(m);obs.push({x,z,w,d,r,h,ramp:1,base,m})}
function room(x,y,z,w,hh,d,col){const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),new THREE.MeshStandardMaterial({color:col,map:CT,roughness:.8,metalness:.3,side:THREE.DoubleSide}));m.position.set(x,y,z);sc.add(m);wallM.push(m)}
// खोखला container: दो दीवारें + पिछली दीवार + छत, एक सिरा खुला (op = खुले सिरे की दिशा)
function hollow(x,z,w,d,r,h,col,base){const t=.16,c=Math.cos(r),s=Math.sin(r),P=(lx,lz,pw,pd,hh,b)=>box(x+lx*c+lz*s,z-lx*s+lz*c,pw,pd,r,hh,col,1,b);
 if(d>=w){P(-(w/2-t/2),0,t,d,h-.2,base);P(w/2-t/2,0,t,d,h-.2,base)}else{P(0,-(d/2-t/2),w,t,h-.2,base);P(0,d/2-t/2,w,t,h-.2,base)}
 P(0,0,w,d,h,h-.2)}
function buildMap(){
 BT=mkTex(x=>{x.fillStyle='#b9b2a8';x.fillRect(0,0,128,128);for(let y=0,k=0;y<128;y+=16,k++)for(let i=-16;i<128;i+=32){const v=205+rnd()*50|0;x.fillStyle='rgb('+v+','+(v-8)+','+(v-16)+')';x.fillRect(i+(k%2)*16+1,y+1,30,14)}},[2,2]);
 RT=mkTex(x=>{x.fillStyle='#ddd';x.fillRect(0,0,128,128);for(let y=0;y<128;y+=16){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,y,128,3);for(let i=0;i<128;i+=16){x.fillStyle='rgba(0,0,0,.18)';x.fillRect(i+(y/16%2)*8,y,2,16)}}},[3,3]);
 GT=mkTex(x=>{x.fillStyle='#668f47';x.fillRect(0,0,128,128);for(let i=0;i<2200;i++){x.fillStyle=['#4f7a35','#7fa85a','#8a8a4a','#5b853f'][rnd()*4|0];x.fillRect(rnd()*128,rnd()*128,1,2+rnd()*3)}},[50,50]);
 CT=mkTex(x=>{x.fillStyle='#e8e8e8';x.fillRect(0,0,128,128);for(let i=0;i<128;i+=8){x.fillStyle='rgba(0,0,0,.30)';x.fillRect(i,0,3,128);x.fillStyle='rgba(255,255,255,.14)';x.fillRect(i+3,0,2,128)}for(let i=0;i<260;i++){x.fillStyle='rgba('+(70+rnd()*60|0)+',30,10,'+(.05+rnd()*.12)+')';x.fillRect(rnd()*128,rnd()*128,1+rnd()*5,1+rnd()*9)}x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,0,128,3);x.fillRect(0,125,128,3)});
 const FT=mkTex(x=>{x.fillStyle='#8a8d8f';x.fillRect(0,0,128,128);for(let i=0;i<900;i++){x.fillStyle=rnd()<.5?'rgba(0,0,0,.09)':'rgba(255,255,255,.06)';x.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*2)}x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=2;x.strokeRect(0,0,128,128)},[15,9]);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(42*MK,26*MK),new THREE.MeshStandardMaterial({map:FT,roughness:.95}));fl.rotation.x=-Math.PI/2;fl.position.set(0,0,.5*MK);sc.add(fl);
 room(0,WH/2,-12.6*MK,42.6*MK,WH,.4,0x3a4048);room(0,WH/2,13.6*MK,42.6*MK,WH,.4,0x3a4048);room(-21.2*MK,WH/2,.5*MK,.4,WH,26.6*MK,0x3a4048);room(21.2*MK,WH/2,.5*MK,.4,WH,26.6*MK,0x3a4048);room(0,WH,.5*MK,43*MK,.4,27*MK,0x2a2e34); // चारों तरफ़ दीवार + छत
 for(let i=-4;i<=4;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(.35,.35,26*MK),new THREE.MeshStandardMaterial({color:0x15171b,roughness:.6,metalness:.7}));t.position.set(i*5*MK,WH-.4,.5*MK);sc.add(t)}
 [[-14,-8],[14,-8],[-14,9],[14,9],[0,0]].forEach(p=>{const l=new THREE.PointLight(0xfff0d0,.75,48);l.position.set(p[0]*MK,WH-1.6,p[1]*MK);if(!matchMedia('(pointer:coarse)').matches)sc.add(l);const g=new THREE.Mesh(new THREE.BoxGeometry(2.4,.12,.6),new THREE.MeshBasicMaterial({color:0xfff6d8}));g.position.set(p[0]*MK,WH-.6,p[1]*MK);sc.add(g)});
 // ① खोखले (ज़मीन पर) | ② खोखले के ऊपर दूसरा container | ③ ठोस
 [[.6,-.5,3,7.3,.1,0xa5472f,1,'h'],[-13.2,6.9,8.2,2.7,0,0xb06a2c,-1,'h'],[15.6,3.1,3.4,7.3,-.14,0x3f6b8c,-1,'h'],[-15.8,-.6,4.8,6.9,0,0x8c3b2a,1,'h2'],[-8.1,-.2,2.7,6.5,.7,0x9a7a2e,1,'h2'],
  [8,-2.3,8.5,3.1,.61,0x4a6b4a,0,'s'],[12.8,-6.9,7.5,3,.61,0x7a2f2f,0,'s'],[0,-10.9,7.4,3,0,0x5d6f84,0,'s']].forEach(a=>{const[x,z,w,d,r,col,op,tp]=a,X=x*MK,Z=z*MK,W=w*MS,D=d*MS;
   if(tp==='s')box(X,Z,W,D,r,CH,col,1);else{hollow(X,Z,W,D,r,CH,col,0);if(tp==='h2')hollow(X,Z,W,D,r,2*CH,col,CH)}});
 [[-14.8,-7.8,3.6,1.9,.5],[-10.1,-6.5,3.8,2.2,.15],[-4.9,3.4,2.8,2.8,.3],[7.4,3.7,4.6,2.2,.2]].forEach(a=>box(a[0]*MK,a[1]*MK,a[2]*MS,a[3]*MS,a[4],1.8,0x9a9a96,0)); // ⑥ ठोस
 [[-13.2,-4.8,3,.8,.3],[10.9,8.7,3.2,.9,.5]].forEach(a=>box(a[0]*MK,a[1]*MK,a[2]*MS,a[3]*MS,a[4],1.1,0x777a7d,0));
 [[-19,-9,1.3],[-18,-8,1],[19,-9.5,1.4],[19.2,12,1.3],[-19.5,12.5,1.4],[10,12.5,1.1],[-10,-12.5,1.2],[17,-12,1.2]].forEach((c,i)=>box(c[0]*MK,c[1]*MK,c[2],c[2],i*.4,c[2],0x6b5a3a,0)); // crates
 [[-5,-12.5],[-4.2,-12.8],[5,12.5],[6,12.2]].forEach(p=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,1.1,16),new THREE.MeshStandardMaterial({color:0x2f5d8a,roughness:.5,metalness:.5}));m.position.set(p[0]*MK,.55,p[1]*MK);sc.add(m);wallM.push(m);obs.push({x:p[0]*MK,z:p[1]*MK,w:.8,d:.8,r:0,h:1.1,m})}); // barrels
 // लोहे के ramp: container की छत पर चढ़ने के लिए
 {const r=-.14,c=Math.cos(r),s=Math.sin(r),k=3.4*MS/2+5*MS/2;ramp(15.6*MK-c*k,3.1*MK+s*k,2.4*MS,5*MS,Math.atan2(c,-s),CH)}
 ramp(-13.2*MK,6.9*MK+2.7*MS/2+5*MS/2,2.4*MS,5*MS,Math.PI,CH);
 [[0,10*MK],[0,-7.9*MK]].forEach(p=>{const r=new THREE.Mesh(new THREE.RingGeometry(.8,1.1,28),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.set(p[0],.03,p[1]);sc.add(r)})}
// ऊँचाई/टक्कर: container OBB, ramp पर चढ़ाई
function loc(o,px,pz){const dx=px-o.x,dz=pz-o.z,c=Math.cos(o.r),s=Math.sin(o.r);return[dx*c-dz*s,dx*s+dz*c]}
function topAt(o,px,pz){if(o.cone){const q=Math.hypot(px-o.x,pz-o.z);return q<o.R?o.h*Math.min(1,(o.R-q)/(o.R-o.rt)):-1}const[l,m]=loc(o,px,pz);if(Math.abs(l)>o.w/2||Math.abs(m)>o.d/2)return -1;return o.ramp?(o.base||0)+o.h*(m+o.d/2)/o.d:o.h}
function ground(p){let g=0;for(const o of obs){if(!nearO(o,p.pos.x,p.pos.z))continue;const t=topAt(o,p.pos.x,p.pos.z);if(t>g&&p.y>=t-.5)g=t}return g}
const nearO=(o,x,z)=>{const r=(o.cone?o.R:(o.w+o.d)/2)+1,dx=x-o.x,dz=z-o.z;return dx<r&&dx>-r&&dz<r&&dz>-r};
// gloo दीवार में घुसने की गहराई और बाहर धकेलने की दिशा (arc + दोनों गोल सिरे)
const GLR=3,GLA=.83,GLT=.92;
function glooPush(o,x,z){const cx=o.x-GLR*Math.sin(o.r),cz=o.z-GLR*Math.cos(o.r),[lx,lz]=loc({x:cx,z:cz,r:o.r},x,z),a=Math.atan2(lx,lz),b=Math.max(-(o.ga||GLA),Math.min(o.ga||GLA,a)),nx=lx-GLR*Math.sin(b),nz=lz-GLR*Math.cos(b),q=Math.hypot(nx,nz);if(q>=GLT)return null;
 const ux=q>1e-4?nx/q:Math.sin(b),uz=q>1e-4?nz/q:Math.cos(b),c=Math.cos(o.r),s=Math.sin(o.r);return{d:GLT-q,x:ux*c+uz*s,z:-ux*s+uz*c}}
function depth(p,x,z){let best=0,hit=null;for(const o of obs){if(o.cone||o.gl||!nearO(o,x,z))continue;const[l,m]=loc(o,x,z),t=o.ramp?(o.base||0)+o.h*Math.max(0,Math.min(1,(m+o.d/2)/o.d)):o.h;if(p.y>=t-.5||p.y+1.7<=(o.b||0))continue;
 let mc=m,hd=o.d/2;if(o.ramp){const hi=Math.min(o.d/2,(p.y+1.9-(o.base||0))*o.d/o.h-o.d/2);if(hi<=-o.d/2)continue;mc=m-(hi-o.d/2)/2;hd=(hi+o.d/2)/2} // ऊँचे हिस्से के नीचे रास्ता खुला
 const px=o.w/2+.3-Math.abs(l),pz=hd+.3-Math.abs(mc);if(px>0&&pz>0&&Math.min(px,pz)>best){best=Math.min(px,pz);hit={o,l,m:mc,px,pz}}}return[best,hit]}
function step(p,dx,dz){const nw=performance.now(),mv=(p.slowT>nw?p.slowK:1)*(p.boostT>nw?1.4:1);dx*=mv;dz*=mv;p.pos.x+=dx;p.pos.z+=dz;for(const o of obs){if(!o.gl||p.y>=o.h-.5)continue;const g=glooPush(o,p.pos.x,p.pos.z);if(g){const a=Math.min(g.d,.14);p.pos.x+=g.x*a;p.pos.z+=g.z*a}}for(let k=0;k<3;k++){const[d,q]=depth(p,p.pos.x,p.pos.z);if(!q)break;const{o,l,m,px,pz}=q,c=Math.cos(o.r),s=Math.sin(o.r),a=Math.min(d,.12);if(px<pz){const u=l<0?-a:a;p.pos.x+=u*c;p.pos.z-=u*s}else{const u=m<0?-a:a;p.pos.x+=u*s;p.pos.z+=u*c}}}
function move(p,dx,dz){const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));for(let i=0;i<n;i++)step(p,dx/n,dz/n);const B=BND||[-BXM,BXM,BZ0,BZ1];if(BND){const q=Math.hypot(p.pos.x,p.pos.z);const Q=BND[4]||78;if(q>Q){p.pos.x*=Q/q;p.pos.z*=Q/q}}p.pos.x=Math.max(B[0],Math.min(B[1],p.pos.x));p.pos.z=Math.max(B[2],Math.min(B[3],p.pos.z))}
function ceil(p){let c=99;for(const o of obs){if(!nearO(o,p.pos.x,p.pos.z))continue;if(!o.ramp&&(!o.b||p.y>=o.b-1.5))continue;const[l,m]=loc(o,p.pos.x,p.pos.z);if(Math.abs(l)<o.w/2+.35&&Math.abs(m)<o.d/2+.35){let b=o.b;if(o.ramp){b=(o.base||0)+o.h*Math.max(0,Math.min(1,(m+o.d/2)/o.d))-.2;if(b<p.y+1.6)continue}c=Math.min(c,b)}}return c}
function phys(p,dt){const top=ceil(p)-1.7,g=ground(p);if(p.vy<=0&&p.y-g<.3){p.y=g;p.vy=0}else{p.vy-=24*dt;p.y+=p.vy*dt;if(p.y>top){p.y=Math.max(g,top);p.vy=Math.min(0,p.vy)}if(p.y<=g){p.y=g;p.vy=0}}p.gr=p.y<=g+.02}
function initGL(){if(R)return;R=new THREE.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches});R.setPixelRatio(matchMedia('(pointer:coarse)').matches?1:Math.min(devicePixelRatio,1.5));R.setSize(innerWidth,innerHeight);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;document.body.appendChild(R.domElement);R.domElement.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:0';
 sc=new THREE.Scene();sc.background=new THREE.Color(0x0b0d12);cam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,100);cam.rotation.order='YXZ';
 sc.fog=new THREE.Fog(0x0b0d12,45,110);sc.add(new THREE.HemisphereLight(0xdfe6ff,0x555555,matchMedia('(pointer:coarse)').matches?1.15:.75));const sun=new THREE.DirectionalLight(0xffffff,.45);sun.position.set(6,20,4);sc.add(sun);
 buildMap();me=mkPlayer();opp=mkPlayer();mate=mkPlayer();setLook(me,LK());setLook(opp,{o:1,hs:0,hc:0});bindInput();
 addEventListener('resize',fit);document.addEventListener('fullscreenchange',fit)}
function fit(){if(!R)return;const c=R.domElement,w=$('hud').clientWidth||innerWidth,hh=$('hud').clientHeight||innerHeight;R.setSize(w,hh,false);c.style.width=w+'px';c.style.height=hh+'px';cam.aspect=w/hh;cam.updateProjectionMatrix()}

// ---------- Match flow ----------
// हर मैच से पहले BR जैसा उल्टी गिनती वाला टाइमर
let cntId=null,cntCan=false,brCancel=false;const PRE=10;
function preTimer(run,can){if(cntId||playing)return;cntCan=!!can;mmStop&&mmStop();closeShop();let left=PRE;const show=()=>$('wt').textContent='00:'+String(left).padStart(2,'0');$('wait').hidden=false;show();toast('मैच शुरू होने वाला है...');
 cntId=setInterval(()=>{if(--left>0)return show();clearInterval(cntId);cntId=null;$('wait').hidden=true;if(!banned)run()},1000)}
function begin(...a){if(playing||banned||cntId)return;preTimer(()=>beginNow(...a),a[0]==='bot')}
function beginNow(kind,oid,m,pm,host){if(playing||banned)return;mmStop&&mmStop();gen++;STAT={a:{d:0,n:0,h:0},b:{d:0,n:0,h:0}};initGL();R.domElement.style.display='block';closeShop();adOff();$('lobby').hidden=true;$('hud').hidden=false;playing=true;score=[0,0];$('sc').textContent='0 : 0';oppId=oid;mid=m;tgt=null;S.coins+=1000;save(); // हर मैच के शुरू में +1000 coins
 me.online=kind==='online'&&!!db;team=me.online&&pm==='team';isHost=!!host;botT=null;setLook(me,LK());const pl=me.online?(online[oid]||{o:1,hs:0,hc:3}):null,rl={o:1+Math.floor(rnd()*(OUT.length-1)),hs:Math.floor(rnd()*4),hc:Math.floor(rnd()*8),pn:Math.floor(rnd()*PANT.length),cl:Math.floor(rnd()*4),w:7},ol=(me.online&&!team)?pl:rl;setLook(opp,{o:ol.o||0,hs:ol.hs||0,hc:ol.hc||0,pn:ol.pn||0,cl:ol.cl||0,w:ol.w||0});setLook(mate,team?{o:pl.o||0,hs:pl.hs||0,hc:pl.hc||0,pn:pl.pn||0,cl:pl.cl||0,w:pl.w||0}:{o:0,hs:0,hc:0});mate.g.visible=team;
 if(db)db.ref('online/'+uid).update({st:'playing'});
 if(me.online){db.ref(`matches/${mid}/${oppId}`).on('value',s=>{tgt=s.val()});db.ref(`matches/${mid}/gloo`).on('child_added',s=>{const v=s.val();if(v.u!==uid)mkGloo(v.x,v.z,v.r,v.y,v.c)});
  db.ref(`matches/${mid}/hits/${uid}`).on('child_added',s=>{if(!me.dead&&!roundOver&&phase===2){me.hp-=s.val().d;me.hitT=.3;STAT.b.d+=s.val().d;STAT.b.n++;if(s.val().h)STAT.b.h++}s.ref.remove()});if(team){if(isHost)db.ref(`matches/${mid}/bhits`).on('child_added',s=>{if(!opp.dead&&phase===2){opp.hp-=s.val().d;opp.hitT=.3}s.ref.remove()});else db.ref(`matches/${mid}/bot`).on('value',s=>{botT=s.val()})}}
 applyLayout();fit();newRound();last=performance.now();requestAnimationFrame(loop)}
function mkPod(x,z){const m=new THREE.Mesh(new THREE.BoxGeometry(1.7,2.4,1.7),new THREE.MeshLambertMaterial({color:0x66d9ff,transparent:true,opacity:.28}));m.position.set(x,1.2,z);m.userData.dyn=1;sc.add(m);return m}
function newRound(){[me,opp,mate].forEach(p=>{p.hp=200;p.dead=false;p.heal=0;p.reload=0;p.emote=0;p.crouch=false;p.run=false;p.vy=0;p.y=0;p.ammo=GUNS.map(x=>x.m);p.fall=0;p.sp=0});xrayT=0;jumpHold=false;
 autoRun=false;$('run').classList.remove('on');$('crouch').classList.remove('on');const inf=!me.online&&S.unl;me.med=inf?999:2;me.smed=inf?999:1;me.glc=inf?999:3;opp.med=2; // हर राउंड में medkit/gloo दोबारा मिलते हैं
 const side=(team||!me.online||uid<oppId)?1:-1,zA=side>0?10*MK:-7.9*MK,zB=side>0?-7.9*MK:10*MK;me.pos.set(team?(isHost?-1.5:1.5):0,0,zA);opp.pos.set(0,0,zB);if(team)mate.pos.set(isHost?1.5:-1.5,0,zA);yaw=side>0?0:Math.PI;pitch=0;me.yaw=yaw;opp.yaw=side>0?Math.PI:0;
 clearGloo();flags.forEach(f=>sc.remove(f));flags=[];pods.forEach(p=>sc.remove(p));pods=[mkPod(me.pos.x,zA),mkPod(0,zB)];if(team)pods.push(mkPod(mate.pos.x,zA)); // दोनों अलग-अलग डिब्बे (pod) में
 camP=null;roundOver=false;scoped=false;$('sco').hidden=true;zT=0;phase=0;selT=15;openSel();updHud()}
// हर बंदूक के 3D model से उसकी तस्वीर एक बार बनाओ
let PICS;function gunPics(){if(PICS)return PICS;const r=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(220,100,false);r.outputEncoding=THREE.sRGBEncoding;
 const s=new THREE.Scene(),c=new THREE.OrthographicCamera(-.78,.78,.355,-.355,.1,10);c.position.set(-3,-.02,.2);c.lookAt(0,-.02,.2);s.add(new THREE.HemisphereLight(0xffffff,0x777777,1.5));const d=new THREE.DirectionalLight(0xffffff,.8);d.position.set(-2,2,1);s.add(d);
 PICS=GUNS.map((_,i)=>{const g=mkGun(i);s.add(g);r.render(s,c);const u=r.domElement.toDataURL();s.remove(g);return u});r.dispose();r.forceContextLoss?.();return PICS}
function openSel(){pick=[];const w=$('gs');w.innerHTML='';sideUI($('gsd'));GUNS.slice(0,NG).forEach((g,i)=>{const b=document.createElement('button');b.innerHTML='<img src="'+gunPics()[i]+'" alt=""><b>'+g.n+'</b><small>HS '+rng(g.h,g.hm)+' · Body '+rng(g.b,g.bm)+'</small>';b.onclick=()=>{const k=pick.indexOf(i);if(k>=0)pick.splice(k,1);else if(pick.length<2)pick.push(i);[...w.children].forEach((c,j)=>c.classList.toggle('on',pick.includes(j)))};w.appendChild(b)});$('gsel').hidden=false}
function confirmGuns(){if(br&&br.cs)return csReady();const left=GUNS.slice(0,NG).map((_,i)=>i).filter(i=>!pick.includes(i));while(pick.length<2)pick.push(left.splice(Math.floor(rnd()*left.length),1)[0]); // न चुनें तो अपने-आप
 me.gun=pick[0];$('gsel').hidden=true;setGuns([pick[0],pick[1],sideGun(),FIST]);
 const oq=GUNS.slice(0,NG).map((_,i)=>i).sort(()=>rnd()-.5);opp.guns=oq.slice(0,2);opp.gun=opp.guns[0];phase=1;cdT=2;updHud()}
function sw(i){if(!EDIT&&phase===2&&me.guns.includes(i)){me.gun=i;me.reload=0;updHud()}}
function endRound(win){const gn=gen;roundOver=true;score[win?0:1]++;$('sc').textContent=score.join(' : ');$('banner').textContent=win?'Round जीता!':'Round हारा';
 setTimeout(()=>{if(gn!==gen)return;if(score[0]>=5||score[1]>=5){$('banner').textContent=score[0]>=5?'🏆 VICTORY':'DEFEAT';S.coins+=200;save();
   const won=score[0]>=5,rs=score.slice(),end=()=>{toLobby();showReport(won,rs)};if(won)boo(end);else setTimeout(()=>{if(gn===gen)end()},3000)}
  else newRound()},2000)}
function leaveMatch(){if(db&&me.online)db.ref('left/'+oppId).set(mid).catch(dbe);toLobby()}
function toLobby(){if(!playing)return;$('set').hidden=true;$('cstore').hidden=$('rnd').hidden=$('team').hidden=true;topAdOff();boo.stop=true;clearInterval(boo.id);$('boo').hidden=true;$('emp').hidden=true;if($('side').classList.contains('float'))togglePlayers();gen++;playing=false;if(STAT&&!STAT.saved){STAT.saved=1;const q=S.ts=S.ts||{k:0,m:0,h:0,n:0,d:0};q.m++;q.k+=br?br.kills:score[0];q.h+=STAT.a.h;q.n+=STAT.a.n;q.d+=STAT.a.d;missionAdd({m:1,k:br?br.kills:score[0],h:STAT.a.h,d:STAT.a.d});save()}joy.x=joy.y=0;jumpHold=autoRun=false;firing=false;scoped=false;EDIT=false;$('hud').classList.remove('edit');$('szp').hidden=true;$('sco').hidden=true;R.domElement.style.display='none';clearGloo();if(br)brCleanup();document.exitPointerLock?.();$('hud').hidden=true;$('gsel').hidden=true;$('lobby').hidden=false;$('ebar').hidden=true;matchAd();endAd();adLobby(true);if(party&&party.tmp){party=null;renderParty()}
 if(db){db.ref('online/'+uid).update({st:'lobby'});if(me.online){db.ref(`matches/${mid}/${oppId}`).off();db.ref(`matches/${mid}/hits/${uid}`).off();db.ref(`matches/${mid}/gloo`).off();db.ref(`matches/${mid}/bhits`).off();db.ref(`matches/${mid}/bot`).off();db.ref(`matches/${mid}`).remove()}}refresh()}
function exitApp(){document.exitFullscreen?.().catch(()=>{});window.close();$('bye').hidden=false}
const liteOn=()=>!S.hd&&(S.lite!==undefined?S.lite:Math.min(innerWidth,innerHeight)<500||(navigator.deviceMemory||8)<=4);
function lighten(){const seen=new Map(),walk=o=>{const m=o.material;if(o.isMesh&&m&&m.isMeshStandardMaterial){let n=seen.get(m);if(!n){n=new THREE.MeshLambertMaterial({color:m.color,map:m.map,side:m.side,transparent:m.transparent,opacity:m.opacity,skinning:!!m.skinning});seen.set(m,n)}o.material=n}(o.children||[]).forEach(walk)};walk(sc)}
let PQ=1,PQB=1,pqT=0,pqN=0,pqG=0;
function perfTick(now){if(!pqT||now-pqT>4000){pqT=now;pqN=0;return}pqN++;const t=now-pqT;if(t<2000)return;const fps=pqN*1000/t;pqT=now;pqN=0;if(S.hd)return;
 if(fps<32&&PQ>.5){PQ=Math.max(.5,PQ-.12);pqG=0;R.setPixelRatio(PQ)}else if(fps>52&&PQ<PQB){if(++pqG>=4){pqG=0;PQ=Math.min(PQB,PQ+.08);R.setPixelRatio(PQ)}}else pqG=0}
function applyHD(){const hd=!!S.hd;R.shadowMap.enabled=hd;R.shadowMap.type=THREE.PCFSoftShadowMap;R.setPixelRatio(hd?Math.min(devicePixelRatio,1.75):matchMedia('(pointer:coarse)').matches?1:Math.min(devicePixelRatio,1.5));SUN=null;
 const walk=o=>{if(o.isMesh){const m=o.material;if(m&&!m.transparent&&!m.isMeshBasicMaterial){o.castShadow=hd;o.receiveShadow=hd;m.needsUpdate=true}}if(o.isDirectionalLight&&o.shadow){o.castShadow=hd;o.shadow.mapSize.set(1024,1024);const c=o.shadow.camera;c.left=c.bottom=-30;c.right=c.top=30;c.far=120;c.updateProjectionMatrix();o.shadow.bias=-.0008;sc.add(o.target);SUN=o}(o.children||[]).forEach(walk)};walk(sc);PQB=hd?Math.min(devicePixelRatio,1.75):matchMedia('(pointer:coarse)').matches?1:Math.min(devicePixelRatio,1.5);if(liteOn()){PQB=Math.min(PQB,.75);R.setPixelRatio(PQB);R.toneMappingExposure=.9;lighten()}PQ=PQB;pqT=0;gTex(0);gTex(S.gc||0);bake()}
function bake(){if(!sc||sc.userData.baked)return;sc.userData.baked=1;const G=new Map();
 for(const o of [...sc.children]){const m=o.material,g=o.geometry;if(!o.isMesh||!m||!g||!g.attributes||!g.attributes.uv||m.transparent||!o.visible||o.userData.loot||o.userData.gl||o.userData.dyn)continue;
  o.updateMatrixWorld(true);const k=m.type+m.color.getHex()+(m.map?m.map.uuid:'')+m.side+'|'+Math.floor(o.position.x/45)+','+Math.floor(o.position.z/45);let e=G.get(k);if(!e)G.set(k,e={m,p:[],n:[],u:[]});
  const q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(o.matrixWorld);for(const[a,t]of[['position','p'],['normal','n'],['uv','u']]){const s=q.attributes[a].array;for(let i=0;i<s.length;i++)e[t].push(s[i])}o.visible=false;o.traverse&&o.traverse(k=>k.matrixAutoUpdate=false)}  // मूल चीज़ें सिर्फ़ गोली/टक्कर के लिए
 for(const e of G.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(e.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(e.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(e.u,2));const x=new THREE.Mesh(g,e.m);x.userData.dyn=1;x.castShadow=x.receiveShadow=!!S.hd;x.matrixAutoUpdate=false;sc.add(x)}}
function applyLayout(){if(S.lay!==4){S.lay=4;S.pos={};S.sz={};save()}bgm();applyHD();matchAd();const P=S.pos||{};Object.keys(P).forEach(i=>{const e=$(i);if(e){e.style.left=P[i][0];e.style.top=P[i][1];e.style.right=e.style.bottom='auto'}});Object.keys(S.sz||{}).forEach(i=>{const e=$(i);if(e)e.style.transform='scale('+S.sz[i]+')'});pickFix()}
function pickFix(){const p=$('pick');if(S.pos&&S.pos.pick&&!(S.sz||{}).pick)p.style.transform='none'}
let lostAt=0,pingBusy=false,pingFail=0;const pings=[];
function netUI(){const on=navigator.onLine!==false;if(linked)lostAt=0;else if(!lostAt)lostAt=Date.now();$('nb').textContent=(on&&linked?'📶 Online '+(ping?ping+'ms':''):on?'📶 Server से जुड़ रहे हैं':'📵 Offline')+bat;
 $('nb').style.color=!on?'#ff3b30':!linked?(Date.now()-lostAt>8000?'#ff3b30':'#ffd60a'):ping>900?'#ff3b30':ping>450?'#ffd60a':'#ffffff'}
// server तक आने-जाने का समय; पिछले 3 में से बीच वाला, ताकि एक बार की देरी से लाल न हो
function pingNow(){if(!db||!linked||pingBusy)return;pingBusy=true;const t=Date.now();let done=false;
 const end=ok=>{if(done)return;done=true;clearTimeout(wd);pingBusy=false;if(ok){pingFail=0;pings.push(Date.now()-t);if(pings.length>3)pings.shift();ping=[...pings].sort((a,b)=>a-b)[pings.length>>1]}else if(++pingFail>=2){ping=999;pings.length=0}netUI()};
 const wd=setTimeout(()=>end(false),6000);db.ref('ping/'+uid).set(t).then(()=>end(true),()=>end(true))} // rules मना करें तब भी जवाब server से ही आता है
function goOffline(){linked=false;netUI();if(playing&&me.online){if(db)[oppId,'hits/'+uid,'gloo','bhits','bot'].forEach(k=>db.ref(`matches/${mid}/${k}`).off());me.online=false;team=false;tgt=null;mate.g.visible=false;party=null;toast('नेट चला गया: अब Bot के साथ Offline खेल जारी')}else if(!playing){party=null;renderParty();toast('Offline mode: Bot के साथ खेलें')}}
addEventListener('offline',goOffline);addEventListener('online',netUI);
navigator.getBattery?.().then(b=>{const u=()=>{bat='  🔋'+Math.round(b.level*100)+'%';netUI()};u();b.onlevelchange=u});
setInterval(()=>{netUI();pingNow()},3000);
function fireworks(dur=3000){const c=$('fwc'),x=c.getContext('2d'),W=c.width=innerWidth,H=c.height=innerHeight,ps=[],t0=performance.now();c.style.display='block';let nx=0;
 (function f(){const t=performance.now()-t0;if(t>dur||boo.stop){c.style.display='none';return}
  if(t>nx){nx=t+230;const cx=W*(.15+rnd()*.7),cy=H*(.15+rnd()*.5),col='hsl('+(rnd()*360|0)+',100%,60%)';for(let i=0;i<45;i++){const a=rnd()*6.28,v=1+rnd()*5;ps.push({x:cx,y:cy,u:Math.cos(a)*v,v:Math.sin(a)*v,c:col,l:55})}sfx(250+rnd()*600,.45,.8)}
  x.clearRect(0,0,W,H);for(const p of ps)if(p.l>0){p.x+=p.u;p.y+=p.v;p.v+=.07;p.l--;x.fillStyle=p.c;x.fillRect(p.x,p.y,3,3)}requestAnimationFrame(f)})()}
// जीत पर 10 सेकंड का BOOYAH (आतिशबाज़ी के साथ), फिर result
function boo(next){const gn=gen;let left=10;boo.stop=false;$('banner').textContent='';$('boo').hidden=false;$('boot').textContent=left+' s';fireworks(10000);
 const go=()=>{if(boo.stop)return;boo.stop=true;clearInterval(boo.id);$('boo').hidden=true;$('fwc').style.display='none';if(gn===gen)next()};
 clearInterval(boo.id);boo.id=setInterval(()=>{if(gn!==gen){boo.stop=true;clearInterval(boo.id);$('boo').hidden=true;return}$('boot').textContent=--left+' s';if(left<=0)go()},1000);$('boob').onclick=go}
// result बंद करके लॉबी (ad मैच ख़त्म होते ही चल चुका होता है)
function toHome(){$('rep').hidden=true}
const homeBtn='<button id="repok">🏠 लॉबी पर लौटें</button>',repWire=()=>{$('rep').hidden=false;$('rep').onclick=e=>{if(e.target.id==='repok')toHome()}};
function showReport(w,r){const a=STAT.a,b=STAT.b,row=(n,x,y)=>'<tr><td>'+n+'</td><td>'+x+'</td><td>'+y+'</td></tr>';
 $('rep').innerHTML='<div><h2>'+(w?'🏆 VICTORY':'DEFEAT')+'</h2><table>'+row('','आप','सामने वाला')+row('Round जीते',r[0],r[1])+row('Damage दिया',a.d,b.d)+row('कितनी बार मारा',a.n,b.n)+row('Headshot',a.h,b.h)+'</table>'+homeBtn+'</div>';repWire()}
// ---------- Safe Zone: 3 मिनट में पूरा सिकुड़ता है ----------
let ZM=null,zT=0;const ZR=37,ZS=180;
function zoneR(now){return phase===2?ZR*Math.max(0,1-(now-roundT)/(ZS*1000)):ZR}
function outZone(p,R){return Math.hypot(p.pos.x,p.pos.z-.75)>R}
function zone(now,fight){if(!ZM){ZM=new THREE.Mesh(new THREE.CylinderGeometry(1,1,WH,48,1,true),new THREE.MeshBasicMaterial({color:0x2f9bff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));ZM.position.set(0,WH/2,.75);sc.add(ZM)}
 const R=zoneR(now),left=phase===2?Math.max(0,Math.ceil(ZS-(now-roundT)/1000)):ZS;ZM.scale.set(Math.max(.01,R),1,Math.max(.01,R));
 $('zn').textContent=(!me.dead&&outZone(me,R)?'⚠ Zone के बाहर! अंदर आएँ ':'🔵 Zone ')+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 if(fight&&now>zT){zT=now+2000;const d=Math.round(20+10*(1-R/ZR)); // हर 2 सेकंड में 20 से 30 HP
  (!me.online||(team&&isHost)?[me,opp]:[me]).forEach(p=>{if(!p.dead&&outZone(p,R))p.hp-=d})}}
function useMed(p){if(phase===2&&p.med>0&&p.heal<=0&&!p.dead&&p.hp<200){p.med--;p.heal=2}}
function superMed(p){if(phase===2&&p.smed>0&&!p.dead&&!roundOver){p.smed--;p.hp=200;p.heal=0;if(p===me){xrayT=5;sfx(600,.3,.5)}}} // पूरा HP + 5 सेकंड दुश्मन दीवार के आर-पार दिखे
let hudT=0,chT=0,cullT=0;
function topUI(){const time=$('zn').textContent.match(/\d+:\d\d/),kills=br?(br.cs?br.csk||0:br.kills):0;
 // हर खिलाड़ी का एक खाना: रंगीन = ज़िंदा, पीला = knock, धुंधला = बाहर
 const chips=(list,cls)=>list.slice(0,6).map(e=>'<i class="'+(e.dead?'out':e.knock?'kn':cls)+'"></i>').join('');let L,R,mode,A=[],B=[];
 if(br&&br.cs){const E=Object.values(br.ents);A=[{dead:me.dead,knock:me.knock},...E.filter(e=>e.team===0)];B=E.filter(e=>e.team!==0);L=['हमारी टीम',br.cs.score[0]];R=['दुश्मन',br.cs.score[1]];mode='C.S. · Round '+br.round}
 else if(br){const foes=Object.values(br.ents).filter(e=>!e.dead&&foe(e)).length;if(br.tn>1)A=[{dead:me.dead,knock:me.knock},...Object.values(br.ents).filter(e=>e.team===0)];L=['KILLS',br.kills];R=['ज़िंदा',foes+(me.hp>0&&!me.dead?1:0)+Object.values(br.ents).filter(e=>e.team===0&&!e.dead).length];mode='BATTLE ROYALE'}
 else{A=team?[me,mate]:[me];B=[opp];L=['आप',score[0]];R=['दुश्मन',score[1]];mode='Warehouse · Round '+(score[0]+score[1]+(roundOver?0:1))}
 const side=(x,c)=>'<b class="'+c+'">'+String(x[1]).padStart(2,'0')+'<small>'+x[0]+'</small></b>';
 $('tb').innerHTML='<div class="tl">'+chips(A,'bl')+'</div>'+side(L,'bl')+'<span>'+(time?time[0]:'--:--')+'<small>'+mode+'</small></span>'+side(R,'rd')+'<div class="tl">'+chips(B,'rd')+'</div>'+(br&&br.cs?'<em>☠ '+kills+'</em>':'');
 const pics=gunPics();$('guns').querySelectorAll?.('button').forEach(x=>{const i=+x.dataset.g;x.innerHTML=(i===FIST?'<span>👊</span>':'<img src="'+pics[i]+'">')+'<small>'+GUNS[i].n+(GUNS[i].melee?'':' '+ammoText(i)+(i===me.gun&&me.reload>0?' ⟳':''))+'</small>'})}
function updHud(){if(performance.now()<hudT)return;hudT=performance.now()+150;topUI();teamUI();topAd();$('fire2').hidden=!S.f2||(!!S.f2s&&!scoped&&!EDIT);fitAd();{const c=$('hpb').children,hp=Math.max(0,Math.ceil(me.hp));if(c[0]){c[0].style.width=hp/2+'%';c[1].textContent='HP '+hp+' / 200'}}const G=GUNS[me.gun],inf=v=>v>99?'∞':v;$('kit').textContent='✚ '+inf(me.med)+'   🧊 '+inf(me.glc)+'   🔫 '+me.guns.filter(i=>i!==FIST).map(i=>GUNS[i].n).join(' | ');$('abar').firstChild&&($('abar').firstChild.style.width=(me.reload>0?100*(1-me.reload/1.3):100*me.ammo[me.gun]/G.m)+'%');$('hp').style.width=Math.max(0,me.hp/2)+'%';$('ohp').style.width=Math.max(0,opp.hp/2)+'%';$('mc').textContent=inf(me.med);$('smc').textContent=inf(me.smed);$('gc').textContent=inf(me.glc);
 $('ammo').textContent=me.reload>0?'Reloading...':G.melee?G.n:finite()?G.n+' '+ammoText(me.gun)+' (कुल '+(me.ammo[me.gun]+me.res[me.gun])+')':G.n+' '+ammoText(me.gun);[...$('guns').children].forEach(b=>b.classList.toggle('on',+b.dataset.g===me.gun))}

// ---------- Combat ----------
function dealDamage(d,h){h=h?1:0;if(!me.online||(team&&isHost)){opp.hp-=d;opp.hitT=.3}else if(team)db.ref(`matches/${mid}/bhits`).push({d});else db.ref(`matches/${mid}/hits/${oppId}`).push({d,h})}
function shoot(){if(phase!==2||roundOver)return;me.yaw=yaw;if(autoRun){autoRun=false;me.run=false;$('run').classList.remove('on')}const p=me,G=GUNS[p.gun],now=performance.now();
  if(G.melee)return melee(G,now);
 if(p.dead||p.reload>0||now-p.last<G.r||p.heal>0)return;if(p.ammo[p.gun]<=0){if(p===me&&finite()&&!(me.res[p.gun]>0)){p.last=now;toast('❌ गोली ख़त्म! दूसरी बंदूक लें या गोलियाँ उठाएँ');sfx(200,.1,.3);return}p.reload=1.3;reloadSfx();return}
 p.last=now;p.ammo[p.gun]--;p.recoil=.15;p.emote=0;gunSfx(p.gun);if(br){brHit(G,p);addKick(p.gun);return}
 updateCam();opp.g.updateMatrixWorld(true);ray.setFromCamera({x:0,y:0},cam); // गोली ठीक crosshair की दिशा में
 const ro=ray.ray.origin.clone(),rd=ray.ray.direction.clone(),hits=ray.intersectObjects([...wallM,...(opp.dead?[]:opp.g.hit)]);
 let end=ro.clone().addScaledVector(rd,60),headHit=false,bodyHit=false;
 if(hits.length){const o=hits[0].object;end=hits[0].point.clone();
  if(opp.g.hit.includes(o)){headHit=hits.some(x=>x.object.name==='head'&&opp.g.hit.includes(x.object)&&x.distance<hits[0].distance+.35);bodyHit=!headHit}
  else if(o.userData.gl){const a=o.userData.gl;a.hp-=G.b;if(a.hp<=0)breakGloo(a)}}
 tracer(p.g.muzzle,end);addKick(p.gun);if(headHit||bodyHit){const dm=gunDmg(G,headHit,Math.hypot(opp.pos.x-p.pos.x,opp.pos.z-p.pos.z));dealDamage(dm,headHit);STAT.a.d+=dm;STAT.a.n++;if(headHit)STAT.a.h++;sfx(3500,.06,.5);hitMark(headHit,dm)}}
// ===== गोली की चमकती लकीर और टकराने की चिंगारी =====
let TGEO,TMAT,SGEO;
function tracer(gm,end){const a=V(0,0,0);gm.getWorldPosition(a);const s=sc;TGEO=TGEO||new THREE.BoxGeometry(.035,.035,1);SGEO=SGEO||new THREE.SphereGeometry(.09,8,8);
 TMAT=TMAT||new THREE.MeshBasicMaterial({color:0xffd966,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false});
 const d=end.clone().sub(a),L=d.length(),m=new THREE.Mesh(TGEO,TMAT),len=Math.min(5,L),T=Math.max(50,Math.min(150,L*2.4)),t0=performance.now();d.normalize();s.add(m);let sp=null;
 const step=()=>{const k=(performance.now()-t0)/T;
  if(k<1){const h=len*.5+(L-len*.5)*k,l=Math.max(.05,Math.min(len,h));m.position.copy(a).addScaledVector(d,h-l/2);m.scale.z=l;m.lookAt(end);return requestAnimationFrame(step)}
  if(!sp){s.remove(m);sp=new THREE.Mesh(SGEO,TMAT);sp.position.copy(end);s.add(sp)}
  if(k<1.8){const r=1+(k-1)*2.5;sp.scale.set(r,r,r);return requestAnimationFrame(step)}s.remove(sp)};step()}
// ===== बंदूक का झटका: कैमरा ऊपर उछलकर वापस आता है =====
let kick=0;const KICK=[.012,.028,.024,.008,.009,.055,.034,.006,.045,.008,.01];
function addKick(i){kick=Math.min(.09,kick+(KICK[i]||0)*(scoped?.6:1)*(me.crouch||me.prone?.6:1))}
// ===== Aim assist: गोली चलाते / scope में निशाना पास के दुश्मन की तरफ़ थोड़ा खिंचता है =====
function aimAssist(dt){if(!S.aa||!(firing||scoped)||me.dead||me.knock||GUNS[me.gun].melee||(br&&(br.drop||br.car>=0)))return;
 const list=br?Object.values(br.ents).filter(e=>!e.dead&&foe(e)):opp.dead?[]:[opp];let best=null,bd=.1;
 for(const e of list){const t=V(e.pos.x,(e.y||0)+(e.knock?.5:e.crouch?.85:1.25),e.pos.z),x=t.x-cam.position.x,y=t.y-cam.position.y,z=t.z-cam.position.z,h=Math.hypot(x,z);if(h>70||h<1.5)continue;
  const dy=Math.atan2(Math.sin(Math.atan2(-x,-z)-yaw),Math.cos(Math.atan2(-x,-z)-yaw)),dp=Math.atan2(y,h)-pitch-kick,a=Math.hypot(dy,dp);if(a<bd&&los(cam.position,t)){bd=a;best=[dy,dp]}}
 if(best){const k=Math.min(1,dt*(scoped?7:5));yaw+=best[0]*k;pitch=clampP(pitch+best[1]*k)}}
function hitMark(head,d){if(head)ding();const e=$('hm');e.textContent=(head?'✖ HEADSHOT -':'✖ -')+d;e.style.color=head?'#ff3b3b':'#fff';e.style.opacity=1;clearTimeout(hitMark.t);hitMark.t=setTimeout(()=>e.style.opacity=0,350)}
function los(a,b){const d=b.clone().sub(a),L=d.length();ray.set(a,d.normalize());ray.far=L;const h=ray.intersectObjects(wallM);ray.far=Infinity;return!h.length}
const DIFF=[{sp:2.6,fi:1300,fr:500,hit:.1,dm:[8,25],st:3,gl:0,md:0,delay:2.5},{sp:4.2,fi:750,fr:350,hit:.22,dm:[14,40],st:2,gl:8000,md:1,delay:1.5},{sp:6,fi:380,fr:250,hit:.4,dm:[20,60],st:1.2,gl:4000,md:1,delay:.8},{sp:6.5,fi:320,fr:200,hit:.46,dm:[22,70],st:1,gl:3500,md:1,delay:.6},{sp:7,fi:260,fr:180,hit:.52,dm:[25,80],st:.8,gl:3000,md:1,delay:.5},{sp:7.6,fi:220,fr:150,hit:.58,dm:[28,90],st:.6,gl:2500,md:1,delay:.4},{sp:8.4,fi:180,fr:120,hit:.66,dm:[32,105],st:.45,gl:1800,md:1,delay:.3}];
const LV=['Simple','Medium','Hard','Extra Hard','Pro','Max','ProMax'];
const dif=()=>DIFF[Math.min(DIFF.length-1,S.diff+Math.floor(Math.max(rankIdx(S.rp||0),rankIdx(S.crp||0))/5))];
function cycDiff(){S.diff=(S.diff+1)%LV.length;save();refresh()}
// ---------- Bot का रास्ता: दीवार/घर के घूमकर जाना (grid पर A*) ----------
const NC=.8;
function navBlocked(i,j){const G=obs.nav||(obs.nav=new Map()),k=(i+1000)*2000+(j+1000);let v=G.get(k);if(v===undefined){const x=i*NC,z=j*NC,B=BND||[-BXM,BXM,BZ0,BZ1];v=x<B[0]||x>B[1]||z<B[2]||z>B[3]||!!depth({y:mountH(x,z)},x,z)[1];G.set(k,v)}return v}
function navWalk(ax,az,bx,bz){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.4);for(let i=1;i<=n;i++)if(navBlocked(Math.round((ax+(bx-ax)*i/n)/NC),Math.round((az+(bz-az)*i/n)/NC)))return false;return true}
function navPath(ax,az,bx,bz){const si=Math.round(ax/NC),sj=Math.round(az/NC),gi=Math.round(bx/NC),gj=Math.round(bz/NC),K=(i,j)=>(i+1000)*2000+(j+1000),H=(i,j)=>{const x=Math.abs(i-gi),y=Math.abs(j-gj);return Math.max(x,y)+.414*Math.min(x,y)};
 const heap=[],push=n=>{let c=heap.push(n)-1;while(c){const p=(c-1)>>1;if(heap[p].f<=n.f)break;heap[c]=heap[p];c=p}heap[c]=n},pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let c=0;for(;;){let l=2*c+1;if(l>=heap.length)break;if(l+1<heap.length&&heap[l+1].f<heap[l].f)l++;if(heap[l].f>=last.f)break;heap[c]=heap[l];c=l}heap[c]=last}return top};
 const start={i:si,j:sj,g:0,f:H(si,sj),p:null},cost=new Map([[K(si,sj),0]]);let best=start,bh=H(si,sj),n=0;push(start);
 while(heap.length&&n++<5000){const a=pop();if(a.g>cost.get(K(a.i,a.j)))continue;const h=H(a.i,a.j);if(h<bh){bh=h;best=a}if(h<1)break;
  for(let di=-1;di<2;di++)for(let dj=-1;dj<2;dj++){if(!di&&!dj)continue;const i=a.i+di,j=a.j+dj;if(navBlocked(i,j)||(di&&dj&&(navBlocked(a.i+di,a.j)||navBlocked(a.i,a.j+dj))))continue;const g=a.g+(di&&dj?1.414:1),k=K(i,j);if(cost.has(k)&&cost.get(k)<=g)continue;cost.set(k,g);push({i,j,g,f:g+H(i,j),p:a})}}
 const out=[];for(let a=best;a&&a.p;a=a.p)out.push([a.i*NC,a.j*NC]);return out.reverse()}
// b को (tx,tz) की तरफ़ sp दूरी चलाता है; जिस दिशा में चला वह लौटाता है
function navMove(b,tx,tz,sp,dt,now){const x=b.pos.x,z=b.pos.z;let wx=tx,wz=tz;
 if(now>(b.lc||0)){b.lc=now+200+rnd()*100;b.direct=navWalk(x,z,tx,tz)}
 if(!b.direct){if(!b.path||now>b.pt||Math.hypot(tx-b.px,tz-b.pz)>5){b.path=navPath(x,z,tx,tz);b.pt=now+900+rnd()*700;b.px=tx;b.pz=tz}
  const P=b.path;while(P.length>1&&(Math.hypot(P[0][0]-x,P[0][1]-z)<.5||(Math.hypot(P[1][0]-x,P[1][1]-z)<2.5&&navWalk(x,z,P[1][0],P[1][1]))))P.shift();if(P.length){wx=P[0][0];wz=P[0][1]}}
 let mx=wx-x,mz=wz-z;const L=Math.hypot(mx,mz)||1;mx/=L;mz/=L;if(now<(b.dodgeT||0)){mx=b.ddx;mz=b.ddz}
 move(b,mx*sp,mz*sp);
 if(Math.hypot(b.pos.x-x,b.pos.z-z)<sp*.35){b.stk=(b.stk||0)+dt;if(b.stk>.3){b.stk=0;const a=Math.atan2(mz,mx)+(rnd()<.5?1:-1)*(1.6+rnd());b.ddx=Math.cos(a);b.ddz=Math.sin(a);b.dodgeT=now+450;b.path=null;b.lc=0}}else b.stk=0;
 return[mx,mz]}
function botAI(dt,now){const b=opp,D=dif();let p=me;if(team&&(me.dead||(!mate.dead&&Math.hypot(mate.pos.x-b.pos.x,mate.pos.z-b.pos.z)<Math.hypot(me.pos.x-b.pos.x,me.pos.z-b.pos.z))))p=mate;if(b.dead||p.dead||roundOver)return;
 const dx=p.pos.x-b.pos.x,dz=p.pos.z-b.pos.z,d=Math.hypot(dx,dz)||1;b.yaw=Math.atan2(-dx,-dz);const from=V(b.pos.x,b.y+1.6,b.pos.z),to=V(p.pos.x,p.y+1.2,p.pos.z),vis=los(from,to);
 b.st=(b.st||0)-dt;if(b.st<0){b.st=D.st*(.6+rnd()*.8);b.dir=rnd()<.5?-1:1;b.adv=vis?(d>9?1:d<5?-.5:0):.6}
 const fx=dx/d,fz=dz/d,k=(vis?.8:1)*D.sp*dt;const ox=b.pos.x,oz=b.pos.z;const zd=Math.hypot(b.pos.x,b.pos.z-.75);if(zd>1&&zd>zoneR(now)-3)navMove(b,0,.75,D.sp*dt,dt,now);else if(!vis)navMove(b,p.pos.x,p.pos.z,D.sp*dt,dt,now);else{move(b,(fx*b.adv-fz*b.dir*.8)*k,(fz*b.adv+fx*b.dir*.8)*k);if(Math.hypot(b.pos.x-ox,b.pos.z-oz)<k*.35){b.stuck=(b.stuck||0)+dt;if(b.stuck>.35){b.stuck=0;b.dir*=-1;b.adv=-.3;b.st=1.2}}else b.stuck=0}b.sp=D.sp;
 if(D.md&&b.hp<70)useMed(b);if(D.gl&&b.hp<110&&now-(b.gt||0)>D.gl){b.gt=now;gloo(b)}
 if(vis&&!(p===me&&sk(3))&&now-roundT>D.delay*1000&&now-b.last>D.fi+rnd()*D.fr&&b.heal<=0){b.last=now;b.recoil=.15;sfx(1500,.15,.25);const hp=rnd()<D.hit&&!(p===me&&me.hid>performance.now());tracer(b.g.muzzle,hp?to:to.clone().add(V((rnd()-.5)*2.4,rnd()-.5,(rnd()-.5)*2.4)));
  if(hp){const dm=rnd()<.12?D.dm[1]:D.dm[0];if(p===mate)db.ref(`matches/${mid}/hits/${oppId}`).push({d:dm});else{p.hp-=dm;p.hitT=.3;STAT.b.d+=dm;STAT.b.n++;if(dm===D.dm[1])STAT.b.h++}}}}
// ---------- Gloo wall (गोल/arc आकार) ----------
let LOGO;
// gloo के दोनों तरफ़ PSB गेम का लोगो (दीवार की गोलाई के साथ मुड़ा हुआ)
function glooLogo(m,R0){const im=$('glogo'),low=.5-((m.geometry.parameters||{}).height||3)/2,len=1/R0,hh=((im.naturalHeight/im.naturalWidth)||.87); // छोटा logo, ताकि skin का डिज़ाइन दिखे

 if(!LOGO){const L=new THREE.TextureLoader(),a=L.load(im.src),b=L.load(im.src);a.encoding=b.encoding=THREE.sRGBEncoding;b.wrapS=THREE.RepeatWrapping;b.repeat.x=-1;LOGO=[a,b]}
 [[R0+.86,LOGO[0],THREE.FrontSide],[R0-.86,LOGO[1],THREE.BackSide]].forEach(([rad,map,side])=>m.add(new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,hh,14,1,true,-len/2,len),new THREE.MeshBasicMaterial({map,side,transparent:true}))));m.children.slice(-2).forEach(k=>k.position.y=low)}
function mkGloo(x,z,r,y,col){const R0=3,i=Math.max(0,GLC.indexOf(col)),{len,h}=gSize(i),m=glooMesh(i);
 m.position.set(x-R0*Math.sin(r),y+h/2,z-R0*Math.cos(r));m.rotation.y=r;sc.add(m);glooLogo(m,R0);const a={x,z,w:2*R0*Math.sin(len/2)+.6,d:1.2,r,h:y+h,m,gl:1,sk:i,ga:.83+(len-1.5)/2,hp:gHP(i),life:gLife(i),t:performance.now()};m.userData.gl=a;obs.push(a);wallM.push(m);return a}
function breakGloo(a){sc.remove(a.m);obs.splice(obs.indexOf(a),1);wallM.splice(wallM.indexOf(a.m),1)}
function clearGloo(){obs.filter(o=>o.gl).forEach(breakGloo)}
function gloo(p){if(p===me)me.yaw=yaw;const now=performance.now();if((br&&br.drop)||phase!==2||p.dead||roundOver||(p===me&&(p.glc<=0||now-glT<400)))return;
 const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),x=p.pos.x+fx*2.8,z=p.pos.z+fz*2.8,r=p.yaw+Math.PI,col=p===me?GLC[S.gc||0]:GLC[0],gy=ground({pos:{x,z},y:p.y});const gw=mkGloo(x,z,r,gy,col);if(p===me)glooPower(gw,gw.sk);
 if(p===me){p.glc--;glT=now;sfx(500,.12,.5)}if(me.online&&(p===me||(p===opp&&team&&isHost)))db.ref(`matches/${mid}/gloo`).push({x,z,r,y:gy,u:uid,c:col})}
function toggleScope(){if(phase!==2)return;scoped=!scoped;$('sco').hidden=!scoped;if(scoped){autoRun=false;me.run=false;$('run').classList.remove('on')}}
function emote(n){if(phase<1||me.dead)return;me.emote=n;me.et=0;if(n===1)placeFlag(me)}
function placeFlag(p){const f=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.2,6),new THREE.MeshLambertMaterial({color:0xcccccc})),cl=new THREE.Mesh(new THREE.PlaneGeometry(.9,.55),new THREE.MeshLambertMaterial({color:0xff6a1a,side:THREE.DoubleSide}));pole.position.y=1.1;cl.position.set(.45,1.9,0);f.add(pole,cl);
 f.position.set(p.pos.x-Math.sin(p.yaw)*.9,p.y,p.pos.z-Math.cos(p.yaw)*.9);sc.add(f);flags.push(f);setTimeout(()=>{sc.remove(f);const i=flags.indexOf(f);if(i>=0)flags.splice(i,1)},7000)}
// ===== बंदूक की आवाज़ें: धमाका + भारी "थड" + हल्की गूँज =====
let NB,COMP;const SND=[[2600,.22,135,.55],[1500,.45,90,.65],[2000,.36,110,.6],[3200,.16,160,.45],[3400,.17,150,.5],[1200,.8,70,.85],[2200,.32,100,.65],[3800,.11,180,.4],[1100,.48,80,.8],[2400,.19,120,.5],[3000,.15,170,.45]];
function actx(){AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();if(!COMP){COMP=AC.createDynamicsCompressor();COMP.connect(AC.destination);
 NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return AC}
function burst(type,f0,f1,len,vol,at=0){const c=actx(),t=c.currentTime+at,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=NB;fl.type=type;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+len);
 g.gain.setValueAtTime(vol*sv(),t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(fl);fl.connect(g);g.connect(COMP);s.start(t,Math.random()*.1);s.stop(t+len)}
function tone(f0,f1,len,vol,type='sine'){const c=actx(),t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(vol*sv(),t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(COMP);o.start(t);o.stop(t+len)}
function gunSfx(i,v=1){try{const[f,len,th,vol]=SND[i]||SND[0];burst('highpass',2500,1500,.035,vol*v*.7);burst('lowpass',f*2,f*.18,len,vol*v);tone(th,40,Math.min(.18,len),vol*v*.9);if(len>.3&&v>.5)burst('bandpass',700,250,len*.8,vol*v*.25,.09)}catch(e){}}
function ding(){try{tone(1750,1650,.16,.22,'triangle')}catch(e){}}
function reloadSfx(){try{burst('bandpass',1800,900,.05,.5);burst('bandpass',900,500,.07,.55,.45);burst('bandpass',2600,1500,.05,.5,1.05)}catch(e){}}
function sfx(f,len,vol){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();const t=AC.currentTime,n=AC.createBuffer(1,Math.floor(AC.sampleRate*len),AC.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);
 const s=AC.createBufferSource(),g=AC.createGain(),fl=AC.createBiquadFilter();s.buffer=n;fl.type='lowpass';fl.frequency.value=f;g.gain.setValueAtTime(vol*sv(),t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start(t)}catch(e){}}

// ---------- Animation / Camera / Loop ----------
// ===== दोनों हाथों से बंदूक (2-bone IK), पीठ पर दूसरी बंदूक, घूँसा =====
function reach(arm,tx,ty,tz,pl){const S=arm.position,a=.31,b=.33,T=V(tx-S.x,ty-S.y,tz-S.z),d=Math.max(.08,Math.min(a+b-.01,T.length())),n=T.normalize();
 const pole=pl||V(S.x>0?.8:-.8,-1,-.2),side=pole.addScaledVector(n,-pole.dot(n)).normalize(),c=(a*a+d*d-b*b)/(2*a*d),s=Math.sqrt(Math.max(0,1-c*c));
 const up=V(0,0,0).addScaledVector(n,c).addScaledVector(side,s),fore=V(0,0,0).addScaledVector(n,d).addScaledVector(up,-a).normalize(),down=V(0,-1,0);
 const q=new THREE.Quaternion().setFromUnitVectors(down,up),f=new THREE.Quaternion().setFromUnitVectors(down,fore);arm.quaternion.copy(q);arm.el.quaternion.copy(q.clone().invert().multiply(f))}
function holdGun(g,i,bob=0,tilt=0){const x=.06,y=1.28+bob,z=.24,pistol=i===6||i===10;g.gun.visible=true;if(GUNS[i].melee){if(i===FIST){g.gun.position.set(0,1.2,.2);reach(g.armR,.13,1.42+bob,.3);reach(g.armL,-.13,1.36+bob,.34)}else{g.gun.position.set(-.3,1.08+bob,.3);g.gun.rotation.set(i===12?-.85:-.35,0,0);reach(g.armL,-.3,1.06+bob,.29);reach(g.armR,.3,.92+bob,.12)}return}g.gun.position.set(x,y,z);g.gun.rotation.set(tilt,0,0);
 reach(g.armR,x+.02,y-.1,z-(pistol?-.02:.1));reach(g.armL,x-.03,y-(pistol?.11:.04),z+(pistol?0:.22))}
function backGun(g,i){if(g.backI===i)return;if(g.back)g.remove(g.back);g.back=null;g.backI=i;if(i<0||i===undefined)return;
 const h=new THREE.Group(),m=mkGun(i);m.rotation.x=-Math.PI/2;h.add(m);h.position.set(0,1.22,-.25);h.rotation.z=.65;g.add(h);g.back=h}
function poseArms(p,g,ax,dt){const other=(p.guns||[]).find(k=>k<NG&&k!==p.gun);
 if(p.emote){g.gun.visible=false;backGun(g,p.gun);g.armR.rotation.set(ax,0,-.25);g.armL.rotation.set(ax,0,.25);g.armR.el.rotation.set(-.3,0,0);g.armL.el.rotation.set(-.3,0,0);return}
 backGun(g,other!==undefined?other:g.sol&&p.gun<NG?p.gun:-1);const run=Math.min(1,p.sp/4),bob=Math.abs(Math.sin(p.t))*.035*run;
 holdGun(g,p.gun,bob,(p.reload>0?.7:0)-(p.recoil?.09:0));g.torso.rotation.y=0;
 if(p.low>.02&&!GUNS[p.gun].melee)carry(p,g,bob,run);
 // लेटे हुए: बंदूक ज़मीन के साथ-साथ आगे की तरफ़
 if(p.pr>.5&&!p.dead&&!GUNS[p.gun].melee){const z=.1,y=1.68;g.gun.position.set(.06,y,z);g.gun.rotation.set(-1.45-(p.recoil?.09:0),0,0);reach(g.armR,.08,y-.12,z+.1);reach(g.armL,.02,y+.16,z+.05)}
 if(p.punchA>0){p.punchA=Math.max(0,p.punchA-dt);const k=Math.sin((1-p.punchA/.4)*Math.PI);
  if(p.gun===11||p.gun===12){const u=1-p.punchA/.4,x=-.42+.62*u,y=1.62-.62*u,z=.2+.42*k;g.gun.position.set(x,y,z);g.gun.rotation.set(-.9+1.5*u,.7-1.4*u,0);reach(g.armL,x,y,z-.02);g.torso.rotation.y=.5-u}
  else{if(p.gun!==FIST){g.gun.position.set(-.16,1.08,.2);g.gun.rotation.set(.5,.3,0)}reach(g.armL,-.17,1.2,.2);reach(g.armR,.22-.14*k,1.36+.08*k,.12+.6*k);g.torso.rotation.y=-.45*k}}}
// नीचे पकड़: राइफ़ल सीने के सामने तिरछी, पिस्तौल एक हाथ में बगल में लटकी (भागते समय हाथ झूलते हैं)
function carry(p,g,bob,run){const k=p.low,mix=(a,b)=>a+(b-a)*k,pistol=p.gun===6||p.gun===10,sw=Math.sin(p.t||0)*run*(p.sp>6?.3:.16);
 if(pistol){const gx=-.33,gy=.96+bob+Math.abs(sw)*.25,gz=.06+sw;g.gun.position.set(mix(.06,gx),mix(1.28+bob,gy),mix(.24,gz));g.gun.rotation.set(mix(0,1.25),0,0);
  reach(g.armL,mix(.03,gx),mix(1.17+bob,gy+.05),mix(.24,gz-.03));reach(g.armR,mix(.03,.34),mix(1.17+bob,.93+bob+Math.abs(sw)*.25),mix(.24,.05-sw));return}
 const rx=.42,ry=.72,x=mix(.06,.02),y=mix(1.28+bob,1.17+bob),z=mix(.24,.22),ax=rx*k,ay=ry*k;
 g.gun.position.set(x,y,z);g.gun.rotation.set(ax,ay,0);
 const at=(a,b,c)=>{const x1=a*Math.cos(ay)+c*Math.sin(ay),z1=-a*Math.sin(ay)+c*Math.cos(ay);return[x+x1,y+b*Math.cos(ax)-z1*Math.sin(ax),z+b*Math.sin(ax)+z1*Math.cos(ax)]};
 reach(g.armR,...at(.02,-.1,-.1));reach(g.armL,...at(-.03,-.04,.2))}
// हर इमोट में हाथ कहाँ जाएँ: [दायाँ हाथ, बायाँ हाथ] (x<0 = खिलाड़ी की दाईं तरफ़)
const POSE={Wave:(s,t)=>[[-.48+.14*s,1.86,.1],[.32,.86,.02]],Dance:s=>[[-.45,1.5+.3*s,.3],[.45,1.5-.3*s,.3]],Clap:s=>{const w=.03+.15*Math.abs(s);return[[-w,1.32,.42],[w,1.32,.42]]},
 Salute:(s,t)=>{const u=Math.min(1,t/.35);return[[-.31+.19*u,.86+.93*u,.17*u],[.31,.85,0]]},Spin:()=>[[-.9,1.46,0],[.9,1.46,0]],'Jump Joy':()=>[[-.42,2.05,.05],[.42,2.05,.05]],Bow:()=>[[-.3,.92,.12],[.3,.92,.12]],
 Victory:()=>[[-.42,2.05,.1],[.38,1.1,.15]],Robot:s=>[[-.3,1.46+(s>0?.25:-.25),.42],[.3,1.46-(s>0?.25:-.25),.42]],Zombie:s=>[[-.22,1.45+.03*s,.62],[.22,1.45-.03*s,.62]],
 Boxing:s=>[[-.14,1.5,.2+.42*Math.max(0,s)],[.14,1.5,.2+.42*Math.max(0,-s)]],Fly:s=>[[-.8,1.46+.4*s,0],[.8,1.46+.4*s,0]],Laugh:s=>[[-.1,1.06+.03*s,.28],[.1,1.06+.03*s,.28]],Cry:s=>[[-.08,1.7+.02*s,.22],[.08,1.7+.02*s,.22]],
 Flex:s=>[[-.4,1.74+.06*s,0],[.4,1.74+.06*s,0]],Disco:s=>[[s>0?-.6:-.1,s>0?2:1.05,.15],[.27,1.02,.08]],Pushup:()=>[[-.28,1.45,.6],[.28,1.45,.6]],Cheer:s=>[[-.45,1.9+.18*s,.1],[.45,1.9+.18*s,.1]],
 Think:s=>[[-.05,1.6,.24],[.08,1.2,.27]],King:()=>[[-.27,1.02,.05],[.27,1.02,.05]]};
function emotePose(p,g,E){const s=Math.sin(p.et*E[4]),f=POSE[E[0]];if(!f)return;const[r,l]=f(s,p.et),out=E[0]==='Salute'||E[0]==='Flex'||E[0]==='King';
 reach(g.armL,r[0],r[1],r[2],out?V(-1,-.15,0):null);reach(g.armR,l[0],l[1],l[2],E[0]==='Flex'||E[0]==='King'?V(1,-.15,0):null);
 g.torso.rotation.y=E[0]==='Dance'||E[0]==='Disco'?.35*s:0;if(E[0]==='Dance'){g.legL.rotation.x=Math.max(0,s)*-.5;g.legR.rotation.x=Math.max(0,-s)*-.5;g.legL.knee.rotation.x=Math.max(0,s)*.8;g.legR.knee.rotation.x=Math.max(0,-s)*.8}}
const ease=t=>t*t*(3-2*t);
function anim(p,dt){const g=p.g;g.rotation.order='YXZ';let yy=p.yaw+Math.PI;
 // किस तरफ़ चल रहा है: आगे, पीछे या बगल
 const mx=p.pos.x-(p.px===undefined?p.pos.x:p.px),mz=p.pos.z-(p.pz===undefined?p.pos.z:p.pz);p.px=p.pos.x;p.pz=p.pos.z;const ml=Math.hypot(mx,mz);
 // बंदूक कब उठी हुई है: गोली/scope/reload और उसके 1.6 सेकंड बाद तक
 if(p.recoil>.05||p.reload>0||(p===me&&(firing||scoped)))p.aimT=1.6;else p.aimT=Math.max(0,(p.aimT||0)-dt);
 const aiming=p.aimT>0||p.emote>0||p.punchA>0||p.prone||p.dead;p.low=(p.low===undefined?1:p.low)+((aiming?0:1)-(p.low===undefined?1:p.low))*Math.min(1,dt*(aiming?22:7));
 if(p===me){let want=yy;if(!aiming&&!p.crouch&&p.sp>1&&ml>.002){want=Math.atan2(mx,mz);if(Math.cos(want-yy)<-.5)want+=Math.PI}
  else if(!aiming&&p.sp<=1&&p.byaw!==undefined&&phase===2)want=p.byaw;
  if(p.byaw===undefined)p.byaw=want;p.byaw+=Math.atan2(Math.sin(want-p.byaw),Math.cos(want-p.byaw))*Math.min(1,dt*(aiming?30:11));yy=p.byaw}
 if(ml>.002){const f=(mx*Math.sin(yy)+mz*Math.cos(yy))/ml,sd=(mx*Math.cos(yy)-mz*Math.sin(yy))/ml,q=Math.min(1,dt*10);p.fw=(p.fw===undefined?1:p.fw)+(f-(p.fw===undefined?1:p.fw))*q;p.sd=(p.sd||0)+(sd-(p.sd||0))*q}
 const fw=p.fw===undefined?1:p.fw,sd=p.sd||0,run=p.sp>6,k=p.dead?0:Math.min(1,p.sp/4);p.t+=dt*(p.sp>8?15:run?13:p.crouch?7.5:10)*k*(fw<-.35?-1:1);
 const blend=(v,on,s)=>(v||0)+((on?1:0)-(v||0))*Math.min(1,dt*s);p.cr=blend(p.cr,p.crouch&&!p.prone&&!p.dead,11);p.pr=blend(p.pr,p.prone&&!p.dead,7);p.air=blend(p.air,p.gr===false&&!p.prone&&!p.dead,12);
 const s=Math.sin(p.t),c=Math.cos(p.t),amp=(run?1.05:.7)*k*Math.max(.3,Math.abs(fw)),side=sd*.3*k,cr=p.cr,air=p.air,pr=p.pr,mix=(a,b,t)=>a+(b-a)*t;
 // खड़े/दौड़ते: आगे आने वाले पैर का घुटना मुड़ता है
 let rT=s*amp,lT=-s*amp,rK=(Math.max(0,-c)*(run?1.7:1.05)+.12)*k,lK=(Math.max(0,c)*(run?1.7:1.05)+.12)*k;
 // बैठना: एक घुटना ज़मीन पर, दूसरा पैर आगे
 rT=mix(rT,-.1+s*.38*k,cr);rK=mix(rK,1.75+Math.max(0,-c)*.3*k,cr);lT=mix(lT,-1.45-s*.38*k,cr);lK=mix(lK,1.6+Math.max(0,c)*.3*k,cr);
 // कूदना: घुटने सिकुड़े
 rT=mix(rT,-.25,air);rK=mix(rK,1.0,air);lT=mix(lT,-.9,air);lK=mix(lK,1.35,air);
 // लेटकर रेंगना
 rT=mix(rT,s*.25*k,pr);lT=mix(lT,-s*.25*k,pr);rK=mix(rK,Math.max(0,s)*.9*k,pr);lK=mix(lK,Math.max(0,-s)*.9*k,pr);
 g.legR.rotation.set(rT,0,s*side+pr*.13);g.legL.rotation.set(lT,0,-s*side-pr*.13);g.legR.knee.rotation.x=rK;g.legL.knee.rotation.x=lK;
 const drop=.41*cr,bob=(Math.abs(c)-.5)*(run?.09:.05)*k*(1-cr*.6)*(1-pr);
 p.recoil=Math.max(0,(p.recoil||0)-dt);g.flash.visible=p.recoil>.05;g.models.forEach((m,i)=>m.visible=i===p.gun);if(GUNS[p.gun].melee){if(p!==me&&p.recoil>0&&!(p.punchA>0))p.punchA=.4;p.recoil=0}g.muzzle=g.models[p.gun].userData.mz;g.flash.position.z=g.muzzle.position.z+.05;
 let ax=-1.45+(p.recoil?.25:0)+(p.reload>0?.8:0);g.flower.visible=false;g.scale.y=1;
 if(p.emote){p.et+=dt;g.flower.visible=p.emote===2;if(p.emote===1){ax=-2.7+Math.min(1,p.et/1.2)*2;g.scale.y=.7}else{ax=-2.5+Math.sin(p.et*6)*.15;yy+=p.et*1.8}if(p.et>3.2)p.emote=0}
 const E=p.emote>2?EMOTES[p.emote-3]:null;if(E){ax=E[2]+Math.sin(p.et*E[4])*E[3];yy=p.yaw+Math.PI+p.et*E[5]}poseArms(p,g,ax,dt);if(E)emotePose(p,g,E);p.hitT=Math.max(0,p.hitT-dt);g.torso.rotation.x=p.hitT>0?-.3:0;
 // गिरना: पहले घुटने मुड़ते हैं, फिर आगे या पीछे गिरकर हल्का उछाल
 if(p.dead){if(!p.fall)p.fdir=rnd()<.65?-1:1;p.fall=Math.min(1,(p.fall||0)+dt*1.7)}else p.fall=0;
 let rx=(run&&!cr?.25:.05*k)*(fw<-.35?-.5:1)*(1-cr)+.12*cr-(p.hitT>0?.08:0),rz=-sd*.09*k*(1-pr),y=p.y-drop+bob;
 if(pr>.01){rx=mix(rx,1.45,ease(pr));y+=.3*pr}
 if(p.dead){const f=p.fall,buckle=Math.sin(Math.min(1,f/.45)*Math.PI/2),d=ease(Math.max(0,(f-.2)/.8)),bounce=f>.82?Math.sin((f-.82)/.18*Math.PI)*.07:0;
  rx=p.fdir*(Math.PI/2*d-bounce);rz=.18*d;y=p.y-.3*buckle*(1-d)+.13*d;const kn=buckle*(1-d)*1.4+d*.25;g.legR.rotation.set(-kn*.6,0,.12*d);g.legL.rotation.set(-kn*.3,0,-.18*d);g.legR.knee.rotation.x=kn;g.legL.knee.rotation.x=kn*.7}
 g.shadow.visible=!p.dead;g.shadow.position.y=.03+Math.max(0,p.y-y)*(pr>.5?0:1);
 g.rotation.set(rx,yy,rz);g.position.set(p.pos.x,y,p.pos.z);if(E){g.position.y+=Math.abs(Math.sin(p.et*E[4]*.5))*E[6];if(E[7])g.rotation.x=E[7]}solPose(g)}
function inObs(p){for(const o of obs){if(o.gl||o.cone)continue;const[l,m]=loc(o,p.x,p.z);if(Math.abs(l)<o.w/2+.15&&Math.abs(m)<o.d/2+.15){const top=o.ramp?(o.base||0)+o.h*Math.max(0,Math.min(1,(m+o.d/2)/o.d)):o.h;if(p.y<top+.1&&p.y>(o.ramp?top-.35:(o.b||0)-.1))return true}}return false}
// भागते/गोली चलाते/scope में शरीर कैमरे की दिशा में; रुके हों तो सिर्फ़ कैमरा घूमता है
const turnBody=()=>phase<2||firing||scoped||autoRun||Math.hypot(joy.x,joy.y)>.1||!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD)||!!(br&&(br.drop||br.car>=0));
function updateCam(dt=.016){const hd=V(me.pos.x,me.y+(me.prone?.7:me.crouch?1.3:1.7),me.pos.z),dir=V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)),rt=V(Math.cos(yaw),0,-Math.sin(yaw));
 const cw=wallM.filter(x=>!x.userData.gl&&(!br||br.cs||Math.hypot(x.position.x-me.pos.x,x.position.z-me.pos.z)<34));
 const clip=(f,d,mx)=>{ray.set(f,d);ray.far=mx;const q=ray.intersectObjects(cw);ray.far=Infinity;return q.length?q[0].distance:mx};
 const sw=scoped?0:.6*Math.max(0,Math.cos(yaw-me.yaw)),sd=clip(hd,rt,sw+.3),side=Math.max(0,Math.min(sw,sd-.3)),o=hd.clone().addScaledVector(rt,side),back=scoped?.3:3,nd=dir.clone().negate(); // कंधे की तरफ़ दीवार हो तो offset घटता है
 let md=back;for(const k of[-.28,0,.28])md=Math.min(md,clip(o.clone().addScaledVector(rt,k),nd,back)); // तीन रेखाएँ: कोनों में भी नहीं घुसता
 const tD=md<back?Math.max(.3,md-.35):back;camD+=(tD-camD)*Math.min(1,dt*(tD<camD?24:5));
 const cp=o.clone().addScaledVector(dir,-camD);for(let i=0;i<6&&inObs(cp);i++){camD=Math.max(.3,camD*.6);cp.copy(o).addScaledVector(dir,-camD)}
 if(SUN&&S.hd){SUN.position.set(me.pos.x-18,40,me.pos.z+14);SUN.target.position.set(me.pos.x,0,me.pos.z)}
 cam.position.copy(cp);cam.position.y=Math.max(.4,Math.min(br?80:WH-.6,cam.position.y));kick*=Math.exp(-dt*9);cam.rotation.set(pitch+kick,yaw,0);cam.updateMatrixWorld(true);me.g.visible=!scoped&&camD>1.1;
 const gm=wallM.filter(x=>x.userData.gl);if(gm.length){const v=cam.position.clone().sub(hd),len=v.length();ray.set(hd,v.normalize());ray.far=len+.3;const hid=ray.intersectObjects(gm).map(q=>q.object);ray.far=Infinity;gm.forEach(m=>m.visible=!hid.includes(m))}}
function loop(now){if(!playing||br)return;const dt=Math.min(.05,(now-last)/1000);last=now;
 if(phase===0){selT-=dt;$('banner').textContent='बंदूक चुनें: '+Math.ceil(selT);if(selT<=0)confirmGuns()}
 else if(phase===1){cdT-=dt;$('banner').textContent=Math.ceil(cdT);if(cdT<=0){phase=2;$('banner').textContent='';pods.forEach(p=>sc.remove(p));pods=[];roundT=now}}
 const fight=phase===2&&!roundOver;if(turnBody())me.yaw=yaw;
 if(fight&&!me.dead){let mx=joy.x,mz=joy.y;if(keys.KeyD)mx++;if(keys.KeyA)mx--;if(keys.KeyS)mz++;if(keys.KeyW)mz--;let L=Math.hypot(mx,mz);if(L>1){mx/=L;mz/=L}if(autoRun&&L<.1){mx=0;mz=-1;L=1}
  const sp=(me.crouch?2.6:(me.prone?1.5:(me.run||stickRun(mx,mz,L))?7.4:4.9)*spd())*(scoped?.5:1)*(me.heal>0?.5:1);move(me,(mx*Math.cos(yaw)+mz*Math.sin(yaw))*sp*dt,(-mx*Math.sin(yaw)+mz*Math.cos(yaw))*sp*dt);me.sp=L*sp;
  if((jumpReq||jumpHold||keys.Space)&&me.gr){me.vy=10;me.emote=0}if(L>.1||firing)me.emote=0;if(firing&&!me.knock)shoot()}else me.sp=0;
 jumpReq=false;phys(me,dt);
 zone(now,fight);skillTick(dt);[me,opp].forEach(p=>{if(p.heal>0){p.heal-=dt;if(p.heal<=0)p.hp=Math.min(200,p.hp+75)}if(p.reload>0){p.reload-=dt;if(p.reload<=0)fillGun(p)}if(p.hp<=0)p.dead=true});
 if(me.online){const P=team?mate:opp;if(tgt){P.pos.x+=(tgt.x-P.pos.x)*.5;P.pos.z+=(tgt.z-P.pos.z)*.5;P.y=tgt.py||0;P.yaw=tgt.y;P.hp=tgt.hp;P.sp=tgt.sp;P.crouch=!!tgt.cr;P.gun=tgt.g||0;P.recoil=tgt.f?.1:0;P.dead=P.hp<=0;if(tgt.e&&!P.emote){P.emote=tgt.e;P.et=0;if(tgt.e===1)placeFlag(P)}}
  if(team){if(isHost){if(fight)botAI(dt,now);phys(opp,dt);if(now-lastSend>50)db.ref(`matches/${mid}/bot`).set({x:opp.pos.x,z:opp.pos.z,py:opp.y,yaw:opp.yaw,hp:opp.hp,sp:opp.sp,g:opp.gun,f:opp.recoil>.05?1:0})}
   else if(botT){opp.pos.x+=(botT.x-opp.pos.x)*.5;opp.pos.z+=(botT.z-opp.pos.z)*.5;opp.y=botT.py||0;opp.yaw=botT.yaw;opp.hp=botT.hp;opp.sp=botT.sp;opp.gun=botT.g||0;opp.recoil=botT.f?.1:0;opp.dead=opp.hp<=0}}
  if(now-lastSend>50){lastSend=now;db.ref(`matches/${mid}/${uid}`).set({x:me.pos.x,z:me.pos.z,y:me.yaw,py:me.y,hp:me.hp,sp:me.sp,f:firing?1:0,e:me.emote||0,cr:me.crouch?1:0,g:me.gun})}}
 else if(fight){botAI(dt,now);phys(opp,dt)}
 if(fight&&now-roundT>600){if(team){if(opp.dead||(me.dead&&mate.dead))endRound(opp.dead)}else if(me.dead||opp.dead)endRound(!me.dead)}
 for(const a of obs.filter(o=>o.gl))if(now-a.t>(a.life||20000))breakGloo(a);
 anim(me,dt);anim(opp,dt);if(team)anim(mate,dt);flags.forEach(f=>f.children[1].rotation.y=Math.sin(now/200)*.4);
 const tf=scoped?38:70;if(Math.abs(cam.fov-tf)>.1){cam.fov+=(tf-cam.fov)*Math.min(1,dt*14);cam.updateProjectionMatrix()}
 xrayT-=dt;opp.g.xray.visible=xrayT>0;aimAssist(dt);updateCam(dt);
 radar(now);if(now>chT){chT=now+130;ray.setFromCamera({x:0,y:0},cam);const ah=ray.intersectObjects([...wallM,...(opp.dead?[]:opp.g.hit)]);$('cross').style.color=ah.length&&opp.g.hit.includes(ah[0].object)?'#ff2b2b':'#fff';} // दुश्मन पर aim = लाल
 if(me.hp<pHp-.5&&!roundOver){const e=$('hurt');e.style.opacity=.6;setTimeout(()=>e.style.opacity=0,130);sfx(250,.1,.4)}pHp=me.hp;
 updHud();R.render(sc,cam);perfTick(now);requestAnimationFrame(loop)}

// ---------- Input ----------
// ================= BATTLE ROYALE (30 खिलाड़ी) + RANK =================
// 29 ranks: badge ranks.webp में (6 x 5 grid), points BR खेलकर बढ़ते हैं
const RANKS=[['Bronze',3,0,100],['Silver',3,300,130],['Gold',3,700,170],['Platinum',4,1200,150],['Diamond',4,1800,200],['Master',4,2600,250],['Grandmaster',4,3600,350],['Pro Grandmaster',4,5000,500],['Legend',4,7000,600],['Mythic',4,9400,700],['Champion',4,12200,800],['Titan',4,15400,900],['God of War',4,19000,1000]]
 .flatMap(([n,c,from,step])=>Array.from({length:c},(_,i)=>[n+' '+['I','II','III','IV'][i],from+i*step]));
const rankIdx=(p=S.rp||0)=>{let i=0;while(RANKS[i+1]&&p>=RANKS[i+1][1])i++;return i};
const rankName=()=>RANKS[rankIdx()][0];
const badge=(i,cls='')=>{const k=i<25?i:25+((i-25)/4|0);return '<i class="rb '+cls+'" style="background-position:'+(k%6)*20+'% '+((k/6)|0)*20+'%"></i>'};
// Rank बढ़ने पर: डंडी भरती है, फिर पुराना badge पलटकर नया आता है
let rupGen=0;
async function rankAnim(from,to,cs){if(!(to>from))return;const id=++rupGen,el=$('rup'),ic=$('rupb'),bar=$('rupf'),card=$('rupc'),wait=ms=>new Promise(k=>setTimeout(k,ms));rankGift(cs,from,to);while(!$('inad').hidden)await wait(300);if(id!==rupGen)return;let i=rankIdx(from);const end=rankIdx(to);
 const frac=(p,k)=>{const n=RANKS[k+1];return n?Math.max(0,Math.min(100,(p-RANKS[k][1])*100/(n[1]-RANKS[k][1]))):100};
 const set=(w,anim)=>{bar.style.transition=anim?'width 1.1s ease-out':'none';bar.style.width=w+'%';bar.offsetWidth};
 const show=k=>{ic.innerHTML=badge(k,'big');$('rupn').textContent=RANKS[k][0]};
 $('rupt').textContent=(cs?'C.S.':'B.R.')+' Rank';$('rupp').textContent='+'+(to-from)+' RP';show(i);card.style.transition='none';card.style.transform='none';set(frac(from,i));el.hidden=false;el.onclick=()=>{rupGen++;el.hidden=true};await wait(400);
 while(i<end){if(id!==rupGen)return;set(100,true);await wait(1200);if(id!==rupGen)return;card.style.transition='transform .35s ease-in';card.style.transform='rotateY(90deg)';await wait(360);if(id!==rupGen)return;
  i++;show(i);set(0);card.style.transition='none';card.style.transform='rotateY(-90deg)';card.offsetWidth;card.style.transition='transform .45s ease-out';card.style.transform='rotateY(0deg)';$('rupt').textContent='⭐ RANK UP!';sfx(2600,.4,.4);await wait(700)}
 if(id!==rupGen)return;set(frac(to,i),true)}
function rankUI(){bigRank();{const p=S.crp||0,i=rankIdx(p);$('csb').innerHTML=badge(i);$('csk').textContent=RANKS[i][0];$('csp').textContent=p+' RP'}const i=rankIdx(),p=S.rp||0,n=RANKS[i+1];$('rkb').innerHTML=badge(i);$('rk').textContent=RANKS[i][0];
 $('rkp').textContent=n?p+' / '+n[1]+' RP':p+' RP · सबसे ऊँचा';$('rkx').style.width=(n?Math.min(100,(p-RANKS[i][1])*100/(n[1]-RANKS[i][1])):100)+'%'}
function showRanks(cs){const p=(cs?S.crp:S.rp)||0,b=modal((cs?'C.S.':'B.R.')+' Rank Progression'),i=rankIdx(p),n=RANKS[i+1];
 b.innerHTML='<div class="rkhead">'+badge(i,'big')+'<div><b>'+RANKS[i][0]+'</b><br>'+p+' Rank Points<br>'+(i+1)+' / '+RANKS.length+' rank पर पहुँचे'+(n?'<br>अगला: <b>'+n[0]+'</b>, '+(n[1]-p)+' points और':'<br>आप सबसे ऊँचे rank पर हैं')+'</div></div><div class="rkgrid">'+
  RANKS.map(([nm,need],k)=>'<div class="'+(k===i?'now':k>i?'lock':'done')+'">'+badge(k)+'<b>'+nm+'</b><small>'+(k===i?'📍 आप यहाँ':k<i?'✔ पूरा':'🔒 '+need+' RP')+'</small></div>').join('')+'</div>';
 setTimeout(()=>b.querySelector?.('.now')?.scrollIntoView({block:'center'}),50)}
const BRN=30,BRS=300,BRR=232;let br=null,brWait=false;
function seeded(str){let a=0;for(const c of str)a=(a*31+c.charCodeAt(0))|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
function hill(x,z,R,rt,hh,col){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,R,hh,48),new THREE.MeshLambertMaterial({color:col}));m.position.set(x,hh/2,z);sc.add(m);wallM.push(m);obs.push({x,z,w:0,d:0,r:0,h:hh,R,rt,cone:1,m})}
const mountH=(x,z)=>{let g=0;for(const o of obs)if(o.cone)g=Math.max(g,topAt(o,x,z));return g};
function house(x,z,w,d,col,base=0){const h=3.8+base,t=.3,s=(w-2.6)/2;[-1,1].forEach(k=>{box(x+k*(w/2-t/2),z,t,d,0,h,col,2,base);box(x-(1.3+s/2),z+k*(d/2),s,t,0,h,col,2,base);box(x+(1.3+s/2),z+k*(d/2),s,t,0,h,col,2,base)});if(!base&&d>=7){const L=d-.8,z0=z-L/2,cut=z0+L*.38,x0=x-w/2;
  box(x+.95,z,w-1.5,d+.4,0,h+.25,0x7a3b2e,3,h);box(x0+.85,(z-d/2-.2+cut)/2,2.1,cut-(z-d/2-.2),0,h+.25,0x7a3b2e,3,h);
  const sx=x0+1,a=Math.atan2(4.05,L);ramp(sx,z,1.3,L,0,4.05);for(let s=0;s<12;s++){const m=new THREE.Mesh(new THREE.BoxGeometry(1.3,.08,.22),new THREE.MeshLambertMaterial({color:0x5a3d26}));m.position.set(sx,4.05*(s+.5)/12+.09,z0+L*(s+.5)/12);sc.add(m)}}
 else box(x,z,w+.4,d+.4,0,h+.25,0x7a3b2e,3,h)}
function brLabel(t,x,z){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText(t,128,43);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),fog:false}));s.position.set(x,13,z);s.scale.set(10,2.5,1);sc.add(s)}
const MAPK=2,ANCH=[[-25,-24],[8,-52],[-54,15],[-8,48],[24,48],[20,19],[-53,-34],[31,-15],[35,3],[46,-44],[65,2]];
function shiftOf(x,z){let b=ANCH[0],d=1e9;for(const a of ANCH){const q=Math.hypot(x-a[0],z-a[1]);if(q<d){d=q;b=a}}return[b[0]*(MAPK-1),b[1]*(MAPK-1)]}
function taj(x,z){const w=16,s=(w-3.4)/2,c=0xf4f0e6,am=new THREE.MeshLambertMaterial({color:0xc9b27c});[-1,1].forEach(k=>[-1,1].forEach(j=>{box(x+j*(1.7+s/2),z+k*w/2,s,.4,0,4.2,c,1);box(x+k*w/2,z+j*(1.7+s/2),.4,s,0,4.2,c,1)}));box(x,z,w+.4,w+.4,0,4.6,0xece6d8,1,4.2);
 [[0,w/2,0],[0,-w/2,0],[w/2,0,1.57],[-w/2,0,1.57]].forEach(a=>{const t=new THREE.Mesh(new THREE.TorusGeometry(1.7,.22,8,20,Math.PI),am);t.position.set(x+a[0],2.5,z+a[1]);t.rotation.y=a[2];sc.add(t)})}
const stair=(x,z,w)=>ramp(x+w/2+1.2,z,2,7,0,4.05);
function mkCar(x,z,a,col){const g=new THREE.Group(),M=(c,m=.4)=>new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:m}),B=(w,hh,d,mt,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),mt);o.position.set(px,py,pz);g.add(o);return o};
 const body=M(col),gl=M(0x1b2a38,.7),ty=M(0x121212,.1);B(2.1,.6,4.3,body,0,.75,0);B(1.9,.65,2,gl,0,1.35,-.25);B(2,.1,2.1,body,0,1.72,-.25);B(.4,.15,.08,M(0xfff3b0),.65,.85,2.17);B(.4,.15,.08,M(0xfff3b0),-.65,.85,2.17);
 [[1,1.45],[-1,1.45],[1,-1.45],[-1,-1.45]].forEach(([s,q])=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.46,.46,.35,16),ty);w.rotation.z=Math.PI/2;w.position.set(s*1.05,.46,q);g.add(w)});
 g.position.set(x,0,z);g.rotation.y=a;g.userData.fix=1;sc.add(g);const o={x,z,w:2.2,d:4.4,r:a,h:1.7,m:g.children[0]};obs.push(o);wallM.push(o.m);br.cars.push({g,o})}
function carNear(){return br.cars.findIndex((c,i)=>Math.hypot(me.pos.x-c.g.position.x,me.pos.z-c.g.position.z)<3.6&&!Object.values(br.ents).some(e=>e.car===i))}
function useCar(){if(!br||br.drop||phase!==2||me.knock)return;
 if(br.car>=0){const c=br.cars[br.car];c.o.x=c.g.position.x;c.o.z=c.g.position.z;c.o.r=c.g.rotation.y;obs.push(c.o);wallM.push(c.o.m);br.car=-1;me.pos.x+=Math.cos(yaw)*2.2;me.pos.z-=Math.sin(yaw)*2.2;return}
 const i=carNear();if(i<0)return;const c=br.cars[i];obs.splice(obs.indexOf(c.o),1);wallM.splice(wallM.indexOf(c.o.m),1);br.car=i;me.pos.x=c.g.position.x;me.pos.z=c.g.position.z;scoped=false;$('sco').hidden=true;me.emote=0;sfx(200,.5,.5)}
function carStep(now){const b=$('carb');if(br.car>=0){const c=br.cars[br.car];if(me.sp>1){c.g.rotation.y=yaw+Math.PI;if(now>(br.eng||0)){br.eng=now+180;sfx(140,.2,.25)}for(const e of Object.values(br.ents))if(!e.dead&&foe(e)&&now>(e.ram||0)&&Math.hypot(e.pos.x-me.pos.x,e.pos.z-me.pos.z)<2.2){e.ram=now+800;if(e.bot&&brHost())brDamage(e,120)}}c.g.position.set(me.pos.x,me.y,me.pos.z);me.g.visible=false}
 b.hidden=br.car<0&&carNear()<0;b.textContent=br.car>=0?'🚪 उतरें':'🚗 गाड़ी चलाएँ'}
function brMap(){const r=seeded('psb-island'),mat=c=>new THREE.MeshLambertMaterial({color:c}),add=(geo,c,x,y,z)=>{const o=new THREE.Mesh(geo,mat(c));o.position.set(x,y,z);sc.add(o);return o};
 const disc=(R,c,x,z,y)=>{const o=add(new THREE.CircleGeometry(R*MAPK,48),c,x*MAPK,y,z*MAPK);o.rotation.x=-Math.PI/2;o.userData.fix=1;return o};
 const path=(pts,w,c,y)=>{for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1].map(v=>v*MAPK),[x,z]=pts[i].map(v=>v*MAPK),dx=x-a,dz=z-b,m=add(new THREE.BoxGeometry(w,.04,Math.hypot(dx,dz)+w*.5),c,(a+x)/2,y,(b+z)/2);m.rotation.y=Math.atan2(dx,dz);m.userData.fix=1}};
 const solid=(m,x,z,w,hh)=>{wallM.push(m);obs.push({x,z,w,d:w,r:0,h:hh,m})},tower=(x,z,rad,hh,c)=>solid(add(new THREE.CylinderGeometry(rad,rad,hh,10),c,x,hh/2,z),x,z,rad*1.8,hh);
 const dome=(x,y,z,R,c)=>add(new THREE.SphereGeometry(R,18,12),c,x,y+R*.5,z);
 sc.background=mkTex(x=>{const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#3f7fd0');g.addColorStop(.55,'#a9d0f0');g.addColorStop(1,'#eaf3fb');x.fillStyle=g;x.fillRect(0,0,128,128)});
 {const ct=mkTex(x=>{for(let i=0;i<26;i++){x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.arc(30+rnd()*68,54+rnd()*22,10+rnd()*16,0,7);x.fill()}});for(let i=0;i<22;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ct,fog:false,transparent:true,depthWrite:false}));s.position.set(rnd()*400-200,60+rnd()*25,rnd()*400-200);s.scale.set(50,28,1);sc.add(s)}}sc.fog=new THREE.Fog(0x9fc9ee,110,340);sc.add(new THREE.HemisphereLight(0xffffff,0x667755,1.05));const sun=new THREE.DirectionalLight(0xfff1d0,.7);sun.position.set(-40,50,20);sc.add(sun);
 {const o=add(new THREE.PlaneGeometry(1200,1200),0x1f6f9e,0,-.3,0);o.rotation.x=-Math.PI/2;o.userData.fix=1}disc(82,0xd8c08a,0,0,-.04);disc(77,0x5d8a43,0,0,0).material=new THREE.MeshLambertMaterial({map:GT}); // समुद्र, रेत, टापू
 path([[-14,-62],[-12,-38],[2,-25],[12,-10],[10,4],[30,16],[52,32],[68,40]],7,0x2f86b9,.03); // 3 नदी
 path([[-52,-28],[-42,-6],[-44,14],[-30,32],[-4,20],[6,-4],[-8,-34],[-36,-40],[-52,-28]],3.4,0x4a4a4d,.06);path([[-4,20],[22,32],[46,22],[50,-4],[38,-30],[42,-44]],3.4,0x4a4a4d,.07);path([[-4,20],[-9,40]],3.4,0x4a4a4d,.08);
 // 1 PSB Peak: सच की पहाड़ी, ऊपर इमारतें
 hill(-25,-24,23,14,5.5,0x6f7f4a);house(-25,-24,12,10,0x9a8f80,5.5);ramp(-25,-16.2,2.6,6,Math.PI,4.05,5.5);house(-25,-33,7,7,0xc9a46a,5.5);house(-15,-24,7,7,0x8fa6b8,5.5);[[-33,-30],[-30,-14]].forEach(p=>tower(p[0],p[1],.5,18,0xb0453a));
 // 2 ताज महल: चबूतरा, गुंबद, 4 मीनार, लाल चारदीवारी, पानी
 taj(8,-52);dome(8,4.4,-52,4.6,0xfbf8f0);[[-8,-7],[8,-7],[-8,7],[8,7]].forEach(p=>{tower(8+p[0],-52+p[1],.55,10,0xf4f0e6);dome(8+p[0],9.6,-52+p[1],.8,0xf4f0e6)});
 [[-11,-48],[27,-48]].forEach(p=>{box(p[0],p[1],.8,28,0,2.6,0xa4432f,1);dome(p[0],2.6,-60,2,0xf4f0e6)});[-3,19].forEach(x=>box(x,-34,14,.8,0,2.6,0xa4432f,1));path([[8,-45],[8,-35]],2,0x49b6d6,.09);
 // 6 लाल क़िला: दीवार, बुर्ज, दरवाज़ा
 [[-54,4,26,1.4],[-54,26,26,1.4],[-67,15,1.4,22],[-41,8,1.4,8],[-41,22,1.4,8]].forEach(a=>box(a[0],a[1],a[2],a[3],0,3.6,0xa23a28,1));[[-67,4],[-54,4],[-41,4],[-67,26],[-54,26],[-41,26],[-41,12],[-41,18]].forEach(p=>{tower(p[0],p[1],1.7,5.4,0x93321f);dome(p[0],5,p[1],1.2,0xb8503a)});house(-58,15,10,9,0xa23a28);ramp(-49,22,2.4,6,0,3.6);
 // 7 Coastal Port: container + घाट
 [[-16,44,0],[-10,50,1.57],[-2,46,.2],[-6,56,0],[4,54,1.4]].forEach((c,i)=>box(c[0],c[1],6,2.6,c[2],2.6,[0xb5452f,0x2f6f8f,0xb38b2e][i%3],1));[-16,-8,0].forEach(x=>path([[x,62],[x,86]],3,0x8b6b43,.12));
 // 8 Factory
 box(9,48,.8,26,0,2.4,0x9a958c,1);box(40,48,.8,26,0,2.4,0x9a958c,1);box(24,61,30,.8,0,2.4,0x9a958c,1);house(19,48,12,10,0x8a5a44);house(32,52,10,9,0x9aa6ad);[[16,40],[20,40]].forEach(p=>tower(p[0],p[1],1,13,0x9c3f30));[30,37].forEach(x=>{tower(x,62,.4,8,0xe0a81e);add(new THREE.BoxGeometry(.6,.6,9),0xe0a81e,x,8.2,60)});
 // 9 Training field
 disc(10,0x7f9d55,20,19,.02);for(let k=0;k<6;k++)box(14+k*2.6,15+(k%2)*8,1.4,1.4,0,1.3,0x8b6b3a,0);
 // 10 Military camp
 for(let k=0;k<6;k++){const x=-62+(k%3)*7,z=-36+((k/3)|0)*8;solid(add(new THREE.CylinderGeometry(.1,2.4,2.6,4),0x6f7350,x,1.3,z),x,z,3,2.6)}house(-47,-45,8,7,0x66753f);
 // 11 Wetlands, 12 Town
 [[26,-16],[34,-20],[40,-12],[30,-9]].forEach((p,i)=>disc(3+i%2*2,0x3d7a78,p[0],p[1],.05));[[24,-4,7,6],[35,-6,8,7],[47,-7,6,6],[24,7,6,7],[36,6,9,7],[48,6,7,6],[28,17,6,6],[40,17,7,8],[51,15,6,7]].forEach((p,i)=>{house(p[0],p[1],p[2],p[3],[0xc9b46a,0xa87c6a,0xd8d2c4,0x8fa6b8,0xb86b5a][i%5]);if(i%3===1){house(p[0]+1,p[1],Math.max(4,p[2]-4),p[3]-2,0xe0d6c0,4.05)}if(i%2)stair(p[0],p[1],p[2])});
 // 13 बर्फ़ीला इलाक़ा + पहाड़
 disc(24,0xeef5fb,46,-44,.055);hill(50,-52,16,2.5,10,0xe9f1f8);house(36,-33,8,7,0x7a5a44);house(56,-30,8,7,0x8a6248);
 // 14 Outpost
 house(64,3,7,6,0x8a7f6a);tower(69,-4,.6,8,0x6b4a2b);add(new THREE.BoxGeometry(4,.4,4),0x6b4a2b,69,8,-4);
 [['① PEAK',-25,-24],['② TAJ MAHAL',8,-52],['③ RIVER / NADI',8,-8],['④ SOUTHERN ROAD',-30,32],['⑤ CROSSROADS',-4,20],['⑥ LAL KILA',-54,15],['⑦ COASTAL PORT',-8,48],['⑧ FACTORY',24,50],['⑨ TRAINING FIELD',20,19],['⑩ MILITARY CAMP',-53,-33],['⑪ WETLANDS',31,-15],['⑫ TOWN',35,1],['⑬ SNOWY REGION',46,-42],['⑭ OUTPOST',65,2]].forEach(a=>{const[dx,dz]=shiftOf(a[1],a[2]);brLabel(a[0],a[1]+dx,a[2]+dz)});
 br.snow=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:400},()=>V(30+r()*34,r()*16,-62+r()*36))),new THREE.PointsMaterial({color:0xffffff,size:.25}));sc.add(br.snow);
 for(const o of sc.children){if(o.userData.fix||o.type==='Sprite'||!(o.position.x||o.position.z)||o===br.snow)continue;const[dx,dz]=shiftOf(o.position.x,o.position.z);o.position.x+=dx;o.position.z+=dz}
 for(const o of obs){const[dx,dz]=shiftOf(o.x,o.z);o.x+=dx;o.z+=dz}
 br.snow.position.x=46;br.snow.position.z=-44;
 [[-13,-50,1.57],[7,-17,.9],[20,9,.5]].forEach(([x,z,a])=>{const X=x*MAPK,Z=z*MAPK;box(X,Z,19,4.5,a,.35,0x8d8a84,0);[-2.2,2.2].forEach(k=>box(X+k*Math.sin(a),Z+k*Math.cos(a),19,.3,a,1.2,0x6f6a62,0))});
 [[-70,62,.4],[-48,70,1.2],[-20,46,0],[6,58,1.57],[30,66,.8],[60,58,2],[-4,16,.3],[78,30,1],[-80,-10,.2]].forEach(([x,z,a],i)=>mkCar(x,z,a,[0xb23a2e,0x2f6fb0,0xd9a21b][i%3]));
 const tr=new THREE.CylinderGeometry(.3,.4,2.4,6),lf=new THREE.ConeGeometry(1.7,3.6,7);
 for(let i=0,n=0;i<500&&n<110;i++){const a=r()*6.28,q=20+r()*125,x=Math.cos(a)*q,z=Math.sin(a)*q;if(mountH(x,z)>0||obs.some(o=>Math.hypot(o.x-x,o.z-z)<10))continue;n++;const t=add(tr,0x6b4a2b,x,1.2,z);add(lf,x>30&&z<-28?0xdfeaf2:0x2f6b35,x,3.9,z);solid(t,x,z,.7,3)}
 // loot: बंदूक, gloo, गोली, medi (Peak और Taj पर ज़्यादा)
 const spots=[[-25,-19,6],[8,-45,6],[-58,21,3],[-4,20,1],[-8,48,3],[24,44,3],[20,19,3],[-53,-33,3],[35,4,3],[46,-36,3],[64,8,2],[-30,32,2]],cols=[0xffd23f,0x4fb8ee,0x2ecc71,0xff6a1a];br.loot=[];
 spots.forEach(([px,pz,n])=>{const[ox,oz]=shiftOf(px,pz),x=px+ox,z=pz+oz;for(let i=0;i<n+2;i++){const t=Math.floor(r()*4),lx=x+r()*8-4,lz=z+r()*8-4,g=Math.floor(r()*NG),m=t?add(new THREE.BoxGeometry(.7,.45,.7),cols[t],lx,0,lz):mkGun(g);if(!t){m.scale.set(1.8,1.8,1.8);m.position.set(lx,0,lz);sc.add(m)}m.position.y=ground({pos:{x:lx,z:lz},y:mountH(lx,lz)})+.3;m.userData.loot=1;br.loot.push({m,t,g})}})}
const sideGun=()=>SIDES.includes(S.side)?S.side:10;
function sideUI(box){if(!box)return;box.innerHTML='';SIDES.forEach(i=>{const b=document.createElement('button');b.textContent=GUNS[i].n;b.className=i===sideGun()?'on':'';b.onclick=()=>{const old=sideGun();S.side=i;save();sideUI(box);if(playing&&me.guns.includes(old)){if(finite()&&i!==old){const tot=me.res[old]+me.ammo[old];me.ammo[i]=Math.min(GUNS[i].m,tot);me.res[i]=tot-me.ammo[i];me.res[old]=me.ammo[old]=0}setGuns(me.guns.map(k=>k===old?i:k));if(me.gun===old)me.gun=i;hudT=0}};box.appendChild(b)})}
function setGuns(a){me.guns=a;const gb=$('guns');gb.innerHTML='';a.forEach(i=>{const b=document.createElement('button');b.textContent=GUNS[i].n;b.dataset.g=i;b.onclick=()=>sw(i);gb.appendChild(b)})}
function takeLoot(){br.near=null;for(const l of br.loot){if(!l.m.visible||Math.abs(me.y+.3-l.m.position.y)>1.5||Math.hypot(me.pos.x-l.m.position.x,me.pos.z-l.m.position.z)>1.4)continue;if(l.t===0){br.near=l;continue}l.m.visible=false;sfx(900,.12,.4);
  if(0){}
  else if(l.t===1){me.glc+=2;toast('🧊 Gloo +2')}else if(l.t===2){me.med++;toast('➕ Medkit +1')}else{if(finite()){giveAmmo(2);toast('🔸 गोलियाँ मिलीं')}else{me.ammo=GUNS.map(x=>x.m);toast('🔸 गोलियाँ भर गईं')}hudT=0}}
 const n=EDIT?null:br.near;if(!EDIT)$('pick').hidden=!n;if(n)$('pick').textContent='🔫 '+GUNS[n.g].n+' लें'+(me.guns.filter(i=>i<NG).length>1?' (छोड़ें: '+GUNS[me.guns.filter(i=>i<NG).includes(me.gun)?me.gun:me.guns[0]].n+')':'')}
// ---------- Santa की गाड़ी से drop + parachute ----------
function startDrop(){const g=new THREE.Group(),A=(geo,c,x,y,z)=>{const o=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:c}));o.position.set(x,y,z);g.add(o);return o},B=(w,hh,d,c,x,y,z)=>A(new THREE.BoxGeometry(w,hh,d),c,x,y,z);
 B(4,1.2,7,0xc62828,0,0,0);[-2,2].forEach(k=>B(.25,.25,8,0xffc107,k,-1,0));A(new THREE.SphereGeometry(.7,12,10),0xc62828,0,1.3,2);A(new THREE.SphereGeometry(.45,10,8),0xffffff,0,2.1,2);[-1.2,1.2].forEach(k=>{B(.9,1,2,0x8d5a33,k,0,7);B(.5,.9,.5,0x8d5a33,k,.9,8)});
 g.rotation.y=Math.atan2(150,50);sc.add(g);
 const ch=new THREE.Mesh(new THREE.SphereGeometry(2,16,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:0xff9933,side:THREE.DoubleSide}));ch.position.y=3.6;ch.visible=false;me.g.add(ch);
 br.drop={g,ch,t:0,out:false};jumpReq=false;pitch=-.45;yaw=Math.atan2(-150,-50)}
function dropStep(dt){const d=br.drop;d.t+=dt;const k=Math.min(1,d.t/24),sx=-150+300*k,sz=-50+100*k;d.g.position.set(sx,36,sz);
 if(!d.out){me.pos.set(sx,0,sz);me.y=36;$('banner').textContent='⤒ दबाकर कूदें';if(jumpReq||keys.Space||k>.93)d.out=true}
 else{const open=me.y<18;d.ch.visible=open;me.y-=(open?6:15)*dt;let mx=joy.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),mz=joy.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);const sp=(open?9:14)*dt;me.pos.x+=(mx*Math.cos(yaw)+mz*Math.sin(yaw))*sp;me.pos.z+=(-mx*Math.sin(yaw)+mz*Math.cos(yaw))*sp;
  me.pos.x=Math.max(-154,Math.min(154,me.pos.x));me.pos.z=Math.max(-154,Math.min(154,me.pos.z));$('banner').textContent=open?'🪂':'';const gd=ground({pos:me.pos,y:me.y});
  if(me.y<=gd){me.y=gd;me.vy=0;me.g.remove(d.ch);sc.remove(d.g);br.drop=null;$('banner').textContent='';return true}}
 jumpReq=false;return false}
function mkLite(col,seed){const g=new THREE.Group(),r=seeded('look'+seed),R=n=>r()*n|0,MC=new Map(),M=c=>{let m=MC.get(c);if(!m)MC.set(c,m=new THREE.MeshLambertMaterial({color:c}));return m};g.hit=[];
 const A=(geo,c,x,y,z,n,p)=>{const o=new THREE.Mesh(geo,M(c));o.position.set(x,y,z);if(n){o.name=n;g.hit.push(o)}(p||g).add(o);return o},B=(w,h,d,c,x,y,z,n,p)=>A(new THREE.BoxGeometry(w,h,d),c,x,y,z,n,p),CY=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s);
 const acc=OUT[R(OUT.length)][1],pant=PANT[R(PANT.length)],hair=HCOL[R(HCOL.length)],hs=R(4),cl=R(4),skin=[0xf0c4a0,0xe0b090,0xc68e6a,0xa9714f][R(4)],dk=0x17181b,cap=new THREE.SphereGeometry(.222,14,8,0,Math.PI*2,0,Math.PI*.42);
 A(CY(.3,.23,.78),col,0,1.17,0,'body');A(new THREE.SphereGeometry(.21,14,12),skin,0,1.74,0,'head');
 // चेहरा
 [-.075,.075].forEach(x=>{B(.045,.035,.02,dk,x,1.75,.203);B(.07,.015,.02,hair,x,1.79,.2)});B(.075,.014,.02,0x8a4545,0,1.66,.195);
 // बाल: 0 छोटे, 1 spiky, 2 लंबे, 3 टोपी
 const top=A(cap,hs===3?acc:hair,0,1.755,-.012);top.rotation.x=-.22;
 if(hs===1)for(let i=0;i<7;i++){const a=i/7*Math.PI*2,c=A(new THREE.ConeGeometry(.05,.17,6),hair,Math.sin(a)*.1,1.95,Math.cos(a)*.1-.02);c.rotation.set(Math.cos(a)*.5,0,-Math.sin(a)*.5)}
 else if(hs===2){B(.38,.42,.12,hair,0,1.62,-.17);[-.2,.2].forEach(x=>B(.06,.34,.14,hair,x,1.66,-.03))}
 else if(hs===3){B(.24,.025,.16,acc,0,1.845,.22);B(.42,.1,.2,hair,0,1.7,-.14)}
 else B(.36,.16,.14,hair,0,1.78,-.13);
 // कपड़े: 0 tactical vest, 1 t-shirt, 2 jacket, 3 hoodie
 A(CY(.245,.245,.07),dk,0,.82,0);B(.09,.07,.03,0xd9a21b,0,.82,.245);
 if(cl===0){A(CY(.315,.275,.4),0x3a3d44,0,1.24,0);[-.11,.11].forEach(x=>B(.13,.14,.07,dk,x,1.14,.29));B(.4,.045,.03,acc,0,1.4,.29)}
 else if(cl===1){B(.24,.17,.02,acc,0,1.3,.283)}
 else if(cl===2){B(.14,.6,.02,0xf1f1f1,0,1.2,.265);[-.085,.085].forEach(x=>B(.035,.64,.03,acc,x,1.2,.275));A(CY(.14,.19,.09),acc,0,1.55,0)}
 else{A(new THREE.SphereGeometry(.2,10,8),col,0,1.55,-.17);B(.3,.14,.05,acc,0,1.03,.25);[-.05,.05].forEach(x=>B(.015,.2,.02,0xf1f1f1,x,1.39,.29))}
 const lg=CY(.11,.09,.82,8);g.legs=[A(lg,pant,.13,.41,0,'body'),A(lg,pant,-.13,.41,0,'body')];
 g.legs.forEach(l=>{B(.17,.11,.27,[dk,0xf1f1f1,0x7a1f1f,0x1565c0][R(4)],0,-.37,.05,0,l);B(.19,.05,.19,acc,0,.05,0,0,l)});
 B(.09,.11,.75,dk,.12,1.25,.36);const ag=CY(.07,.055,.55,8),r1=A(ag,col,.3,1.3,.14);r1.rotation.set(-1.15,0,-.3);const l1=A(ag,col,-.14,1.3,.28);l1.rotation.set(-1.25,0,.85);A(new THREE.SphereGeometry(.06,8,8),skin,.16,1.19,.38);A(new THREE.SphereGeometry(.06,8,8),skin,.08,1.2,.55);
 if(r()<.5)B(.38,.46,.2,acc,0,1.2,-.35);else{const k=B(.08,.75,.1,0x222326,0,1.25,-.31);k.rotation.z=.65}
 g.legs.forEach(mergeKids);mergeKids(g);return g}
function brEnt(id,name,col,x,z,bot){const g=mkLite(col,id+name);g.position.set(x,0,z);sc.add(g);const e={id,name,bot,g,pos:V(x,0,z),y:0,yaw:0,hp:200,dead:false,t:0,last:0,sp:0};g.hit.forEach(m=>m.userData.e=e);return e}
const brSpot=s=>{const r=seeded(s);let p;for(let i=0;i<20;i++){p={pos:{x:r()*210-105,z:r()*210-105},y:0};if(!depth(p,p.pos.x,p.pos.z)[1])break}return p.pos};

// ---------- Room: जितने online हों उतने असली, बाक़ी bot ----------
async function startBR(join){if(playing||brWait||cntId||banned)return;mmStop&&mmStop();brWait=true;brCancel=false;let room=null,mine=null;
 if(db&&linked&&navigator.onLine!==false){try{const off=(await db.ref('.info/serverTimeOffset').once('value')).val()||0,now=Date.now()+off;
   const o=join||(await db.ref('br/open').transaction(v=>(!v||v.t<now+2000||v.t>now+20000)?{id:uid+'_'+now,t:now+12000}:v)).snapshot.val();if(!join&&party&&party.role==='host')db.ref('starts/'+party.pid).set({br:o.id,t:o.t}).catch(dbe);
   const me_=mine=db.ref(`br/rooms/${o.id}/p/${uid}`);me_.onDisconnect().remove();await me_.set({n:S.name,o:S.eq,hp:200});
   for(let left=o.t-(Date.now()+off);left>0&&!brCancel;left=o.t-(Date.now()+off)){$('wait').hidden=false;$('wt').textContent='00:'+String(Math.ceil(left/1000)).padStart(2,'0');toast('खिलाड़ी जुड़ रहे हैं... '+Math.ceil(left/1000));await new Promise(k=>setTimeout(k,Math.min(1000,left)))}
   const list=(await db.ref(`br/rooms/${o.id}/p`).once('value')).val()||{};room={id:o.id,list}}catch(e){dbe(e)}}
 brWait=false;$('wait').hidden=true;if(brCancel){brCancel=false;if(mine)mine.remove().catch(dbe);return}if(!playing){if(room)beginBR(room);else preTimer(()=>beginBR(null),!party)}}
function beginBR(room){initGL();if(!R)return;playing=true;gen++;
 const main={sc,obs,wallM};sc=new THREE.Scene();obs=[];wallM=[];BND=[-156,156,-156,156,158];cam.far=450;cam.updateProjectionMatrix();br={main,ents:{},cars:[],car:-1,net:room&&db?room.id:null,kills:0,over:false,sent:0,botSent:0,zt:0};
 brMap();const seed=br.net||('solo'+Date.now());br.rs=seeded(seed);br.cx=br.rs()*80-40;br.cz=br.rs()*80-40;
 const humans=Object.keys(room?room.list:{}).filter(i=>i!==uid);humans.forEach(i=>{const p=room.list[i],s=brSpot(seed+i);br.ents[i]=brEnt(i,p.n||i,(OUT[p.o||0]||OUT[0])[0]||0x444444,s.x,s.z,false)});
 for(let i=0;i<(S.nobot&&humans.length?0:BRN-1-humans.length);i++){const s=brSpot(seed+'b'+i);br.ents['b'+i]=brEnt('b'+i,'Bot '+(i+1),[0x7a1f1f,0x1f3550,0x8a6a1c,0x4b2a6b,0x9c8a5f][i%5],s.x,s.z,true)}
 br.tn=teamN;br.round=0;br.ally=party&&br.ents[party.pid]?party.pid:null;{let need=teamN-1;if(br.ally){br.ents[br.ally].team=0;need--}let k=0,t=1;for(const e of Object.values(br.ents)){if(e.id===br.ally)continue;if(!e.bot){e.team=100+k++;continue}if(need>0){e.team=0;need--}else{e.team=t+((k++/teamN)|0)}}}if(br.ally){const k=new THREE.Mesh(new THREE.ConeGeometry(.3,.6,8),new THREE.MeshBasicMaterial({color:0x22ff66,depthTest:false}));k.position.y=2.5;k.rotation.x=Math.PI;br.ents[br.ally].g.add(k)}
 br.zm=new THREE.Mesh(new THREE.CylinderGeometry(1,1,40,64,1,true),new THREE.MeshBasicMaterial({color:0x2f6bff,transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false,fog:false}));br.zm.position.set(br.cx,20,br.cz);sc.add(br.zm);
 me.online=false;team=false;setLook(me,LK());const s=brSpot(seed+uid);me.pos.set(s.x,0,s.z);
 Object.assign(me,{hp:200,dead:false,heal:0,reload:0,emote:0,crouch:false,run:false,vy:0,y:0,fall:0,sp:0,med:4,smed:1,glc:3,ammo:GUNS.map(x=>x.m)});
 STAT={a:{d:0,n:0,h:0},b:{d:0,n:0,h:0}};yaw=Math.atan2(me.pos.x-br.cx,me.pos.z-br.cz);me.yaw=yaw;pitch=0;autoRun=false;scoped=false;xrayT=0;pHp=200;roundOver=false;flags=[];pods=[];
 closeShop();adOff();$('lobby').hidden=true;$('hud').hidden=false;$('hud').classList.add('br');$('sco').hidden=true;R.domElement.style.display='block';$('run').classList.remove('on');$('crouch').classList.remove('on');
 brListen();
 me.vest=me.helm=0;applyLayout();fit();$('gsel').hidden=true;setGuns([sideGun(),FIST]);me.gun=sideGun();me.res=GUNS.map(()=>0);me.res[me.gun]=GUNS[me.gun].m*3;me.nade=2;me.med=1;me.glc=1;phase=1;cdT=3;updHud();last=performance.now();requestAnimationFrame(brLoop)}
function brListen(){if(br.net){const k=`br/rooms/${br.net}/`;db.ref('online/'+uid).update({st:'playing'});
  db.ref(k+'p').on('value',s=>{br&&(br.P=s.val()||{})});db.ref(k+'b').on('value',s=>{br&&(br.B=s.val())});
  db.ref(k+'h/'+uid).on('child_added',s=>{const v=s.val();if(br&&v.msg){chatAdd(party&&party.pname||'साथी',String(v.msg).slice(0,40))}else if(br&&v.rv){me.knock=false;me.hp=75;me.crouch=false;toast('Revive ✔ अब ✚ से HP बढ़ाएँ')}else if(br&&!me.dead&&phase===2){me.hp-=armor(v.d,false);me.hitT=.3}s.ref.remove()});
  db.ref(k+'h/_bots').on('child_added',s=>{if(br&&brHost()){const v=s.val(),e=br.ents[v.i];if(e)brDamage(e,v.d);s.ref.remove()}})}}
function brHost(){if(!br.net)return true;const ids=Object.keys(br.P||{}).filter(i=>br.P[i].hp>0).sort();return !ids.length||ids[0]===uid}
function brDamage(e,d){if((br.cs||br.tn>1)&&!e.knock&&!e.dead&&d<5000&&e.hp-d<=0&&standing(e.team)>1){e.knock=true;e.hp=100;return}e.hp-=d;if(e.hp<=0&&!e.dead){e.hp=0;e.dead=true;e.dt=(e.dt||0)+1;e.die=performance.now();const f=$('feed');f.textContent='☠ '+e.name+' eliminated';clearTimeout(brDamage.t);brDamage.t=setTimeout(()=>f.textContent='',2500)}}
function brHit(G,p){if(br.drop||br.car>=0)return;updateCam();const alive=Object.values(br.ents).filter(e=>!e.dead&&foe(e));alive.forEach(e=>e.g.updateMatrixWorld(true));
 ray.setFromCamera({x:0,y:0},cam);const hits=ray.intersectObjects([...wallM,...alive.flatMap(e=>e.g.hit)]);let end=ray.ray.origin.clone().addScaledVector(ray.ray.direction,90);
 if(hits.length){const o=hits[0].object,e=o.userData.e;end=hits[0].point.clone();
  if(e){e.hitBy=performance.now();const hd=o.name==='head',d=gunDmg(G,hd,Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z));STAT.a.d+=d;STAT.a.n++;if(hd)STAT.a.h++;hitMark(hd,d);sfx(3500,.06,.5);if(e.hp-d<=0){br.kills++;br.csk=(br.csk||0)+1;toast('☠ '+e.name+' को मारा')}
   const k=`br/rooms/${br.net}/h/`;if(!e.bot)db&&br.net&&db.ref(k+e.id).push({d});else if(brHost())brDamage(e,d);else{db.ref(k+'_bots').push({i:e.id,d});e.hp-=d}}
  else if(o.userData.gl){const a=o.userData.gl;a.hp-=G.b;if(a.hp<=0)breakGloo(a)}}
 tracer(p.g.muzzle,end)}
function brBots(dt,now,R0){const D=dif(),all=Object.values(br.ents).filter(e=>!e.dead),grace=now-roundT<(br.cs?3000:10000),me_={pos:me.pos,get y(){return me.y},get dead(){return me.dead},get knock(){return me.knock},isMe:true};
 const eye=(a,b)=>!(a.blind>performance.now())&&los(V(a.pos.x,(a.y||0)+1.6,a.pos.z),V(b.pos.x,(b.y||0)+1.2,b.pos.z)),foeOf=(b,t)=>t!==b&&(t.isMe?0:t.team)!==b.team&&!t.dead&&!t.knock&&!(t.isMe&&sk(3));
 for(const b of all){if(!b.bot||b.knock)continue;
  if(now>(b.think||0)){b.think=now+500+rnd()*500;
   // पहले दिखने वाला सबसे पास का दुश्मन; न दिखे तो सबसे पास वाले को ढूँढने जाए
   const c=[...all,me_].filter(t=>foeOf(b,t)).map(t=>({t,d:Math.hypot(t.pos.x-b.pos.x,t.pos.z-b.pos.z)})).sort((p,q)=>p.d-q.d);let best=null;
   for(const q of c.slice(0,4))if(q.d<50&&eye(b,q.t)){best=q.t;break}
   if(!best&&now-(b.hitBy||0)<5000&&foeOf(b,me_))best=me_; // जिसने गोली मारी उसे ढूँढे
   if(!best&&c.length&&(br.cs||c[0].d<70))best=c[0].t;b.tg=best;
   if(!b.wx||rnd()<.1||Math.hypot(b.wx-b.pos.x,b.wz-b.pos.z)<2){b.wx=br.cx+(rnd()-.5)*R0;b.wz=br.cz+(rnd()-.5)*R0}if(rnd()<.6)b.dir=rnd()<.5?-1:1}
  const t=b.tg&&foeOf(b,b.tg)?b.tg:null,zd=Math.hypot(b.pos.x-br.cx,b.pos.z-br.cz),sp=D.sp*.8*dt;
  if(now>(b.vt||0)){b.vt=now+200;b.vis=!!t&&eye(b,t)}
  const mk=!t&&(b.team===0&&me.knock?{pos:me.pos,me:1}:all.find(e=>e!==b&&e.team===b.team&&e.knock));
  if(mk){const ex=mk.pos.x-b.pos.x,ez=mk.pos.z-b.pos.z,q=Math.hypot(ex,ez)||1;if(q>1.8)navMove(b,mk.pos.x,mk.pos.z,sp,dt,now);else if((b.rv=(b.rv||0)+dt)>3){b.rv=0;const o=mk.me?me:mk;o.knock=false;o.hp=75;if(mk.me)me.crouch=false}b.sp=q>1.8?D.sp:0;b.yaw=Math.atan2(-ex,-ez);continue}
  const out=zd>R0-4,td=t?Math.hypot(t.pos.x-b.pos.x,t.pos.z-b.pos.z):99;let face=null;b.sp=D.sp;
  if(!out&&t&&b.vis&&td<16){const dx=(t.pos.x-b.pos.x)/(td||1),dz=(t.pos.z-b.pos.z)/(td||1),f=td<5?-.6:td>10?.6:0,ox=b.pos.x,oz=b.pos.z;move(b,(dx*f-dz*b.dir*.6)*sp,(dz*f+dx*b.dir*.6)*sp);if(Math.hypot(b.pos.x-ox,b.pos.z-oz)<sp*.25)b.dir*=-1}
  else{const gx=out?br.cx:t?t.pos.x:b.wx,gz=out?br.cz:t?t.pos.z:b.wz;if(Math.hypot(gx-b.pos.x,gz-b.pos.z)>1.2)face=navMove(b,gx,gz,sp,dt,now);else{b.sp=0;b.think=Math.min(b.think,now+300);b.wx=0}}
  if(t&&b.vis)b.yaw=Math.atan2(-(t.pos.x-b.pos.x),-(t.pos.z-b.pos.z));else if(face)b.yaw=Math.atan2(-face[0],-face[1]);
  if(t&&b.vis&&!grace&&now-b.last>D.fi*1.3+rnd()*D.fr&&td<=35&&eye(b,t)){const from=V(b.pos.x,(b.y||0)+1.6,b.pos.z),to=V(t.pos.x,(t.y||0)+1.2,t.pos.z);b.last=now;
   const hit=!(t.isMe&&me.hid>performance.now())&&rnd()<D.hit*(t.isMe?.55:.7),dm=rnd()<.12?D.dm[1]:D.dm[0];if(t.isMe||td<25){tracer({getWorldPosition:v=>v.copy(from)},hit?to:to.clone().add(V(rnd()-.5,rnd()-.5,rnd()-.5)));{const q=Math.hypot(me.pos.x-b.pos.x,me.pos.z-b.pos.z);if(q<40)gunSfx(4,.4*(1-q/40))}}
   if(hit){if(t.isMe){const q=armor(dm,dm===D.dm[1]);me.hp-=q;me.hitT=.3;STAT.b.d+=q;STAT.b.n++;b.dmg=(b.dmg||0)+q;if(me.hp<=0&&me.hp+q>0){b.k=(b.k||0)+1;feedLine(b.name,'',S.name)}}else if(t.bot){const up=!t.dead&&!t.knock;kfBy=b;kfAt=performance.now();brDamage(t,dm+8);b.dmg=(b.dmg||0)+dm+8;if(up&&(t.dead||t.knock))b.k=(b.k||0)+1}else if(br.net)db.ref(`br/rooms/${br.net}/h/${t.id}`).push({d:dm})}}}}
function brLoop(now){if(!playing||!br)return;const dt=Math.min(.05,(now-last)/1000);last=now;
 if(phase===0){selT-=dt;if(br.cs){$('banner').textContent='';$('cst').textContent=Math.max(0,Math.ceil(selT))}else $('banner').textContent='बंदूक चुनें: '+Math.ceil(selT);if(selT<=0)confirmGuns()}
 else if(phase===1){cdT-=dt;$('banner').textContent=Math.ceil(cdT);if(cdT<=0){phase=2;$('banner').textContent='';roundT=now;if(!br.cs)startDrop()}}
 if(br.drop&&dropStep(dt))roundT=now;
 const fight=phase===2&&!br.drop&&!br.over;if(turnBody())me.yaw=yaw;
 if(fight&&!me.dead){let mx=joy.x,mz=joy.y;if(keys.KeyD)mx++;if(keys.KeyA)mx--;if(keys.KeyS)mz++;if(keys.KeyW)mz--;let L=Math.hypot(mx,mz);if(L>1){mx/=L;mz/=L}if(autoRun&&L<.1){mx=0;mz=-1;L=1}
  const sp=br.car>=0?19:(me.knock?1.2:me.crouch?2.6:(me.prone?1.5:(me.run||stickRun(mx,mz,L))?7.4:4.9)*spd())*(scoped?.5:1)*(me.heal>0?.5:1);move(me,(mx*Math.cos(yaw)+mz*Math.sin(yaw))*sp*dt,(-mx*Math.sin(yaw)+mz*Math.cos(yaw))*sp*dt);me.sp=L*sp;
  if((jumpReq||jumpHold||keys.Space)&&me.gr&&!me.knock)me.vy=10;takeLoot();if(L>.1||firing)me.emote=0;if(firing)shoot()}else me.sp=0;
 if(!br.drop){jumpReq=false;phys(me,dt)}br.snow.position.y=-(now/400%3);if(me.heal>0){me.heal-=dt;if(me.heal<=0)me.hp=Math.min(200,me.hp+75)}if(me.reload>0){me.reload-=dt;if(me.reload<=0)fillGun(me)}
 const R0=fight?(br.R||BRR)*Math.max(0,1-(now-roundT)/((br.T||BRS)*1000)):(br.R||BRR);skillTick(dt);if(br.cs||br.tn>1)csTick(dt,fight);radar(now);br.zm.scale.set(Math.max(.01,R0),1,Math.max(.01,R0));
 const host=brHost();
 if(br.net){for(const e of Object.values(br.ents)){if(!e.bot){let p=br.P&&br.P[e.id];if(p&&(p.rd||0)!==(br.round||0))p=null;if(p)e.knock=!!p.k;if(br.P&&(br.cs?p&&p.hp<=0:!p||p.hp<=0))brDamage(e,9999);else if(p&&p.x!==undefined&&!e.dead){e.pos.x+=(p.x-e.pos.x)*.4;e.pos.z+=(p.z-e.pos.z)*.4;e.yaw=p.y;e.y=p.h||0;e.hp=p.hp;e.sp=p.sp;e.car=p.c;const cc=br.cars[p.c];e.g.visible=!cc;if(cc){cc.g.position.set(e.pos.x,0,e.pos.z);cc.g.rotation.y=e.yaw+Math.PI;cc.o.x=e.pos.x;cc.o.z=e.pos.z;cc.o.r=cc.g.rotation.y}}}
    else if(!host&&br.B&&br.B.r===(br.round||0)){const v=br.B.a[+e.id.slice(1)];if(v)e.knock=!!v[4];if(v&&v.length>5){e.k=v[5];e.dt=v[6];e.dmg=v[7]}if(v&&!e.dead){e.sp=Math.hypot(v[0]-e.pos.x,v[1]-e.pos.z)>.05?4:0;e.pos.x+=(v[0]-e.pos.x)*.3;e.pos.z+=(v[1]-e.pos.z)*.3;e.yaw=v[2];if(v[3]<=0)brDamage(e,9999);else e.hp=v[3]}}}
  if(now-br.sent>100){br.sent=now;db.ref(`br/rooms/${br.net}/p/${uid}`).set({c:br.car,rd:br.round||0,k:me.knock?1:0,n:S.name,o:S.eq,x:me.pos.x,z:me.pos.z,y:me.yaw,hp:me.hp,sp:me.sp,h:me.y})}}
 if(fight&&host){brBots(dt,now,R0);if(br.net&&now-br.botSent>200){br.botSent=now;db.ref(`br/rooms/${br.net}/b`).set({r:br.round||0,a:Array.from({length:BRN},(_,i)=>{const e=br.ents['b'+i];return e?[+e.pos.x.toFixed(1),+e.pos.z.toFixed(1),+e.yaw.toFixed(2),e.hp,e.knock?1:0,e.k||0,e.dt||0,Math.round(e.dmg||0)]:[0,0,0,0,0,0,0,0]})})}}
 const out=Math.hypot(me.pos.x-br.cx,me.pos.z-br.cz)>R0;
 if(fight&&now>br.zt){br.zt=now+2000;const d=Math.round(20+10*(1-R0/BRR));if(out)me.hp-=d;if(host)Object.values(br.ents).forEach(e=>{if(e.bot&&!e.dead&&Math.hypot(e.pos.x-br.cx,e.pos.z-br.cz)>R0)brDamage(e,d)})}
 const left=fight?Math.max(0,Math.ceil((br.T||BRS)-(now-roundT)/1000)):(br.T||BRS);$('zn').textContent=(out?'⚠ Zone के बाहर! ':'🔵 Zone ')+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 anim(me,dt);for(const e of Object.values(br.ents)){if(e.bot)e.y=mountH(e.pos.x,e.pos.z);e.g.position.set(e.pos.x,e.y+(e.knock?.25:0),e.pos.z);if(!e.dead)e.g.visible=scoped||Math.hypot(e.pos.x-me.pos.x,e.pos.z-me.pos.z)<130;liteAnim(e,dt,now)}
 const tf=scoped?38:70;if(Math.abs(cam.fov-tf)>.1){cam.fov+=(tf-cam.fov)*Math.min(1,dt*14);cam.updateProjectionMatrix()}
 aimAssist(dt);updateCam(dt);carStep(now);
 if(me.dead||(me.hp<=0&&!me.knock)){const T=Object.values(br.ents).filter(e=>e.team===0&&!e.dead),m=T.find(e=>!e.knock)||T[0];if(m){me.dead=true;me.g.visible=false;cam.position.set(m.pos.x+Math.sin(m.yaw)*4,(m.y||0)+2.7,m.pos.z+Math.cos(m.yaw)*4);cam.lookAt(m.pos.x,(m.y||0)+1.4,m.pos.z);$('banner').textContent='👁 '+m.name+' का खेल'}}
 if(now>cullT){cullT=now+400;const D=liteOn()?85:170,far=o=>Math.hypot(o.position.x-me.pos.x,o.position.z-me.pos.z);if(cam.far!==D+40){cam.far=D+40;cam.updateProjectionMatrix();if(sc.fog){sc.fog.near=D*.5;sc.fog.far=D+30}}
  if(!br.cs){for(const e of Object.values(br.ents))if(!e.dead&&!(br.cars[e.car]))e.g.visible=far(e.g)<D}}if(now>chT){chT=now+130;ray.setFromCamera({x:0,y:0},cam);const ah=ray.intersectObjects([...wallM,...Object.values(br.ents).filter(e=>!e.dead&&foe(e)).flatMap(e=>e.g.hit)]);$('cross').style.color=ah.length&&ah[0].object.userData.e?'#ff2b2b':'#fff';}
 if(me.hp<pHp-.5){const h=$('hurt');h.style.opacity=.6;setTimeout(()=>h.style.opacity=0,130)}pHp=me.hp;
 updHud();const alive=Object.values(br.ents).filter(e=>!e.dead).length+(me.hp>0?1:0);$('sc').textContent=br.cs?'C.S. '+br.cs.score.join(':')+'  👥 '+standing(0)+' v '+standing(1):'B.R. · '+alive+' PLAYERS ALIVE  ☠ '+br.kills+'  🧭 '+(Math.round(-yaw*180/Math.PI)%360+360)%360+'°';R.render(sc,cam);perfTick(now);
 const foes=Object.values(br.ents).filter(e=>!e.dead&&foe(e)).length;
 if(br.cs){if(me.hp<=0&&!me.knock&&standing(0)<=1)me.dead=true;if(me.knock&&me.hp<=0){me.knock=false;me.dead=true}if(fight){if(standing(1)===0)csFinish(true);else if(standing(0)===0)csFinish(false)}}
 else if(fight&&!br.over){const up=standing(0)-(!me.dead&&!me.knock&&me.hp<=0?1:0),lost=br.tn>1?up===0:me.hp<=0;if(lost){me.knock=false;me.hp=0;brFinish(foes+1)}else if(foes===0)brFinish(1)}
 requestAnimationFrame(brLoop)}
function liteAnim(e,dt,now){const g=e.g,mv=!e.dead&&e.sp>.5,run=e.sp>5;g.rotation.order='YXZ';e.t+=dt*(run?13:9);
 g.legs.forEach((l,i)=>l.rotation.x=mv?Math.sin(e.t+i*Math.PI)*(e.knock?.25:run?.95:.6):0);
 if(e.dead){if(!e.die){g.visible=false;return}const f=Math.min(1,(now-e.die)/550),d=ease(f);g.visible=now-e.die<2200;g.rotation.set(-Math.PI/2*d,e.yaw+Math.PI,.15*d);g.position.y=e.y+.2*d;return}
 e.die=0;const lean=e.knock?1.35:mv?(run?.16:.06):0;g.rotation.set(lean,e.yaw+Math.PI,0);if(mv&&!e.knock)g.position.y+=Math.abs(Math.cos(e.t))*(run?.08:.04)}
function brFinish(place){br.over=true;me.dead=me.hp<=0;const kills=br.kills,old=rankName(),op=S.rp||0,pts=(place===1?100:place<=5?60:place<=10?35:place<=20?10:-15)+kills*10,gn=gen;S.rp=Math.max(0,(S.rp||0)+pts);S.coins+=200+kills*20;save();
 if(br.net&&me.dead)db.ref(`br/rooms/${br.net}/p/${uid}`).update({hp:0});
 $('banner').textContent=place===1?'🏆 BOOYAH!':'#'+place+' / '+BRN;
 const end=()=>{const T=br?csTable().filter(t=>t.t===0):null;toLobby();if(T){const solo=T.length===1;csReport(place===1,null,T,{br:1,pts,title:(place===1?'🏆 BOOYAH!':'Rank #'+place)+' · '+kills+' kill',lines:'Rank #<b>'+place+'</b> · Kill <b>'+kills+'</b>',again:()=>startBR()});adResult();if(rankIdx(S.rp)>rankIdx(op))rankAnim(op,S.rp,false);return}$('rep').innerHTML='<div><h2>'+(place===1?'🏆 BOOYAH!':'Rank #'+place)+'</h2><p>Kills: '+kills+' · Damage: '+STAT.a.d+'<br>Rank Points: '+(pts>=0?'+':'')+pts+' = '+S.rp+'<br>'+badge(rankIdx(),'big')+'<br><b>'+rankName()+'</b>'+(old!==rankName()?' (नया rank!)':'')+'</p>'+homeBtn+'</div>';repWire();adResult();rankAnim(op,S.rp,false)};
 if(place===1)boo(end);else setTimeout(()=>{if(gn===gen)end()},3000)}
function brCleanup(){if(br.net&&db){const k=`br/rooms/${br.net}/`;['p','b','h/'+uid,'h/_bots'].forEach(p=>db.ref(k+p).off());db.ref(k+'p/'+uid).remove()}
 $('carb').hidden=true;sc=br.main.sc;obs=br.main.obs;wallM=br.main.wallM;BND=null;br=null;$('hud').classList.remove('br')}
// ================= CLASH SQUAD: 2 बड़े maps, team, knock/revive, radar =================
let csN=2,radT=0;
let teamN=1;
const foe=e=>e.team!==0;
const standing=team=>Object.values(br.ents).filter(e=>e.team===team&&!e.dead&&!e.knock).length+(team===0&&!me.dead&&!me.knock?1:0);
function csMap(){const r=seeded('cs2'),mat=c=>new THREE.MeshLambertMaterial({color:c}),add=(geo,c,x,y,z)=>{const o=new THREE.Mesh(geo,mat(c));o.position.set(x,y,z);sc.add(o);return o},flat=(w,d,c,x,z,y)=>add(new THREE.PlaneGeometry(w,d),c,x,y,z).rotation.x=-Math.PI/2;
 const solid=(m,x,z,w,h)=>{wallM.push(m);obs.push({x,z,w,d:w,r:0,h,m})},tower=(x,z,h)=>{solid(add(new THREE.BoxGeometry(2.4,h,2.4),0x6d6f66,x,h/2,z),x,z,2.4,h);add(new THREE.BoxGeometry(3.6,1.2,3.6),0x4f4a3c,x,h+.6,z)};
 const bag=(x,z,rot)=>box(x,z,3.2,.8,rot,1.1,0xb09a6a,0),cont=(x,z,rot,c)=>box(x,z,6,2.6,rot,2.6,c,1),truck=(x,z,rot)=>{box(x,z,2.4,4.6,rot,1.5,0x4d5b3a,0);box(x,z,2.3,1.6,rot,2.4,0x3d492e,0,1.5)};
 sc.background=new THREE.Color(0xa9c7dd);sc.fog=new THREE.Fog(0xa9c7dd,70,190);sc.add(new THREE.HemisphereLight(0xffffff,0x6b6a55,1.05));const sun=new THREE.DirectionalLight(0xffefd0,.75);sun.position.set(-30,45,25);sc.add(sun);
 flat(240,240,0x6d8550,0,0,0);flat(88,88,0x8a7a58,0,0,.02);[[0,-13,52,6],[0,15,52,6],[-23,1,6,34],[23,1,6,34]].forEach(a=>flat(a[2],a[3],0x4b4c4e,a[0],a[1],.05));
 [[0,-45,90,.6],[0,45,90,.6],[-45,0,.6,90],[45,0,.6,90]].forEach(a=>box(a[0],a[1],a[2],a[3],0,3.2,0x77736a,1)); // बाड़
 // (3) बीच का industrial warehouse
 house(-8,0,12,18,0x9a958a);house(8,1,18,13,0xa59f93);[[-8,0,12.6,18.6],[8,1,18.6,13.6]].forEach(a=>box(a[0],a[1],a[2]*.5,a[3],0,5,0xb9b9b4,1,4.05));
 {hill(0,-33,17,9,3,0x77805a);house(0,-34,11,8,0xb5a488,3);tower(8,-37,12); // (1) पहाड़ी base
  hill(-30,-28,13,6,3.5,0x8a8a80);house(-30,-28,7,6,0x9a9284,3.5); // (2) bunker
  [[-10,36],[10,36]].forEach(p=>box(p[0],p[1],.9,14,0,3,0x9a958a,0));box(-6,43,7,.9,0,3,0x9a958a,0);box(6,43,7,.9,0,3,0x9a958a,0);tower(-8,31,7); // (4)
  [[30,26,0],[37,28,1.57],[31,34,.3]].forEach((c,i)=>cont(c[0],c[1],c[2],[0x2f6f9f,0xb5452f,0x3f7a4a][i]));tower(36,20,7)} // (5) container yard
 // cover: containers, sandbags, ट्रक, crates, चट्टानें
 [[-31,8,1.57,0xb5452f],[31,-6,1.57,0x2f6f8f],[-14,-22,0,0x2f6f8f],[15,-22,.3,0xb5452f],[32,-30,.8,0xb38b2e],[-33,28,.5,0x3f7a4a]].forEach(a=>cont(...a));
 [[-6,21,0],[6,23,0],[-17,8,1.57],[18,-8,1.57],[-4,-20,0],[20,24,.6],[-22,30,-.6],[26,-20,-.5],[0,-9.5,0]].forEach(a=>bag(...a));truck(-23,20,.4);truck(23,9,0);truck(16,-33,1.57);
 for(let i=0,k=0;i<200&&k<34;i++){const x=r()*80-40,z=r()*80-40;if(Math.abs(z)>27&&Math.abs(x)<9)continue;if(mountH(x,z)>0||obs.some(o=>Math.hypot(o.x-x,o.z-z)<6))continue;k++;
  if(k%3===0)solid(add(new THREE.DodecahedronGeometry(1.2),0x8b8d86,x,.6,z),x,z,1.9,1.7);else box(x,z,1.4,1.4,r()*3,1.2,0x8b6b3a,0)}
 for(let i=0;i<60;i++){const a=i/60*6.28,q=55+r()*25,x=Math.cos(a)*q,z=Math.sin(a)*q;add(new THREE.CylinderGeometry(.3,.4,2.4,6),0x6b4a2b,x,1.2,z);add(new THREE.ConeGeometry(1.8,4,7),0x2f6b35,x,4.2,z)}
 br.loot=[];br.snow={position:{}}}
function beginCS(map,room){if(playing||banned||cntId)return;map=2;if(!room&&party&&db){if(party.role!=='host')return toast('Host START दबाएगा');room='cs_'+uid+'_'+Date.now();db.ref('starts/'+party.pid).set({cs:map,n:csN,room,pid:uid}).catch(dbe)}preTimer(()=>beginCSNow(map,room),!room&&!party)}
function beginCSNow(map,room){if(playing||banned)return;mmStop&&mmStop();initGL();if(!R)return;playing=true;gen++;const main={sc,obs,wallM};sc=new THREE.Scene();obs=[];wallM=[];BND=[-44,44,-44,44,70];
 br={main,ents:{},cars:[],car:-1,net:room&&party&&db?room:null,ally:room&&party?party.pid:null,round:0,tn:csN,cs:{map,score:[0,0]},kills:0,over:false,zt:0,sent:0,cx:0,cz:0,R:66,T:120,loot:[],cash:CASH.start};me.vest=me.helm=0;csMap();
 if(br.ally){if(csN<2)csN=2;const e=brEnt(br.ally,party.pname||'Friend',0x1f7a3a,0,0,false);e.team=0;br.ents[br.ally]=e}
 for(let i=0,mine=csN-1-(br.ally?1:0);i<mine+csN;i++){const tm=i<mine?0:1,e=brEnt('b'+i,tm?'Enemy':'Team',tm?0x8a1f1f:0x1f7a3a,0,0,true);e.team=tm;br.ents['b'+i]=e}
 br.zm=new THREE.Mesh(new THREE.CylinderGeometry(1,1,30,48,1,true),new THREE.MeshBasicMaterial({color:0x2f9bff,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false}));br.zm.position.y=15;sc.add(br.zm);
 me.online=false;team=false;setLook(me,LK());STAT={a:{d:0,n:0,h:0},b:{d:0,n:0,h:0}};flags=[];pods=[];brListen();
 closeShop();adOff();$('lobby').hidden=true;$('hud').hidden=false;$('hud').classList.add('br');R.domElement.style.display='block';csRound();applyLayout();fit();last=performance.now();requestAnimationFrame(brLoop)}
function csRound(){const n={0:br.ally&&uid>br.ally?0:1,1:0};br.round++;br.B=null;br.P={};clearGloo();
 for(const e of Object.values(br.ents)){const k=n[e.team]++,x=(k-(csN-1)/2)*3,z=e.team?-27:37;Object.assign(e,{hp:200,dead:false,knock:false,rv:0,tg:null,wx:0,path:null,stk:0,die:0,vis:false,vt:0,lc:0,think:0,hitBy:0,dodgeT:0});e.pos.x=x;e.pos.z=z;e.g.visible=true}
 me.pos.set((br.ally&&uid>br.ally?1:0)*3-(csN-1)*1.5,0,37);Object.assign(me,{hp:200,dead:false,knock:false,heal:0,reload:0,vy:0,fall:0,med:2,smed:1,glc:3,y:0,ammo:GUNS.map(x=>x.m),emote:0,yaw:0});yaw=0;pitch=0;autoRun=false;scoped=false;$('sco').hidden=true;
 br.over=false;phase=0;selT=20;csKit();updHud()}
function csFinish(win){br.over=true;const s=br.cs.score,gn=gen,op=S.crp||0;s[win?0:1]++;const done=s[0]>=4||s[1]>=4;if(done){S.crp=Math.max(0,(S.crp||0)+(s[0]>=4?40:-15)+STAT.a.n);save()}
 const lost=me.dead||me.hp<=0;br.lost=lost;if(lost)br.md=(br.md||0)+1;const kr=(br.csk||0)-(br.csk0||0);br.csk0=br.csk||0;const gain=Math.round((win?CASH.win:CASH.loss)*(br.perk==='cash'?1.2:1))+kr*CASH.kill;br.cash=Math.min(CASH.max,br.cash+gain);
 $('banner').textContent='';csShowRound(win,s,done?0:gain,kr);$('cstore').hidden=true;
 setTimeout(()=>{if(gn!==gen||!br)return;$('rnd').hidden=true;if(!done)return csRound();const w=s[0]>=4,r=s.slice(),tbl=csTable();S.coins+=200;save();const end=()=>{const np=S.crp||0;toLobby();csReport(w,r,tbl);adResult();if(rankIdx(np)>rankIdx(op))rankAnim(op,np,true)};vsBanner(w,r,end)},done?3000:4500)}
// knock: -1 HP/sec; साथी 2.5 सेकंड में revive करे (+75 HP)
function revive(){const e=br&&br.near2;if(e&&!me.knock){br.rv={e,t:2.5};toast('Revive हो रहा है...')}}
function csTick(dt,fight){if(me.knock&&me.hp<=0){me.knock=false;me.dead=true;me.hp=0}if(me.knock){me.hp-=dt;me.crouch=true}for(const e of Object.values(br.ents)){if(e.knock&&!e.dead){e.hp-=dt;if(e.hp<=0)brDamage(e,9999)}}
 if(fight&&!me.knock&&!me.dead&&me.hp<=0&&standing(0)>0){me.knock=true;me.hp=100;toast('आप Knock हो गए! साथी revive करेगा')}
 br.near2=Object.values(br.ents).find(e=>e.team===0&&e.knock&&!e.dead);$('rev').hidden=!br.near2||me.knock||me.dead;
 if(br.rv){if(br.near2!==br.rv.e||me.knock)br.rv=null;else if((br.rv.t-=dt)<=0){if(!br.rv.e.bot&&br.net)db.ref(`br/rooms/${br.net}/h/${br.rv.e.id}`).push({rv:1});Object.assign(br.rv.e,{knock:false,hp:75});br.rv=null;toast('Revive ✔')}}}
function radar(now){if(now<radT)return;radT=now+200;const c=$('radar'),x=c.getContext('2d'),k=55/45,P=(p,col,s=3)=>{const X=60+(p.x-me.pos.x)*k,Y=60+(p.z-me.pos.z)*k;if(Math.hypot(X-60,Y-60)<56){x.fillStyle=col;x.fillRect(X-s,Y-s,s*2,s*2)}};
 c.width=c.height=120;x.fillStyle='rgba(0,0,0,.5)';x.beginPath();x.arc(60,60,58,0,7);x.fill();
 for(const e of br?Object.values(br.ents):[]){if(e.dead)continue;const d=Math.hypot(e.pos.x-me.pos.x,e.pos.z-me.pos.z);if(!foe(e))P(e.pos,e.knock?'#ffb300':'#3f6');else if(sk(6)||d<30||now-e.last<2000)P(e.pos,'#ff2b2b',4)}
 if(!br&&!opp.dead)P(opp.pos,'#ff2b2b',4);
 x.save();x.translate(60,60);x.rotate(-yaw);x.fillStyle='#fff';x.beginPath();x.moveTo(0,-8);x.lineTo(5,6);x.lineTo(-5,6);x.fill();x.restore()}
function pickGun(){const l=br&&br.near;if(!l||EDIT)return;const a=me.guns.filter(i=>i<NG);if(!a.includes(l.g)){if(a.length<2)a.push(l.g);else a[Math.max(0,a.indexOf(me.gun))]=l.g;setGuns([...a,sideGun(),FIST])}me.gun=l.g;me.ammo[l.g]=GUNS[l.g].m;me.reload=0;if(finite())me.res[l.g]=(me.res[l.g]||0)+GUNS[l.g].m*3;hudT=0;l.m.visible=false;br.near=null;$('pick').hidden=true;sfx(900,.12,.4)}
function bindInput(){const tap=(id,f)=>$(id).addEventListener('pointerdown',e=>{if(EDIT)return;e.preventDefault();f()});
 addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='Digit1')sw(me.guns[0]);if(e.code==='Digit2')sw(me.guns[1]);if(e.code==='Digit3')sw(me.guns[2]);if(e.code==='Digit4')sw(me.guns[3]);if(e.code==='KeyH')useMed(me);if(e.code==='KeyM')superMed(me);if(e.code==='KeyR'&&(!finite()||me.res[me.gun]>0))me.reload=1.3;if(e.code==='KeyG')gloo(me);if(e.code==='KeyZ')toggleScope();if(e.code==='Space')jumpReq=true;if(e.code==='KeyC')$('crouch').dispatchEvent(new Event('pointerdown'));if(e.code==='ShiftLeft')$('run').dispatchEvent(new Event('pointerdown'))});
 addEventListener('keyup',e=>keys[e.code]=0);
 addEventListener('click',()=>{if(playing&&!EDIT&&matchMedia('(pointer:fine)').matches)R.domElement.requestPointerLock?.()});
 addEventListener('mousemove',e=>{if(document.pointerLockElement){const k=sens();yaw-=e.movementX*.0025*k;pitch=clampP(pitch-e.movementY*.0025*k*(S.inv?-1:1))}});
 addEventListener('mousedown',e=>{if(!document.pointerLockElement)return;if(e.button===2)toggleScope();else{firing=true;shoot()}});addEventListener('mouseup',()=>firing=false);addEventListener('contextmenu',e=>e.preventDefault());
 const turn=(t,px,py)=>{const k=sens()*1.3;yaw-=(t.clientX-px)*.006*k;pitch=clampP(pitch-(t.clientY-py)*.006*k*(S.inv?-1:1))};
 const fb=$('fire');let fx,fy,sx,sy,fmv=false;fb.addEventListener('touchstart',e=>{if(EDIT)return;const t=e.changedTouches[0];fx=sx=t.clientX;fy=sy=t.clientY;fmv=false;firing=true;shoot();e.preventDefault()},{passive:false});
 fb.addEventListener('touchmove',e=>{if(EDIT)return;e.preventDefault();const t=e.changedTouches[0];if(!fmv&&Math.hypot(t.clientX-sx,t.clientY-sy)<5)return;fmv=true;turn(t,fx,fy);fx=t.clientX;fy=t.clientY},{passive:false});fb.addEventListener('touchend',()=>firing=false);fb.addEventListener('touchcancel',()=>firing=false);
 tap('jump',()=>{jumpHold=true;jumpReq=true});addEventListener('pointerup',()=>jumpHold=false);addEventListener('pointercancel',()=>jumpHold=false);tap('crouch',()=>{me.crouch=!me.crouch;if(me.crouch){me.run=false;autoRun=false}$('crouch').classList.toggle('on',me.crouch);$('run').classList.remove('on')});
 tap('run',()=>{if(scoped)return toast('भागने के लिए पहले Scope हटाएँ');me.run=!me.run;autoRun=me.run;if(me.run)me.crouch=false;$('run').classList.toggle('on',me.run);$('crouch').classList.remove('on')});
 tap('med',()=>useMed(me));tap('smed',()=>superMed(me));tap('gloo',()=>gloo(me));tap('scope',toggleScope);tap('nade',nade);tap('prone',goProne);tap('skill',useSkill);let sdx=0,sdy=0;addEventListener('pointerdown',e=>{sdx=e.clientX;sdy=e.clientY},true);$('sbtn').onclick=e=>{if(!EDIT||Math.hypot(e.clientX-sdx,e.clientY-sdy)<8)openSettings()};
 const j=$('joy'),st=$('stick');let jid=null;
 let ox=0,oy=0;const jm=t=>{const r=j.getBoundingClientRect(),dx=t.clientX-ox,dy=t.clientY-oy,l=Math.min(1,Math.hypot(dx,dy)/(r.width*.35)),a=Math.atan2(dy,dx);joy.x=Math.cos(a)*l;joy.y=Math.sin(a)*l;if(autoRun&&l>.25){autoRun=false;me.run=false;$('run').classList.remove('on')}st.style.left=35+joy.x*40+'px';st.style.top=35+joy.y*40+'px';
  // ऊपर दूर तक खींचा = भागना lock (उँगली छोड़ने पर भी भागता रहेगा)
  if(dy<-r.width*.85&&Math.abs(dx)<r.width*.5&&!scoped&&!me.knock&&!me.prone){autoRun=me.run=true;me.crouch=false;$('run').classList.add('on');$('crouch').classList.remove('on')}};
 const jend=e=>{for(const t of e.changedTouches)if(t.identifier===jid){jid=null;joy.x=joy.y=0;st.style.left=st.style.top='35px';j.style.translate=''}};
 j.addEventListener('touchstart',e=>{if(EDIT)return;const t=e.changedTouches[0];jid=t.identifier;j.style.translate='';const r=j.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;
  // floating जॉयस्टिक: जहाँ अँगूठा रखा वहीं आ जाता है
  if(S.jf!==0){const mx=t.clientX-ox,my=t.clientY-oy;ox=t.clientX;oy=t.clientY;j.style.translate=mx+'px '+my+'px'}jm(t);e.preventDefault()},{passive:false});
 j.addEventListener('touchmove',e=>{if(EDIT)return;for(const t of e.changedTouches)if(t.identifier===jid)jm(t);e.preventDefault()},{passive:false});j.addEventListener('touchend',jend);j.addEventListener('touchcancel',jend);
 let lid=null,lx,ly,l0,lt0;const lk=$('look');
 lk.addEventListener('touchstart',e=>{const t=e.changedTouches[0];lid=t.identifier;lx=l0=t.clientX;ly=t.clientY;lt0=Date.now()},{passive:true});
 lk.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===lid){if(Math.abs(t.clientX-lx)+Math.abs(t.clientY-ly)<2)return;turn(t,lx,ly);lx=t.clientX;ly=t.clientY}},{passive:true});
 lk.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===lid){lid=null;if(scoped&&Date.now()-lt0<220&&Math.abs(t.clientX-l0)<12)toggleScope()}}); // scope पर टैप = scope हटे
 const DR=['joy','emote','fire','fire2','qsw','rld','eye','bag','ping','chat','flash','smoke','mush','jump','crouch','run','med','smed','gloo','scope','sbtn','guns','nade','prone','skill','pick'];let drag=null,selId=null;$('szr').oninput=e=>{if(!selId)return;S.sz=S.sz||{};S.sz[selId]=e.target.value/100;$(selId).style.transform='scale('+S.sz[selId]+')';save()};
 const paint=()=>{DR.forEach(i=>{const e=$(i);e.style.left=e.style.top=e.style.right=e.style.bottom=e.style.transform=''});for(const[i,p]of Object.entries(S.pos||{})){const e=$(i);if(e){e.style.left=p[0];e.style.top=p[1];e.style.right=e.style.bottom='auto'}}for(const[i,z]of Object.entries(S.sz||{})){const e=$(i);if(e)e.style.transform='scale('+z+')'}pickFix()};
 let snap='';
 const endEdit=ok=>{if(!EDIT)return;if(!ok){const o=JSON.parse(snap);S.pos=o.pos;S.sz=o.sz;paint()}save();EDIT=false;drag=selId=null;$('hud').classList.remove('edit');$('ebar').hidden=$('szp').hidden=true;$('pick').hidden=true;toast(ok?'Layout सेव हो गया ✔':'बदलाव रद्द')};
 $('edit').onclick=()=>{$('set').hidden=true;if(EDIT)return endEdit(true);snap=JSON.stringify({pos:S.pos||{},sz:S.sz||{}});EDIT=true;firing=false;document.exitPointerLock?.();$('hud').classList.add('edit');$('ebar').hidden=$('szp').hidden=false;$('pick').textContent='🔫 बंदूक लें / बदलें';$('pick').hidden=false;$('szn').textContent='बटन छुएँ';toast('बटन खींचकर रखें, फिर ✔ Save')};
 $('esave').onclick=()=>endEdit(true);$('ecancel').onclick=()=>endEdit(false);
 $('rst').onclick=()=>{S.pos={};S.sz={};paint()};
 DR.forEach(i=>$(i).addEventListener('pointerdown',e=>{if(!EDIT)return;e.preventDefault();e.stopImmediatePropagation();drag=$(i);selId=i;$('szn').textContent=i;$('szr').value=Math.round(((S.sz||{})[i]||1)*100)},true));
 addEventListener('pointermove',e=>{if(!drag)return;const w=drag.offsetWidth,hh=drag.offsetHeight;drag.style.left=Math.max(0,Math.min(innerWidth-w,e.clientX-w/2))+'px';drag.style.top=Math.max(0,Math.min(innerHeight-hh,e.clientY-hh/2))+'px';drag.style.right=drag.style.bottom='auto';if(drag.id==='pick'&&!(S.sz||{}).pick)drag.style.transform='none'});
 addEventListener('pointerup',()=>{if(drag){S.pos=S.pos||{};S.pos[drag.id]=[drag.style.left,drag.style.top];save();drag=null}});
 $('exitb').onclick=()=>{if(EDIT)return;if(exitT>Date.now())return leaveMatch();exitT=Date.now()+2000;toast('मैच छोड़ने के लिए ✖ फिर दबाएँ')}}

// ---------- App install + Fullscreen ----------
const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
function installApp(){if(dp){dp.prompt();dp=null}else toast('Browser menu ⋮ → "Install app / Add to Home screen"')}
if(standalone)document.querySelectorAll('.inst').forEach(b=>b.hidden=true);
function fs(){if(document.fullscreenElement||playing)return;document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}
addEventListener('pointerdown',fs,{passive:true});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
// ================= SHOP: कपड़े, emotes, gloo skins, characters + skills =================
OUT.forEach((o,i)=>{if(i)o[3]=1500});
[['Black Ops',0x101014,0x00e5ff],['Tiger',0xd98214,0x111111],['Ocean',0x0e6e8c,0xffffff],['Cherry',0xc2185b,0xffd1e3],['Jungle',0x2f5d2a,0x8bc34a],['Snow',0xeef4fa,0x1565c0],['Lava',0x3b0d0d,0xff5722],['Royal',0x283593,0xffd700],['Mint',0x2bbf9a,0x0b3b33],['Sunset',0xff7043,0x4a148c],['Steel',0x607d8b,0xeceff1],['Neon',0x111111,0x39ff14]].forEach(o=>OUT.push([o[1],o[2],o[0],1500]));
const PNAMES=['Cargo','Denim','Khaki','Forest','Night','Grey','Maroon','Sand','Black Ops','Sky','Olive','Wine','Snow','Orange','Purple','Teal','Brown','Steel','Gold','Crimson'];
[0x0d0d0f,0x5aa9e6,0x6b7b2a,0x5c1030,0xe8eef4,0xd2691e,0x4b2a6b,0x0f766e,0x6d4c2f,0x708090,0xb8860b,0xa11d2d].forEach(c=>PANT.push(c));
GLC.length=0;const GNAMES=['Ice','Fire','Emerald','Ruby','Galaxy','Golden','Snow','Shadow','Ocean','Sakura','Toxic','Lava','Sky','Royal','Copper','Jade','Candy','Thunder','Rose','Obsidian','Dragon Fury','Azure Dragon','Angel Wings','Cyber Oni','Golden Viper','Magma Beast','Mecha Tiger','Royal Vamp','Frost Titan','Crazy Clown'];
GLC.push(0x4fb8ee,0xff6a1a,0x2ecc71,0xe74c3c,0xb86bff,0xffd23f,0xffffff,0x303040,0x1565c0,0xff8ac4,0xa6ff00,0xff3d00,0x87ceeb,0x3f51b5,0xb87333,0x00a86b,0xff4081,0xfff176,0xe91e63,0x151018,0x8e1b12,0x0f7d6c,0x9fd8ff,0x23141a,0x3a2c08,0x33201c,0xc9ced8,0x4a0a1c,0xbfe9ff,0x4a2470);
// [नाम, icon, हाथ की जगह, हाथ का झूलना, रफ़्तार, घूमना, उछलना, झुकना]
const EMOTES=[['Wave','👋',-2.8,.5,9,0,0,0],['Dance','💃',-2.2,.8,8,2,.15,0],['Clap','👏',-1.4,.3,14,0,0,0],['Salute','🫡',-2.5,0,2,0,0,0],['Spin','🌀',-1.6,0,0,7,0,0],['Jump Joy','🦘',-3,.2,10,0,.6,0],['Bow','🙇',0,0,0,0,0,.9],['Victory','✌',-3.1,.1,5,0,.1,0],['Robot','🤖',-1.5,1.5,3,0,0,0],['Zombie','🧟',-1.55,.15,4,.5,0,.3],
 ['Boxing','🥊',-1.5,.9,13,0,.05,0],['Fly','🦅',-1.8,1.2,6,0,.4,0],['Laugh','😂',-.6,.3,18,0,.08,-.25],['Cry','😭',-2.3,.1,12,0,0,.45],['Flex','💪',-2.4,.4,3,1,0,0],['Disco','🪩',-2,1.2,10,3,.2,0],['Pushup','🏋',-1.6,.2,5,0,0,1.3],['Cheer','📣',-3,.6,11,0,.25,0],['Think','🤔',-2.1,.05,2,0,0,.2],['King','👑',-.4,.1,2,1.5,0,-.15]];
const CHARS=[null,['Aarohi','💚','Healer','HP अपने-आप +3 हर सेकंड',0],['Vikram','⚡','Flash','6 सेकंड बहुत तेज़ भागो',30],['Zoya','👻','Ghost','6 सेकंड bots को नहीं दिखोगे',40],['Bheem','🛡','Tank','8 सेकंड आधा damage',40],['Meera','✚','Medic','तुरंत +80 HP',35],['Arjun','🦅','Hawk','6 सेकंड सभी दुश्मन दिखें',35],['Raka','🔫','Gunner','सारी गोलियाँ तुरंत भरें',25],['Kabir','🧊','Builder','+3 Gloo Wall',45]];
let skT=0,skCd=0,skHp=200,punchT=0;
const sk=n=>S.ch===n&&performance.now()<skT,spd=()=>sk(2)?1.6:1;
S.chars=S.chars||[];S.ch=S.ch||0;S.emo=S.emo||[];S.gown=S.gown||[0,S.gc||0];S.pown=S.pown||[0,S.pn||0];
function useSkill(){const c=S.ch,now=performance.now();if(!c)return toast('Shop में Character खरीदकर Active करें');if(c===1)return toast('Healer: अपने-आप चालू है');if(phase!==2||me.dead)return;if(now<skCd)return toast('Skill '+Math.ceil((skCd-now)/1000)+'s में तैयार');
 skCd=now+CHARS[c][4]*1000;skT=now+(c===4?8000:6000);sfx(900,.35,.5);if(c===5)me.hp=Math.min(200,me.hp+80);if(c===6)xrayT=6;if(c===7){me.ammo=GUNS.map(g=>g.m);if(finite())giveAmmo(2)}if(c===8)me.glc+=3;toast(CHARS[c][1]+' '+CHARS[c][2]+' Skill!')}
function skillTick(dt){if(phase===0){if(!(br&&br.cs))me.nade=2;skCd=0;skT=0;me.prone=false;skHp=me.hp;return}
 if(!me.dead&&me.hp>0){if(sk(4)&&me.hp<skHp)me.hp+=(skHp-me.hp)*.5;if(S.ch===1&&phase===2&&me.hp<200)me.hp=Math.min(200,me.hp+3*dt)}skHp=me.hp;
 const b=$('skill');b.textContent=S.ch?(S.ch>1&&performance.now()<skCd?Math.ceil((skCd-performance.now())/1000):CHARS[S.ch][1]):'★';$('nc').textContent=me.nade===undefined?2:me.nade}
// Punch, Grenade, लेटना
const targets=()=>br?Object.values(br.ents).filter(e=>!e.dead&&foe(e)):(opp.dead?[]:[opp]);
function hurtE(e,d){STAT.a.d+=d;STAT.a.n++;hitMark(false,d);if(!br)return dealDamage(d);const k=`br/rooms/${br.net}/h/`;if(e.hp-d<=0){br.kills++;br.csk=(br.csk||0)+1}
 if(!e.bot){if(br.net)db.ref(k+e.id).push({d})}else if(brHost())brDamage(e,d);else{db.ref(k+'_bots').push({i:e.id,d});e.hp-=d}}
function melee(G,now){if(me.dead||me.knock||me.heal>0||now-me.last<G.r)return;me.last=now;me.punchA=.4;me.emote=0;sfx(me.gun===FIST?300:1600,.12,.5);
 const t=targets().find(e=>{const x=e.pos.x-me.pos.x,z=e.pos.z-me.pos.z,d=Math.hypot(x,z);return d<G.melee&&Math.abs((e.y||0)-me.y)<2&&(d<.9||(-Math.sin(yaw)*x-Math.cos(yaw)*z)/d>.5)});if(t){t.hitBy=now;hurtE(t,G.b)}}
function nade(){if(phase!==2||me.dead||me.knock)return;if(!(me.nade>0))return toast('बम ख़त्म');me.nade--;me.yaw=yaw;$('nc').textContent=me.nade;const g=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),new THREE.MeshBasicMaterial({color:0x3f5a2a}));let x=me.pos.x,y=me.y+1.5,z=me.pos.z,vx=-Math.sin(yaw)*13,vz=-Math.cos(yaw)*13,vy=5+pitch*10,t=0,last=performance.now();const s0=sc,g0=gen;s0.add(g);
 (function f(){const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;if(g0!==gen)return s0.remove(g);const gy=ground({pos:{x,z},y});vy-=18*dt;y+=vy*dt;if(y<=gy+.15){y=gy+.15;vy*=-.4;vx*=.6;vz*=.6}x+=vx*dt;z+=vz*dt;g.position.set(x,y,z);
  if(t<1.4)return requestAnimationFrame(f);s0.remove(g);sfx(150,.6,.9);const b=new THREE.Mesh(new THREE.SphereGeometry(4,16,12),new THREE.MeshBasicMaterial({color:0xffa521,transparent:true,opacity:.45,depthWrite:false}));b.position.set(x,y,z);s0.add(b);const rg=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.5,.12,32,1,true),new THREE.MeshBasicMaterial({color:0xff5a1a,side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));rg.position.set(x,y,z);s0.add(rg);setTimeout(()=>s0.remove(b),260);setTimeout(()=>s0.remove(rg),900);bombFire(s0,g0,x,y,z);
  if(phase===2)for(const e of targets())if(Math.hypot(e.pos.x-x,e.pos.z-z)<4.5&&Math.abs((e.y||0)-y)<3)hurtE(e,120)})()}
// बम का असर 10 सेकंड: जलता घेरा, अंदर खड़े दुश्मन को हर सेकंड 20 damage
function bombFire(s0,g0,x,y,z){const fy=ground({pos:{x,z},y})+.05,F=new THREE.Group();F.position.set(x,fy,z);
 const flat=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.5,.06,32),new THREE.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:.3,depthWrite:false}));F.add(flat);const fl=[];
 for(let i=0;i<18;i++){const a=i*2.4,r=4.2*Math.sqrt((i+.5)/18),f=new THREE.Mesh(new THREE.CylinderGeometry(0,.35,1.1,7),new THREE.MeshBasicMaterial({color:i%2?0xffc021:0xff5a1a,transparent:true,opacity:.75,depthWrite:false}));f.position.set(Math.cos(a)*r,.55,Math.sin(a)*r);fl.push(f);F.add(f)}
 s0.add(F);let n=0;const id=setInterval(()=>{n++;if(g0!==gen||!playing||phase!==2||roundOver||(br&&br.over)||n>100){clearInterval(id);s0.remove(F);return}
  fl.forEach((f,i)=>{const k=.7+Math.abs(Math.sin(n*.7+i))*.7;f.scale.set(1,k,1);f.position.y=.55*k});
  if(n%10===0)for(const e of targets())if(Math.hypot(e.pos.x-x,e.pos.z-z)<4.5&&Math.abs((e.y||0)-fy)<3)hurtE(e,20)},100)}
function goProne(){me.prone=!me.prone;if(me.prone){me.crouch=me.run=false;autoRun=false;$('run').classList.remove('on');$('crouch').classList.remove('on')}$('prone').classList.toggle('on',me.prone)}
function emoteList(p,close){p.innerHTML='';const add=(t,n)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{close();emote(n)};p.appendChild(b)};add('🚩 Flag',1);add('🌸 Flower',2);S.emo.forEach(i=>add(EMOTES[i][1]+' '+EMOTES[i][0],i+3))}
$('emote').onclick=()=>{if(EDIT)return;const p=$('emp');if(!p.hidden)return p.hidden=true;emoteList(p,()=>p.hidden=true);emoteWheel(p);p.hidden=false};
function emoteMenu(){const p=$('setemo');p.innerHTML='';$('setemobox').hidden=!playing;if(!playing)return;const add=(t,n)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{$('set').hidden=true;emote(n)};p.appendChild(b)};add('🚩 Flag',1);add('🌸 Flower',2);S.emo.forEach(i=>add(EMOTES[i][1]+' '+EMOTES[i][0],i+3))}
function openSettings(){adUI();sideUI($('setside'));emoteMenu();$('set').hidden=false}
// ===== दुकान: पहले देखें, फिर खरीदें =====
let TRY=null,pvX=null,pvEt=0,pvRot=0,pvDrag=0,pvLast=0;
const prevLook=()=>{const l=Object.assign(LK(),TRY&&TRY.look);if(TRY&&TRY.look)l.w|=('o' in TRY.look?1:0)|('pn' in TRY.look?2:0);return l};
function paintPrev(){if(!ps)return;[pA,pB,pvX].forEach(c=>{if(c){dropLook(c);ps.remove(c)}});pvX=null;pvEt=0;pA=mkChar(prevLook());pA.position.x=party&&!TRY?-.6:0;ps.add(pA);pA.models.forEach((m,i)=>m.visible=i===4);holdGun(pA,4);backGun(pA,0);pB=null;
 const L=!TRY&&party&&(online[party.pid]||party.look||{o:1,hs:0,hc:3});if(L){pB=mkChar({o:L.o||0,hs:L.hs||0,hc:L.hc||0,pn:L.pn||0,cl:L.cl||0,w:L.w||0});pB.position.x=.7;ps.add(pB)}
 pc.position.set(0,1.1,3.4);pc.lookAt(0,1,0);
 if(TRY&&TRY.gloo!==undefined){pA.visible=false;const w=glooMesh(TRY.gloo),hh=gSize(TRY.gloo).h;glooLogo(w,3);w.position.set(0,hh/2,-3);pvX=new THREE.Group();pvX.add(w);ps.add(pvX);pc.position.set(0,2.6,TRY.gloo===12?10.5:9);pc.lookAt(0,hh/2+.2,0)}
 if(TRY&&TRY.skin!==undefined){pA.visible=false;const old=S.gs;S.gs=TRY.skin;const m=mkGun(4);S.gs=old;m.scale.set(1.9,1.9,1.9);m.rotation.y=Math.PI/2;pvX=new THREE.Group();pvX.add(m);pvX.position.set(0,1.1,0);ps.add(pvX)}
 if(TRY&&TRY.chute!==undefined){pvX=new THREE.Mesh(new THREE.SphereGeometry(1.5,16,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:PARA[TRY.chute][2],side:THREE.DoubleSide}));pvX.position.y=2.6;ps.add(pvX);pc.position.set(0,2,6.2);pc.lookAt(0,1.8,0)}}
function initPreview(){if(pr)return;const cv=$('prev');pr=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});pr.setPixelRatio(Math.min(window.devicePixelRatio||1,2));pr.setSize(cv.clientWidth,cv.clientHeight,false);ps=new THREE.Scene();pr.outputEncoding=THREE.sRGBEncoding;pc=new THREE.PerspectiveCamera(40,cv.clientWidth/cv.clientHeight,.1,20);ps.add(new THREE.HemisphereLight(0xffffff,0x444444,1.1));paintPrev();
 let dx=null;cv.style.touchAction='none';cv.addEventListener('pointerdown',e=>{dx=e.clientX;e.preventDefault()});addEventListener('pointermove',e=>{if(dx===null)return;pvRot+=(e.clientX-dx)*.012;dx=e.clientX;pvDrag=Date.now()});const up=()=>dx=null;addEventListener('pointerup',up);addEventListener('pointercancel',up);
 (function l(){const now=Date.now(),dt=Math.min(.05,(now-pvLast)/1000);pvLast=now;if(!$('lobby').hidden){const w=cv.clientWidth,hh=cv.clientHeight;if(w&&hh&&(w!==pw||hh!==ph)){pw=w;ph=hh;pr.setSize(w,hh,false);pc.aspect=w/hh;pc.updateProjectionMatrix()}
   const sway=now-pvDrag>5000?Math.sin(now/1500)*.35:0;if(pvDrag&&now-pvDrag>5000){pvRot*=.93}
   if(pA){pA.rotation.y=pvRot+sway;if(TRY&&TRY.emote!==undefined)prevEmote(dt)}if(pB)pB.rotation.y=-sway;if(pvX&&TRY&&TRY.chute===undefined)pvX.rotation.y=pvRot+sway;solPose(pA);solPose(pB);pr.render(ps,pc)}requestAnimationFrame(l)})()}
function prevEmote(dt){const E=EMOTES[TRY.emote],g=pA;pvEt+=dt;g.gun.visible=false;g.legR.rotation.x=g.legL.rotation.x=g.legR.knee.rotation.x=g.legL.knee.rotation.x=0;const t=pvEt%3.5;
 emotePose({et:t},g,E);g.rotation.y=pvRot+t*E[5];g.position.y=Math.abs(Math.sin(t*E[4]*.5))*E[6];g.rotation.x=E[7]||0}
function openShop(c,m){S.cat=c;SHOPM=m||'store';$('shop').classList.toggle('v2',!S.oldlob);TRY=null;pvRot=0;$('lobby').classList.add('shopping');$('shop').hidden=false;shop();paintPrev()}
function closeShop(){if($('shop').hidden)return;$('shop').hidden=true;$('lobby').classList.remove('shopping');TRY=null;paintPrev()}
function shop(){shopRaw();shopSkin()}
function shopRaw(){const w=$('items');w.innerHTML='';const c=S.cat||'out';$('shopcoins').textContent='Ⓟ '+S.coins;
 const sec=t=>{const d=document.createElement('div');d.className='sec';d.textContent=t;w.appendChild(d)};
 const btn=(t,f,cls,col)=>{const b=document.createElement('button');b.textContent=t;if(cls)b.className=cls;if(col!=null)b.style.background='#'+col.toString(16).padStart(6,'0');b.onclick=f;w.appendChild(b)};
 const pick=(t)=>{TRY=t;paintPrev();shop()};
 const item=(key,name,list,i,cost,active,use,look,col)=>{const has=list.includes(i),sel=TRY&&TRY.key===key+i;btn(name+(has?(active?' ✔':''):' Ⓟ'+cost),()=>pick(Object.assign({key:key+i,name,list,i,cost,use,active},look)),(sel?'sel ':'')+(active?'on':''),col)};
 const free=(name,set,on,col)=>btn(name,()=>{set();TRY=null;upd();paintPrev();shop()},on?'on':'',col);
 if(c==='out'){sec('कैरेक्टर मॉडल');sec(glbStat());loadGLB();free('🧔 3D Man',()=>S.gch=0,!S.gch);free('👤 Classic',()=>S.gch=1,!!S.gch);sec('बंदूक मॉडल');free('🔫 3D बंदूकें',()=>{S.ggn=0;PICS=null},!S.ggn);free('Classic',()=>{S.ggn=1;PICS=null},!!S.ggn);sec('कपड़े (दोनों कैरेक्टर पर)');free('👕 3D के मूल कपड़े',()=>S.w=0,!S.gch&&!S.w);sec('ऊपर के कपड़े');OUT.forEach((o,i)=>item('o',o[2],S.own,i,o[3],S.eq===i&&!!(S.gch||S.w&1),()=>{S.eq=i;S.w|=1},{look:{o:i}},o[0]));sec('नीचे के कपड़े');PANT.forEach((p,i)=>item('p',PNAMES[i],S.pown,i,1500,S.pn===i&&!!(S.gch||S.w&2),()=>{S.pn=i;S.w|=2},{look:{pn:i}},p));
   sec('Style (free)');CLOTH.forEach((n,i)=>free(n,()=>{S.cl=i;S.w|=4},S.cl===i&&!!(S.gch||S.w&4)));sec('बाल (सिर्फ़ Classic कैरेक्टर)');HAIRS.forEach((h,i)=>free(h,()=>S.hs=i,S.hs===i));HCOL.forEach((x,i)=>free('●●',()=>S.hc=i,S.hc===i,x))}
 else if(c==='gloo'){sec('Gloo Wall Skins');GLC.forEach((x,i)=>item('g',GNAMES[i],S.gown,i,2500,(S.gc||0)===i,()=>S.gc=i,{gloo:i,info:GSKILL[i]},x))}
 else if(c==='char'){sec('Characters (Skills)');CHARS.forEach((h,i)=>{if(i)item('h',h[1]+' '+h[0]+' · '+h[2],S.chars,i,10000,S.ch===i,()=>S.ch=i,{info:h[3]+(h[4]?' ('+h[4]+'s)':'')})})}
 else if(c==='para'){sec('Parachute');S.pcs=S.pcs||[0];PARA.forEach((p,i)=>item('a',p[0],S.pcs,i,p[1],(S.pc||0)===i,()=>S.pc=i,{chute:i},p[2]));sec('Emotes');EMOTES.forEach((e,i)=>item('e',e[1]+' '+e[0],S.emo,i,700,false,null,{emote:i}))}
 else{sec('Gun Skins');S.gss=S.gss||[0];SKINS.forEach((p,i)=>item('s',p[0],S.gss,i,p[1],(S.gs||0)===i,()=>S.gs=i,{skin:i},p[2]))}
 const bar=$('buybar');bar.innerHTML='';const t=TRY;if(!t){bar.textContent='कोई चीज़ छुएँ: बाईं तरफ़ पहले देख सकेंगे';return}
 const has=t.list.includes(t.i),info=document.createElement('span');info.textContent=t.name+(t.info?' · '+t.info:'');bar.appendChild(info);
 const b=document.createElement('button');b.id='buybtn';b.textContent=!has?'खरीदें Ⓟ'+t.cost:!t.use?'✔ आपका है':t.active?'✔ लगा है':'लगाएँ (Apply)';b.disabled=has&&(!t.use||t.active);
 b.onclick=()=>{if(!t.list.includes(t.i)){if(S.coins<t.cost)return toast('Coins कम हैं');S.coins-=t.cost;t.list.push(t.i);toast('खरीद लिया ✔')}if(t.use){t.use();t.active=true}upd();shop()};bar.appendChild(b)}
// ===== Vault / Store: बाईं तरफ़ टैब; Vault में सिर्फ़ अपनी चीज़ें =====
let SHOPM='store';const STABS=[['out','👕','FASHION'],['guns','🔫','WEAPON'],['gloo','🧊','GLOO'],['para','🕺','EMOTE'],['char','🦸','SKILL']];
function shopSkin(){const t=$('stabs');if(!t)return;$('shoptitle').textContent=SHOPM==='vault'?'VAULT':'STORE';t.innerHTML='';
 for(const[k,i,n]of STABS){const b=document.createElement('button');b.innerHTML='<i>'+i+'</i>'+n;if((S.cat||'out')===k)b.className='on';b.onclick=()=>{S.cat=k;TRY=null;shop();paintPrev();$('items').scrollTop=0};t.appendChild(b)}
 $('items').classList.toggle('vault',SHOPM==='vault');for(const b of $('items').querySelectorAll('button'))b.classList.toggle('locked',b.textContent.includes('Ⓟ'))}
// ===== Luck Spin: रोज़ एक बार free, फिर 200 Ⓟ =====
const LUCK=[['50 Ⓟ',30,'#4a5a8a',50],['100 Ⓟ',22,'#2f7fb0',100],['200 Ⓟ',15,'#1f9a7a',200],['500 Ⓟ',6,'#d99a12',500],['कपड़े',5,'#c0392b',0,'o'],['Gloo Skin',7,'#3fb6e0',0,'g'],['Emote',8,'#8e44ad',0,'e'],['Gun Skin',4,'#e0662a',0,'s'],['Parachute',3,'#2e8b46',0,'a']],SPIN=200;
let lrot=0,lbusy=false;const today=()=>new Date().toDateString(),freeSpin=()=>S.spinDay!==today();
function drawWheel(){const x=$('wheel').getContext('2d');let a=-Math.PI/2;x.clearRect(0,0,600,600);for(const[n,w,col]of LUCK){const b=a+w/100*Math.PI*2;x.beginPath();x.moveTo(300,300);x.arc(300,300,292,a,b);x.closePath();x.fillStyle=col;x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke();
  x.save();x.translate(300,300);x.rotate((a+b)/2);x.fillStyle='#fff';x.font='bold '+(w<5?18:26)+'px sans-serif';x.textAlign='right';x.textBaseline='middle';x.fillText(n,278,0);x.restore();a=b}
 x.beginPath();x.arc(300,300,54,0,7);x.fillStyle='#ffc21f';x.fill();x.fillStyle='#222';x.font='bold 34px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PSB',300,300)}
function luckUI(){$('lcoins').textContent='Ⓟ '+S.coins;$('lbtn').textContent=lbusy?'घूम रहा है...':!luckTab&&freeSpin()?'SPIN (आज का FREE)':'SPIN Ⓟ'+LTABS[luckTab][1];$('lbtn').disabled=lbusy}
function openLuck(){$('luck').hidden=false;drawWheel();$('lodds').innerHTML=LUCK.map(p=>'<div><i style="background:'+p[2]+'"></i>'+p[0]+'<b>'+p[1]+'%</b></div>').join('');if(!lbusy)$('lres').textContent='';luckUI()}
function closeLuck(){$('luck').hidden=true}
// इनाम तुरंत जमा होता है, इसलिए बीच में बंद करने पर भी नहीं खोता
function givePrize(p){if(p[3]){S.coins+=p[3];return p[3]+' P-Coins'}const G=GIFT[p[4]],names=G[2](),k=G[0];S[k]=S[k]||(p[4]==='e'?[]:[0]);
 const left=names.map((n,i)=>i).filter(i=>(i||p[4]==='e')&&names[i]&&!S[k].includes(i));if(!left.length){S.coins+=300;return '300 P-Coins ('+p[0]+' सब आपके पास हैं)'}
 const i=left[Math.floor(rnd()*left.length)];S[k].push(i);return G[3]+': '+names[i]}
function spin(){if(lbusy)return;if(!luckTab&&freeSpin())S.spinDay=today();else{const c=LTABS[luckTab][1];if(S.coins<c)return toast('Coins कम हैं');S.coins-=c}
 let r=rnd()*100,n=0,from=0;while(n<LUCK.length-1&&r>=from+LUCK[n][1]){from+=LUCK[n][1];n++}
 const got=givePrize(LUCK[n]),mid=(from+LUCK[n][1]*(.2+rnd()*.6))/100*360;lbusy=true;upd();luckUI();$('lres').textContent='';
 lrot=Math.ceil(lrot/360)*360+360*5+(360-mid);$('wheel').style.transform='rotate('+lrot+'deg)';
 setTimeout(()=>{lbusy=false;luckUI();$('lres').textContent='🎉 मिला: '+got;sfx(3200,.3,.5)},3700)}
// ===== लॉबी में character के दाईं तरफ़ बड़ा rank =====
function bigRank(){const cs=S.showRank==='cs',p=(cs?S.crp:S.rp)||0,i=rankIdx(p);$('bigrank').innerHTML=badge(i,'big')+'<b>'+RANKS[i][0]+'</b><small>'+p+' RP · Season '+((cs?S.scs:S.sbr)||1)+'</small><span><em class="'+(cs?'':'on')+'">B.R.</em><em class="'+(cs?'on':'')+'">C.S.</em></span>'}
function flipRank(){S.showRank=S.showRank==='cs'?'br':'cs';save();bigRank()}
// ===== ADS =====
// MONETAG: Monetag dashboard से मिली चीज़ें नीचे की '' के बीच डालें।
//   link = Direct Link का पूरा address (https://...)
//   zone = Vignette Banner tag का data-zone नंबर,  src = उसी tag का .js वाला address
// इनमें से कुछ भी भरा होगा तो Adsterra के सारे ads अपने-आप बंद हो जाएँगे। सब खाली = पहले जैसे Adsterra।
const MT={link:'',zone:'',src:''};
const mtOn=()=>!!(MT.link||(MT.zone&&MT.src));
const noSlot=()=>mtOn()&&!MT.link; // Monetag में बैनर size नहीं होता, इसलिए slot में सिर्फ़ Direct Link का card
// गेम की website Adsterra में "Add website" करके नए codes लें और यहाँ बदलें (अभी teacher app वाले हैं)
const AD={banner:'bb590076f5633ff07d0ff33fe5b3ae4b',big:'4754dd1a282721a1979ab9139c7a35da',host:'https://bauval.org/22/',smartlink:'https://araplhn.org/4/acb43fd8720e1a807ea43ae0d7f3ee5d',
 sameOrigin:true}; // false करने पर ad code गेम के data से दूर रहता है, पर तब Adsterra के ad अक्सर खाली रहते हैं
const noAds=()=>!!(S.noAds||S.admNoAds);
const noMatchAds=()=>noAds()||!!S.admNoM,noLobbyAds=()=>noAds()||!!S.admNoL; // admin: मैच और लॉबी के ads अलग-अलग
function adBanner(box,key=AD.banner,w=320,h=50){if(!box||noAds()||navigator.onLine===false||noSlot())return;box.innerHTML='';
 if(mtOn()){const a=document.createElement('a');a.className='mtad';a.href=MT.link;a.target='_blank';a.rel='noopener sponsored';a.textContent='📢 Sponsored · देखें ▶';a.style.width=w+'px';a.style.height=h+'px';box.appendChild(a);return a}
 const f=document.createElement('iframe');
 f.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms'+(AD.sameOrigin?' allow-same-origin':''));
 f.width=w;f.height=h;f.scrolling='no';f.title='Advertisement';
 f.srcdoc='<html><body style="margin:0;overflow:hidden"><script>atOptions='+JSON.stringify({key,format:'iframe',height:h,width:w,params:{}})+';<\/script><script data-cfasync="false" src="'+AD.host+key+'"><\/script></body></html>';box.appendChild(f);return f}
const adLobby=(fresh)=>{const b=$('adlobby');if(b&&!noLobbyAds()&&(fresh||!b.firstChild))adBanner(b)};
// मैच ख़त्म होते ही फुल स्क्रीन ad (728x90), दिखने के 3 सेकंड बाद अपने-आप बंद
function endAd(){if(noSlot()||noMatchAds()||navigator.onLine===false)return;const box=$('inadbox'),el=$('inad');let left=3,started=false;el.hidden=false;clearInterval(endAd.id);clearTimeout(endAd.wait);
 const k=Math.min(1,(innerWidth-8)/728);box.style.width=728*k+'px';box.style.height=90*k+'px';
 const f=adBanner(box,AD.big,728,90);f.style.transform='scale('+k+')';f.style.transformOrigin='top left';f.style.maxWidth='none';
 const tick=()=>$('inadt').textContent=left+' सेकंड में बंद होगा';tick();
 const start=()=>{if(started||f.parentNode!==box)return;started=true;clearTimeout(endAd.wait);endAd.id=setInterval(()=>{left--;tick();if(left<=0){clearInterval(endAd.id);el.hidden=true;box.innerHTML='';adLobby(true)}},1000)};
 f.onload=start;endAd.wait=setTimeout(start,3000)} // ad धीरे आए तो भी ज़्यादा से ज़्यादा 3 सेकंड इंतज़ार
// मैच के दौरान ऊपर बैनर (सेटिंग से चालू): score/timer उसके बगल में रहता है
function matchAd(){const on=playing&&!!S.madS&&!noMatchAds()&&navigator.onLine!==false,b=$('madb');$('hud').classList.toggle('ad',on);b.hidden=!on;if(!on){$('madbox').innerHTML='';$('tb').style.transform='';return}if(!$('madbox').firstChild)adBanner($('madbox'));fitAd()}
function fitAd(){if(!$('hud').classList.contains('ad'))return;const W=$('hud').clientWidth||innerWidth,H=$('hud').clientHeight||innerHeight,x=H*.39+4,avail=W*.805-x-8,tw=$('tb').offsetWidth||260,k=Math.max(.55,Math.min(1,avail/(328+tw)));
 $('madb').style.left=x+'px';$('madb').style.transform='scale('+k+')';$('tb').style.transform='scale('+k+')';$('tb').style.left=(x+328*k+4)+'px'}
const adOff=()=>{$('adlobby').innerHTML='';document.querySelectorAll('.adres').forEach(x=>x.remove())};
function adResult(){if(noMatchAds())return;const r=$('rep');r.querySelector('.adres')?.remove();const d=document.createElement('div');d.className='adslot adres';r.appendChild(d);adBanner(d)}
// कोड डालकर इस खिलाड़ी के ads हमेशा के लिए बंद
function vignette(){if(!MT.zone||!MT.src||noAds()||noLobbyAds()||playing||vignette.done||navigator.onLine===false)return;vignette.done=1;const s=document.createElement('script');s.dataset.zone=MT.zone;s.src=MT.src;document.body.appendChild(s)}
if(mtOn()){const a=$('spon');if(MT.link)a.href=MT.link;else a.remove()}
setTimeout(vignette,8000);
function adUI(){const off=noAds();$('madl').hidden=noMatchAds();$('madc').checked=!!S.madS;if($('spon'))$('spon').hidden=noLobbyAds();$('adcode').hidden=off;$('adoff').hidden=!off;$('adc').value=''}
function adBack(){S.noAds=false;save();adUI();if(!noAds()&&!playing)adLobby();toast(noAds()?'Admin ने ads बंद रखे हैं':'Ads चालू हो गए')}
function adCode(){const v=$('adc').value.trim();if([...v].reduce((a,ch)=>(a*31+ch.charCodeAt(0))|0,7)!==-898174329){$('adc').value='';return toast('गलत कोड')}S.noAds=true;save();adOff();adUI();toast('Ads बंद हो गए ✔')}
if(noLobbyAds()&&$('spon'))$('spon').hidden=true;
// एक ही रंग के छोटे टुकड़े जोड़कर एक बनाना: GPU को कम काम
function mergeKids(par){const by=new Map();for(const o of par.children){if(!o.isMesh||o.name||o.children.length)continue;let l=by.get(o.material);if(!l)by.set(o.material,l=[]);l.push(o)}
 for(const[mt,l]of by){if(l.length<2)continue;const P=[],N=[];for(const o of l){o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrix);const p=q.attributes.position.array,n=q.attributes.normal.array;for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i])}par.remove(o)}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));par.add(new THREE.Mesh(ge,mt))}}
// ===== Gloo skins: हर नाम का अपना डिज़ाइन और अपना काम =====
const GSKILL=['पास के दुश्मन धीमे','पास के दुश्मन जलते हैं (8/s)','आपका HP भरता है (+6/s)','सबसे कड़ी लाल दीवार (700 HP)','45 सेकंड तक टिकती है','पास रहें तो गोलियाँ भरती रहें',
 'ज़्यादा चौड़ी दीवार','पास रहें तो Bots का निशाना चूके','दुश्मन को दूर धकेलती है','आपकी team का HP भरता है (+4/s)','दूर तक ज़हर (5/s)','बहुत पास वाले को लावा (18/s)',
 'बहुत ऊँची दीवार','बड़ी शाही दीवार (700 HP)','पास आने वाले को एक बार 40 का झटका','HP +3/s और दुश्मन धीमे','पास रहें तो आप तेज़ भागें','बिजली: दुश्मन को झटके से रोके','काँटे (12/s) और दुश्मन धीमे','सबसे मज़बूत (1200 HP)',
 'Dragon की आग (10/s)','बिजली से दुश्मन रुके','आपकी team का HP भरता है (+5/s)','पास वाले पर तलवार (15/s)','साँप का ज़हर (7/s)','लावा (20/s)','पास रहें तो आप तेज़ भागें','दुश्मन का HP चूसकर आपको देता है','दुश्मन बहुत धीमे (800 HP)','दुश्मन को दूर धकेलता है'];
const gSize=i=>({len:i===6||i===13?1.95:1.5,h:i===12?4.6:i===13?3.6:3}),gHP=i=>({3:700,13:700,19:1200,28:800}[i]||400),gLife=i=>i===4?45000:20000;
// हर gloo का अपना रंग, पैटर्न, ऊपर का आकार और बीच का निशान: [रंग1, रंग2, रंग3, पैटर्न, ऊपर का आकार, निशान]
const GTEX=[['#e8fbff','#2f8fd0','#ffffff','shard','spike','❄️'],['#ffd23f','#b51e00','#ff7a00','flame','tongue','🔥'],['#38e08a','#04502a','#b8ffd6','hex','flat','💚'],['#ff4a4a','#4a0004','#ffb0b0','facet','jag','♦️'],
 ['#3b1c8c','#07031a','#d79bff','galaxy','round','🪐'],['#ffe35a','#8a5a00','#fff6c0','coins','battlement','💰'],['#ffffff','#9fc4e8','#ffffff','snow','dome','⛄'],['#3a3350','#050409','#9b5cff','smoke','wave','👻'],
 ['#35c6ff','#06306e','#eaffff','wave','wave','🌊'],['#ffe3ef','#ff6fae','#ffffff','petal','dome','🌸'],['#c8ff2e','#1f4700','#efffb0','bubble','drip','☠️'],['#4a2a22','#160806','#ff6a00','lava','jag','🌋'],
 ['#bfe8ff','#3d8fe0','#ffffff','cloud','round','☁️'],['#6a2fb5','#22063f','#ffd54f','royal','battlement','🦁'],['#e59a5c','#5a2c10','#ffd9b0','plates','flat','⚙️'],['#27d69a','#014a35','#d0ffe8','bamboo','steps','🎋'],
 ['#ff5c9d','#ffffff','#40c4ff','candy','dome','🍭'],['#4c5272','#12142a','#ffee33','bolt','jag','⚡'],['#b0104a','#24000e','#ff86b0','rose','wave','🌹'],['#2a2140','#000000','#8d6bff','crystal','spike','🔮'],
 ['#c62800','#2a0500','#ffb020','scale','jag',''],['#0fb89a','#022c30','#a0fff0','circuit','spike',''],['#f4fbff','#6db8ff','#ffd54f','feather','dome',''],['#2a1a22','#08040a','#ff1f3d','neon','crown',''],
 ['#c99a10','#2a1c00','#35ff70','snake','wave',''],['#5a2a18','#140404','#ffcc20','magma','drip',''],['#ff9a1a','#7a3000','#111111','tiger','steps',''],['#5a0a2c','#10000a','#ff3a60','bats','crown',''],
 ['#cfefff','#2a6aa8','#ffffff','frost','spike',''],['#6a30a0','#140828','#22e0d0','harlequin','tongue','']];
const GTC=[];
function gArt(i){const[c1,c2,c3,pat,top,ic]=GTEX[i],W=384,H=256,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');let seed=i*97+13;const r=()=>(seed=(seed*48271)%2147483647)/2147483647;
 const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,c1);gr.addColorStop(1,c2);x.fillStyle=gr;x.fillRect(0,0,W,H);x.strokeStyle=x.fillStyle=c3;x.lineJoin=x.lineCap='round';
 const poly=(p,fill=true)=>{x.beginPath();p.forEach((q,k)=>x[k?'lineTo':'moveTo'](q[0],q[1]));if(fill){x.closePath();x.fill()}else x.stroke()},dot=(a,b,rr)=>{x.beginPath();x.arc(a,b,rr,0,7);x.fill()},line=(p,w,col=c3)=>{x.strokeStyle=col;x.lineWidth=w;poly(p,false)},each=(n,f)=>{for(let k=0;k<n;k++)f(k)},grid=(dx,dy,f)=>{for(let y=0,j=0;y<H+dy;y+=dy,j++)for(let a=-dx;a<W+dx;a+=dx)f(a+(j%2)*dx/2,y,j)};
 const P={shard:()=>each(26,k=>{const a=r()*W,b=r()*H,l=20+r()*55;x.globalAlpha=.25+r()*.55;poly([[a,b-l],[a+l*.22,b],[a,b+l*.4],[a-l*.22,b]])}),
  flame:()=>[[c3,190],['#ffd23f',130],['#fff5b0',70]].forEach(([col,hh])=>{x.fillStyle=col;each(9,k=>{const a=k*48+r()*14,t=H-hh*(.6+r()*.6);x.beginPath();x.moveTo(a-30,H);x.bezierCurveTo(a-34,H-50,a+14,t+55,a-4,t);x.bezierCurveTo(a+32,t+50,a+36,H-40,a+30,H);x.fill()})}),
  hex:()=>grid(46,40,(a,b)=>{x.lineWidth=4;poly([0,1,2,3,4,5,6].map(k=>[a+24*Math.cos(k*1.047+.524),b+24*Math.sin(k*1.047+.524)]),false)}),
  facet:()=>grid(64,56,(a,b)=>{x.globalAlpha=.12+r()*.4;poly([[a,b-28],[a+32,b],[a,b+28]]);x.globalAlpha=1;line([[a,b-28],[a+32,b],[a,b+28],[a-32,b],[a,b-28]],2)}),
  galaxy:()=>{each(3,k=>{const a=60+r()*260,b=40+r()*170,q=x.createRadialGradient(a,b,0,a,b,90);q.addColorStop(0,['#ff4fd8aa','#4fa8ffaa','#a05bffaa'][k]);q.addColorStop(1,'#0000');x.fillStyle=q;x.fillRect(0,0,W,H)});x.fillStyle='#fff';each(150,()=>dot(r()*W,r()*H,r()*r()*3.4))},
  coins:()=>grid(56,48,(a,b)=>{x.fillStyle=c3;dot(a,b,21);x.fillStyle='#e8a800';dot(a,b,15);x.fillStyle=c3;x.font='bold 20px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('₹',a,b+1)}),
  snow:()=>{x.fillStyle='#fff';each(70,()=>dot(r()*W,r()*H,2+r()*4));each(12,()=>{const a=r()*W,b=r()*H,l=10+r()*14;each(3,k=>{const q=k*1.047,dx=Math.cos(q)*l,dy=Math.sin(q)*l;line([[a-dx,b-dy],[a+dx,b+dy]],3,'#fff')})});each(10,k=>dot(k*42,H,34))},
  smoke:()=>each(40,()=>{const a=r()*W,b=r()*H,q=x.createRadialGradient(a,b,0,a,b,25+r()*35);q.addColorStop(0,c3+'77');q.addColorStop(1,c3+'00');x.fillStyle=q;x.fillRect(0,0,W,H)}),
  wave:()=>each(7,k=>{const y=30+k*36;x.lineWidth=k%2?5:10;x.beginPath();for(let a=0;a<=W;a+=8)x[a?'lineTo':'moveTo'](a,y+Math.sin(a/30+k)*13);x.stroke();for(let a=20+(k%2)*40;a<W;a+=96)dot(a,y-16,4)}),
  petal:()=>grid(72,62,(a,b)=>{x.fillStyle=r()<.5?'#fff':'#ff3f8e';each(5,k=>{const q=k*1.2566;x.beginPath();x.ellipse(a+Math.cos(q)*13,b+Math.sin(q)*13,12,8,q,0,7);x.fill()});x.fillStyle='#ffd400';dot(a,b,6)}),
  bubble:()=>each(48,()=>{const a=r()*W,b=r()*H,rr=5+r()*24;x.lineWidth=4;x.beginPath();x.arc(a,b,rr,0,7);x.stroke();x.globalAlpha=.3;dot(a,b,rr);x.globalAlpha=1;x.fillStyle='#fff';dot(a-rr*.35,b-rr*.35,rr*.18);x.fillStyle=c3}),
  lava:()=>{x.shadowColor='#ffae00';x.shadowBlur=14;each(12,()=>{let a=r()*W,b=r()*H;const p=[[a,b]];each(5,()=>p.push([a+=r()*70-35,b+=r()*50-20]));line(p,6)});x.shadowBlur=0},
  cloud:()=>{x.fillStyle='#fff';each(11,()=>{const a=r()*W,b=20+r()*H;[[0,0,26],[24,6,19],[-25,8,18],[6,-13,20]].forEach(q=>dot(a+q[0],b+q[1],q[2]))})},
  royal:()=>{grid(48,48,(a,b)=>{line([[a,b-24],[a+24,b],[a,b+24],[a-24,b],[a,b-24]],3);x.fillStyle=c3;dot(a,b,5)});x.fillStyle=c3;x.fillRect(0,H-26,W,12);x.fillRect(0,48,W,9)},
  plates:()=>grid(96,64,(a,b)=>{x.lineWidth=5;x.strokeStyle='#3a1a08';x.strokeRect(a-48,b,96,64);x.fillStyle=c3;[[-38,10],[38,10],[-38,54],[38,54]].forEach(q=>dot(a+q[0],b+q[1],5))}),
  bamboo:()=>each(9,k=>{const a=k*44+16;x.fillStyle=k%2?'#1fbf86':'#8ff0b0';x.fillRect(a-15,0,30,H);x.fillStyle='#013a28';for(let y=(k*23)%60;y<H;y+=62)x.fillRect(a-18,y,36,7);x.fillStyle=c3;poly([[a+10,(k*51)%H],[a+38,(k*51)%H-16],[a+22,(k*51)%H+4]])}),
  candy:()=>{for(let a=-H,k=0;a<W;a+=34,k++){x.fillStyle=['#ffffff','#ff2d6f','#ffee33','#40c4ff'][k%4];poly([[a,H],[a+22,H],[a+22+H,0],[a+H,0]])}},
  bolt:()=>{x.shadowColor='#fff200';x.shadowBlur=12;each(7,k=>{let a=25+k*55;const p=[[a,0]];for(let y=36;y<=H;y+=36)p.push([a+=r()*52-26,y]);line(p,k%2?4:9)});x.shadowBlur=0},
  rose:()=>{grid(84,72,(a,b)=>{x.strokeStyle='#1f7a2f';x.lineWidth=5;poly([[a,b],[a+18,b+50]],false);x.strokeStyle=c3;x.lineWidth=4;each(4,k=>{x.beginPath();x.arc(a,b,6+k*5,k*1.7,k*1.7+4.4);x.stroke()});x.fillStyle='#2fa84a';poly([[a+10,b+28],[a+32,b+22],[a+18,b+40]])})},
  crystal:()=>each(17,k=>{const a=k*24+r()*10,hh=50+r()*150,w=16+r()*16;x.fillStyle=k%2?'#1a1030':'#120a22';poly([[a-w,H],[a-w*.5,H-hh],[a,H-hh-28],[a+w*.5,H-hh],[a+w,H]]);line([[a,H-hh-28],[a,H]],3)}),
  scale:()=>grid(40,26,(a,b)=>{x.fillStyle=r()<.5?'#8a1500':'#d63a08';dot(a,b,23);x.strokeStyle=c3;x.lineWidth=3;x.beginPath();x.arc(a,b,23,.2,2.94);x.stroke()}),
  circuit:()=>each(34,()=>{let a=Math.round(r()*16)*24,b=Math.round(r()*11)*24;const p=[[a,b]];each(3,k=>p.push(k%2?[a,b+=(r()<.5?-1:1)*48]:[a+=(r()<.5?-1:1)*48,b]));line(p,4);x.fillStyle=c3;dot(a,b,7)}),
  feather:()=>[-1,1].forEach(k=>each(9,n=>{x.save();x.translate(W/2+k*28,40+n*22);x.rotate(k*(-.35+n*.05));x.fillStyle=n%2?'#8fd0ff':'#ffffff';x.strokeStyle=c2;x.lineWidth=2;x.beginPath();x.ellipse(k*(80-n*5),0,88-n*5,12,0,0,7);x.fill();x.stroke();x.restore()})),
  neon:()=>{x.shadowColor=c3;x.shadowBlur=14;each(6,k=>[-1,1].forEach(s=>line([[W/2+s*(20+k*30),0],[W/2+s*(50+k*30),90],[W/2+s*(14+k*30),150],[W/2+s*(44+k*30),H]],k%2?3:7)));x.shadowBlur=0},
  snake:()=>{grid(34,24,(a,b)=>line([[a,b-12],[a+17,b],[a,b+12],[a-17,b],[a,b-12]],2,'#5a3c00'));each(3,k=>{x.lineWidth=20;x.strokeStyle=k%2?'#0d6b2a':c3;x.beginPath();for(let a=0;a<=W;a+=8)x[a?'lineTo':'moveTo'](a,55+k*75+Math.sin(a/38+k*2)*30);x.stroke()})},
  magma:()=>{x.fillStyle=c3;x.fillRect(0,0,W,H);grid(70,58,(a,b)=>{x.fillStyle=r()<.5?'#2c1510':'#3d2018';poly([0,1,2,3,4,5].map(k=>[a+(25+r()*9)*Math.cos(k*1.047),b+(22+r()*8)*Math.sin(k*1.047)]))});},
  tiger:()=>{x.fillStyle=c3;each(10,k=>{const y=14+k*27;[0,1].forEach(s=>poly([[s?W:0,y-12],[s?W-70-r()*90:70+r()*90,y+r()*18],[s?W:0,y+12]]));poly([[110+r()*150,y-8],[170+r()*120,y+4],[120+r()*100,y+10]])})},
  bats:()=>grid(96,66,(a,b)=>{x.fillStyle=c3;poly([[a,b-4],[a+6,b-13],[a+9,b-3],[a+40,b-12],[a+32,b+2],[a+24,b],[a+17,b+9],[a+9,b+3],[a,b+14],[a-9,b+3],[a-17,b+9],[a-24,b],[a-32,b+2],[a-40,b-12],[a-9,b-3],[a-6,b-13]])}),
  frost:()=>{const br_=(a,b,q,l,d)=>{const e=a+Math.cos(q)*l,f=b+Math.sin(q)*l;line([[a,b],[e,f]],d+1,'#fff');if(d>0)[-.8,0,.8].forEach(z=>br_(e,f,q+z,l*.62,d-1))};each(7,k=>br_(k*64,k%2?0:H,k%2?1.57:-1.57,56,2))},
  harlequin:()=>grid(60,68,(a,b,j)=>{x.fillStyle=['#e02050','#22c8b8','#ffd23f','#8a40d0'][(j+Math.round((a+60)/60))%4];poly([[a,b-34],[a+30,b],[a,b+34],[a-30,b]])})};
 x.save();P[pat]();x.restore();
 if(ic){x.fillStyle='rgba(0,0,0,.5)';x.beginPath();x.arc(W/2,H*.47,62,0,7);x.fill();x.lineWidth=7;x.strokeStyle='#fff';x.stroke();x.font='76px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(ic,W/2,H*.48)}
 const sh=x.createLinearGradient(0,0,W,H);[[0,'#fff0'],[.3,'#fff0'],[.4,'#ffffff55'],[.5,'#fff0'],[1,'#fff0']].forEach(q=>sh.addColorStop(q[0],q[1]));x.fillStyle=sh;x.fillRect(0,0,W,H); // तिरछी चमक
 const vg=x.createLinearGradient(0,H*.6,0,H);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#0007');x.fillStyle=vg;x.fillRect(0,0,W,H); // नीचे गहराई
 x.lineWidth=18;x.strokeStyle=c3;x.strokeRect(0,0,W,H);x.lineWidth=5;x.strokeStyle='#0008';x.strokeRect(12,12,W-24,H-24);x.lineWidth=3;x.strokeStyle='#fff9';x.strokeRect(17,17,W-34,H-34); // उभरा फ़्रेम
 // ऊपर का आकार (बाकी हिस्सा काट देना)
 const T=38,edge={spike:a=>a%48<24?T*(1-(a%48)/24):T*((a%48)/24-1),tongue:a=>T*Math.abs(Math.sin(a/26)),battlement:a=>(a%64<32?0:T*.8),dome:a=>T*1.3*Math.pow((a-W/2)/(W/2),2),round:a=>T*.6*(1-Math.abs(Math.sin(a/20))),wave:a=>T*.45*(1+Math.sin(a/24)),
  jag:a=>[0,30,10,38,4,26,14,34][Math.floor(a/24)%8],steps:a=>Math.min(3,Math.floor(Math.abs(a-W/2)/48))*13,drip:a=>a%56<30?0:T*Math.sin((a%56-30)/26*3.14),crown:a=>{const q=(a%96)/96;return T*Math.min(1,Math.abs(q-.5)*2.6)},flat:()=>0}[top];
 x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(0,0);for(let a=0;a<=W;a+=2)x.lineTo(a,edge(a));x.lineTo(W,0);x.closePath();x.fill();x.globalCompositeOperation='source-over';
 if(top!=='flat'){x.lineWidth=6;x.strokeStyle=c3;x.beginPath();for(let a=0;a<=W;a+=2)x[a?'lineTo':'moveTo'](a,edge(a)+3);x.stroke()}
 return cv}
function gTex(i){if(!GTC[i]){const t=new THREE.CanvasTexture(gArt(i));t.encoding=THREE.sRGBEncoding;t.anisotropy=4;GTC[i]=t}return GTC[i]}
function glooMesh(i){const col=GLC[i],{len,h}=gSize(i),R0=3,T=.32; // T = आधी मोटाई
 const look={0:[.78,.1,.05,0x2a7fb8],1:[1,.1,.6,0x7a1c00],2:[.9,.2,.25,0x063d1e],3:[.95,.3,.1,0x4a0608],4:[.95,.2,.3,0x12062e],5:[1,.9,.25,0x4a3500],7:[.6,0,.9,0],11:[1,0,.9,0x1a0500],14:[1,.85,.35,0x1a0c00],17:[.9,.2,.4,0x6b5a00],19:[1,.95,.05,0],22:[.85,.2,.2,0x2a6fb0],23:[1,.6,.35,0],24:[1,.85,.3,0x1c1200],26:[1,.8,.3,0],28:[.8,.2,.1,0x2a6fb0]}[i]||[.95,.1,.5,0];
 const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:o.r??.4,metalness:o.m??.1,emissive:o.e??0,flatShading:true,transparent:o.o!==undefined,opacity:o.o??1});
 const skin=gTex(i),face=new THREE.MeshStandardMaterial({color:0xffffff,map:skin,emissive:0x666666,emissiveMap:skin,side:THREE.DoubleSide,alphaTest:.4,metalness:.05,roughness:.6}),shell=r=>new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24,1,true,-len/2,len),face),m=shell(R0+T);m.add(shell(R0-T));let fat=false;
 // हिस्सा जोड़ना: t = चाप पर कोण, y = ज़मीन से ऊँचाई, d = सतह से बाहर/अंदर
 const put=(geo,mt,t,y,d=0,s=[1,1,1],rz=0,rx=0)=>{if(fat){if(d)d+=Math.sign(d)*(T-.12);else s=[s[0],s[1],geo===box?s[2]+2*T:s[2]+T]} // सजावट मोटी दीवार के बाहर दिखे
  const o=new THREE.Mesh(geo,mt);o.position.set((R0+d)*Math.sin(t),y-h/2,(R0+d)*Math.cos(t));o.rotation.set(rx,t,rz);o.scale.set(...s);m.add(o);return o};
 const at=k=>-len/2+len*((k%1+1)%1),both=(f)=>[.14,-.14].forEach(f),row=(n,f)=>{for(let k=0;k<n;k++)f(at((k+.5)/n),k)};
 const ball=new THREE.SphereGeometry(1,8,6),box=new THREE.BoxGeometry(1,1,1),cone=new THREE.ConeGeometry(1,1,6),gem=new THREE.OctahedronGeometry(1),rock=new THREE.DodecahedronGeometry(1),ring=new THREE.TorusGeometry(1,.16,6,16),half=new THREE.TorusGeometry(1,.2,6,12,Math.PI),cyl=new THREE.CylinderGeometry(1,1,1,10);
 const flower=(t,y,d,c,cc,s)=>{for(let p=0;p<5;p++){const a=p*Math.PI*.4;put(ball,c,t+Math.cos(a)*s*.33,y+Math.sin(a)*s,d,[s*.75,s*.75,s*.25])}put(ball,cc,t,y,d*1.4,[s*.55,s*.55,s*.4])};
 glooFrame(i,{M,put,box,gem,ball,h,len,R0,T});fat=true;
 if(i===0){const a=M(0xdff6ff,{o:.9,e:0x225577,r:.1}),b=M(0x8fdcff,{o:.85,e:0x114466});row(9,(t,k)=>{put(cone,a,t,h-.1+(k%3)*.12,0,[.2,.9+(k%2)*.4,.2]);put(cone,b,t,h-.55,0,[.12,.7,.12],Math.PI)});row(5,(t,k)=>put(gem,a,t,.45+(k%2)*.3,0,[.38,.65,.38],(k-2)*.2))}
 else if(i===1){const a=M(0xffb300,{e:0xff6a00}),b=M(0xffee55,{e:0xffc400}),c=M(0xff3b00,{e:0xcc2200});row(10,(t,k)=>{put(cone,c,t,h+.2+(k%3)*.18,0,[.3,.9+(k%3)*.3,.3]);put(cone,a,t,.55,0,[.3,1.1+(k%2)*.4,.3]);if(k%2)both(d=>put(cone,b,t,1.5+(k%3)*.25,d,[.18,.55,.12]))})}
 else if(i===2||i===3){const a=M(col,{m:.5,r:.1,e:i===2?0x0a5c2c:0x6e0a10}),b=M(i===2?0xc9ffe0:0xffc2c7,{m:.4,r:.05,e:i===2?0x2a8c55:0x99333b});row(4,(t,k)=>both(d=>put(gem,a,t,1+(k%2)*.8,d,i===2?[.4,.7,.2]:[.5,.5,.22])));row(8,(t,k)=>put(gem,b,t,h+.05,0,[.2,.3+(k%2)*.15,.2]));if(i===3)row(5,t=>both(d=>put(gem,b,t,.35,d,[.18,.18,.14])))}
 else if(i===4){const w=M(0xffffff,{e:0xffffff}),p=M(0xd08bff,{e:0x9b4dff});row(34,(t,k)=>both(d=>put(ball,k%3?w:p,t+(k%5)*.02,.2+((k*7)%17)/17*(h-.4),d*.3,[.05,.05,.05])));both(d=>{put(ring,p,0,h/2,d,[.85,.35,.5],.4);put(ball,M(0x6a2cff,{e:0x3a10aa}),0,h/2,d,[.35,.35,.15])})}
 else if(i===5){const g=M(0xffd23f,{m:.9,r:.2,e:0x6b4a00}),r=M(0xd81b60,{e:0x5a0020});row(8,t=>put(box,g,t,h/2,0,[.09,h,.2]));[.15,h-.12].forEach(y=>row(12,t=>put(box,g,t,y,0,[.42,.18,.24])));row(7,(t,k)=>{put(cone,g,t,h+.35+(k%2)*.15,0,[.17,.6,.17]);put(ball,r,t,h+.72+(k%2)*.15,0,[.08,.08,.08])})}
 else if(i===6){const s=M(0xffffff,{r:.9,e:0x444a55}),n=M(0xff8a00),k_=M(0x222222);row(12,(t,k)=>put(ball,s,t,.3,0,[.45,.34,.4]));row(14,(t,k)=>put(ball,s,t,h,0,[.3,.18+(k%2)*.1,.3]));[-.55,.55].forEach(t=>both(d=>{put(ball,s,t,.75,d*2,[.42,.42,.3]);put(ball,s,t,1.35,d*2,[.3,.3,.24]);put(cone,n,t,1.35,d*4,[.07,.32,.07],0,d>0?1.57:-1.57);[-.04,.04].forEach(u=>put(ball,k_,t+u,1.45,d*3.6,[.04,.04,.04]))}))}
 else if(i===7){const s=M(0x07060a,{o:.55}),e=M(0xb06bff,{e:0x8a2be2});row(10,(t,k)=>put(ball,s,t,.4+(k%4)*.75,(k%2?.2:-.2),[.62,.55,.45]));both(d=>[-.09,.09].forEach(u=>put(ball,e,u,1.95,d*2.6,[.14,.07,.07])))}
 else if(i===8){const a=M(0x42a5f5,{e:0x0d47a1,r:.15}),f=M(0xeaf7ff,{e:0x335566});[.55,1.4,2.25].forEach((y,j)=>row(5,(t,k)=>{put(half,a,t+(j%2)*.1,y,0,[.34,.34,1]);put(ball,f,t+(j%2)*.1+.1,y+.32,0,[.09,.09,.1])}));row(12,t=>put(ball,f,t,h,0,[.2,.14,.2]))}
 else if(i===9){const p=M(0xffb7d5,{e:0x7a2a4a}),y_=M(0xffe066,{e:0x7a5a00}),br=M(0x5d3a2a);put(box,br,-.25,1.3,0,[.16,2.6,.16],-.35);put(box,br,.3,1.6,0,[.13,2,.13],.6);[[-.55,2.3],[-.1,2.75],[.45,2.35],[.15,1.4],[-.45,1],[.55,.8],[0,.45]].forEach(([t,y])=>both(d=>flower(t*len/1.5,y,d,p,y_,.23)))}
 else if(i===10){const a=M(0xa6ff00,{e:0x4a8a00,o:.85}),d_=M(0x1d3300);row(18,(t,k)=>put(ball,a,t,.2+((k*5)%11)/11*h,(k%2?.14:-.14),Array(3).fill(.14+(k%3)*.09)));row(12,(t,k)=>put(cyl,a,t,h-.25-(k%3)*.12,0,[.09,.5+(k%3)*.25,.09]));both(d=>{put(ball,d_,0,1.6,d,[.42,.4,.14]);put(box,d_,0,1.2,d,[.38,.3,.12]);[-.055,.055].forEach(u=>put(ball,a,u,1.65,d*2.1,[.1,.11,.05]))})}
 else if(i===11){const rk=M(0x3a2622,{r:1}),lv=M(0xff5a00,{e:0xff3d00}),hot=M(0xffd000,{e:0xff9100});row(9,(t,k)=>{put(rock,rk,t,.3+(k%2)*.15,0,[.36,.36,.34]);put(rock,rk,t,h-.1,0,[.3,.25+(k%3)*.1,.3])});row(5,(t,k)=>{put(box,lv,t,1.75,0,[.11,1.1,.16],.6);put(box,lv,t+.08,1,0,[.1,.9,.16],-.7)});row(11,t=>put(ball,hot,t,.06,0,[.3,.1,.55]))}
 else if(i===12){const c=M(0xffffff,{e:0x8899aa}),sun=M(0xffd54f,{e:0xffab00});[[-.45,1.1],[.35,2.3],[-.2,3.4],[.5,.6]].forEach(([t,y])=>[[0,0,.38],[.11,.02,.3],[-.11,-.03,.27],[.03,.2,.28]].forEach(([u,v,s])=>put(ball,c,t+u,y+v,0,[s,s*.75,.3])));both(d=>put(ball,sun,0,h-.55,d,[.38,.38,.12]));row(9,t=>put(cone,c,t,h+.2,0,[.16,.45,.16]))}
 else if(i===13){const g=M(0xffcf40,{m:.9,r:.2,e:0x5a3d00}),p=M(0x7b1fa2,{e:0x2e0a45});[-len/2,len/2].forEach(t=>{put(cyl,g,t,h/2,0,[.2,h,.2]);put(ball,g,t,h+.25,0,[.3,.3,.3])});row(14,t=>put(box,g,t,h-.1,0,[.42,.2,.28]));both(d=>{put(box,p,0,h/2,d*.8,[1,1.9,.1]);put(box,g,0,h/2-.1,d*1.3,[.66,.24,.08]);[-.1,0,.1].forEach((u,k)=>put(cone,g,u,h/2+.3+(k===1?.1:0),d*1.3,[.13,.5+(k===1?.2:0),.05]))})}
 else if(i===14){const pl=M(0xd48a4c,{m:.85,r:.3,e:0x2a1200}),rv=M(0x5a3318,{m:.9,r:.3}),sp=M(0xbff4ff,{e:0x4fd8ff});row(4,(t,k)=>[.55,1.5,2.45].forEach((y,j)=>{put(box,pl,t,y,0,[1,.82,.16]);[-.11,.11].forEach(u=>[-.3,.3].forEach(v=>both(d=>put(ball,rv,t+u,y+v,d*.8,[.06,.06,.06]))))}));row(6,(t,k)=>{put(cyl,rv,t,h+.2,0,[.04,.5,.04]);put(ball,sp,t,h+.5,0,[.11,.11,.11])})}
 else if(i===15){const j=M(0x00c07a,{m:.3,r:.15,e:0x00442b}),k_=M(0xb9f6ca,{e:0x1b6b40}),lf=M(0x2e7d32);row(9,(t,n)=>{put(cyl,j,t,h/2+(n%3)*.14,0,[.17,h+(n%3)*.28,.17]);[.8,1.7,2.6].forEach(y=>put(cyl,k_,t,y+(n%2)*.2,0,[.21,.09,.21]));put(cone,lf,t+.06,h+.2,0,[.09,.6,.05],-1)})}
 else if(i===16){const w=M(0xffffff,{e:0x555555}),r=M(0xff2d6f,{e:0x660022}),cs=[0x40c4ff,0xffea00,0x69f0ae,0xff4081].map(c=>M(c,{e:0x222222}));row(9,(t,k)=>k%2||put(box,w,t,h/2,0,[.2,h,.18]));row(8,(t,k)=>put(ball,cs[k%4],t,h+.15,0,[.24,.24,.24]));[-.4,0,.4].forEach((t,k)=>both(d=>{put(box,w,t,.75,d*1.2,[.06,1.2,.06]);put(ball,r,t,1.65,d*1.2,[.4,.4,.12]);put(ring,w,t,1.65,d*2,[.25,.25,.3])}))}
 else if(i===17){const y=M(0xfff176,{e:0xffe000}),cl=M(0x6b7088,{r:1});row(10,t=>put(ball,cl,t,h+.05,0,[.36,.26,.32]));[-.45,0,.45].forEach(t=>both(d=>{put(box,y,t+.04,2.25,d,[.17,.95,.08],-.6);put(box,y,t,1.75,d,[.5,.14,.08],.15);put(box,y,t-.03,1.15,d,[.15,1.05,.08],-.6)}))}
 else if(i===18){const rs=M(0xe91e63,{e:0x5a0022}),in_=M(0xff80ab,{e:0x66203a}),st=M(0x2e6b2e),th=M(0xd7ccc8);[-.5,-.15,.2,.55].forEach((t,k)=>{put(cyl,st,t,h/2,0,[.07,h,.07],(k%2?.12:-.12));[.6,1.2,1.9].forEach((y,j)=>both(d=>put(cone,th,t+.05,y,d*.7,[.07,.3,.07],j%2?1.2:-1.2)))});[[-.55,2.55],[-.1,1.7],[.35,2.6],[.5,1],[-.35,.7],[.1,.5]].forEach(([t,y])=>both(d=>{put(ring,rs,t,y,d,[.3,.3,.5]);put(ball,rs,t,y,d,[.24,.24,.12]);put(ball,in_,t,y,d*1.7,[.11,.11,.08])}))}
 else if(i===19){const o=M(0x0b0912,{m:.95,r:.05}),e=M(0x7c4dff,{e:0x4a148c});row(8,(t,k)=>{put(gem,o,t,h+.25+(k%3)*.15,0,[.26,.85,.26],(k%2?.2:-.2));put(gem,o,t,.5,0,[.45,.65,.36])});row(4,(t,k)=>both(d=>put(box,e,t,1.7,d*.6,[.04,1.3,.04],k%2?.5:-.5)))}
 if(i>=20)bigSkin(i,{m,M,put,both,row,ball,box,cone,gem,rock,ring,half,cyl,h,len});
 mergeKids(m);return m}
// हर gloo का मज़बूत ढाँचा: नीचे चबूतरा, ऊपर पट्टी, दोनों सिरों पर खंभे और चमकती लाइनें
function glooFrame(i,{M,put,box,gem,ball,h,len,R0,T}){const[c1,c2,c3]=GTEX[i],dark=M(new THREE.Color(c2).multiplyScalar(.6),{m:.55,r:.35}),trim=M(c1,{m:.6,r:.28}),glow=M(c3,{r:.2,e:new THREE.Color(c3).multiplyScalar(.7)}),
 cap=h*.8,n=12,w=R0*len/n*1.12,W=2*T;
 for(let k=0;k<n;k++){const t=-len/2+len*(k+.5)/n;
  put(box,dark,t,.17,0,[w,.34,W+.24]);put(box,glow,t,.37,0,[w,.06,W+.2]); // चबूतरा
  put(box,trim,t,cap,0,[w,.18,W+.12]);put(box,glow,t,cap+.12,0,[w,.06,W*.45])} // ऊपर की पट्टी
 [-len/2,len/2].forEach(t=>{put(box,dark,t,cap/2,0,[.3,cap,W+.2]);put(box,trim,t,cap+.1,0,[.4,.22,W+.3]);put(gem,glow,t,cap+.48,0,[.2,.32,.2]);
  [T+.12,-T-.12].forEach(d=>{put(box,glow,t,cap/2,d,[.06,cap*.72,.04]);[.62,cap-.28].forEach(y=>put(ball,trim,t,y,d,[.09,.09,.07]))})})}
// बीच में बड़ा चेहरा/निशान, दोनों तरफ़; मोटाई बाकी दीवारों जितनी
function bigSkin(i,T){const{m,M,put,both,row,ball,box,cone,gem,rock,ring,half,cyl,h,len}=T,lr=f=>[-1,1].forEach(f);
 // चेहरा चौड़ाई-ऊँचाई में बड़ा, गहराई (मोटाई) वही
 const face=f=>{const n=m.children.length,K=1.35,c=1.75-h/2;both(d=>f(d,Math.sign(d)));m.children.slice(n).forEach(o=>{o.position.x*=K;o.position.y=c+(o.position.y-c)*K;o.scale.x*=K;o.scale.y*=K})};
 // z = सतह से दूरी (s = किस तरफ़)
 const eyes=(d,s,c,y,gap,sz=.09)=>lr(k=>put(ball,c,k*gap,y,d+s*.3,[sz,sz*.7,sz*.6]));
 const horns=(d,c,y,t,tilt,sz=1)=>lr(k=>put(cone,c,k*t,y,d,[.13*sz,.85*sz,.13*sz],-k*tilt));
 if(i===20||i===21){const a=i===20?M(0xffc53d,{m:.7,r:.3,e:0x7a3c00}):M(0x3fe0c0,{m:.5,r:.3,e:0x0a5a4a}),b=M(0xffd766,{m:.8,r:.25,e:0x4a3000}),f=i===20?M(0xff5a1a,{e:0xd83000}):M(0x8fffe8,{e:0x2ad8b0}),w=M(0xffffff,{e:0x666666});
  face((d,s)=>{put(ball,a,0,1.75,d,[.62,.62,.34]);put(ball,a,0,1.35,d+s*.2,[.42,.3,.36]);put(box,f,0,1.12,d+s*.34,[.4,.1,.2]);lr(k=>{put(cone,w,k*.05,1.2,d+s*.45,[.04,.2,.04],Math.PI);put(cone,b,k*.19,1.75,d,[.11,.7,.11],-k*1.3);put(ball,a,k*.07,1.48,d+s*.5,[.07,.07,.07])});horns(d,b,2.45,.13,.55);eyes(d,s,w,1.87,.085,.11)});
  lr(k=>{for(let j=0;j<5;j++)put(cone,f,k*(len/2-.08),.35+j*.55,0,[.22-j*.012,.75,.22],-k*.5);face((d,s)=>[0,1,2].forEach(j=>put(cone,b,k*(.55-j*.07),.72,d+s*.05,[.05,.35,.05],Math.PI-(j-1)*.5)))});row(9,(t,n)=>put(i===20?cone:gem,i===20?a:f,t,h+.18,0,[.17,.35+(n%2)*.2,.17]))}
 else if(i===22){const w=M(0xf4fbff,{e:0x5a7a99}),b=M(0x7fd4ff,{e:0x1f6fae}),au=M(0xffd54f,{m:.8,e:0x7a5a00});face((d,s)=>{lr(k=>{for(let j=0;j<6;j++){put(box,j%2?b:w,k*(.12+j*.055),2.1-j*.19+j*j*.012,d+s*(.06-j*.006),[.95-j*.09,.17,.08],k*(.55-j*.11))}});put(gem,au,0,1.65,d+s*.14,[.2,.5,.14]);put(ball,b,0,1.7,d+s*.26,[.1,.14,.08])});put(ring,au,0,h+.4,0,[.55,.55,.55],0,1.45);row(11,t=>put(ball,w,t,.22,0,[.4,.25,.34]))}
 else if(i===23){const bk=M(0x1a1418,{m:.7,r:.35}),rd=M(0xff1f3d,{e:0xd00020}),iv=M(0xe8e0d0);face((d,s)=>{put(gem,bk,0,1.6,d,[.75,.95,.4]);put(box,bk,0,1.95,d+s*.18,[.9,.2,.2]);eyes(d,s,rd,1.75,.08,.11);put(box,rd,0,1.2,d+s*.28,[.5,.08,.12]);lr(k=>{put(cone,iv,k*.06,1.28,d+s*.35,[.05,.26,.05]);put(cone,rd,k*.16,2.5,d+s*.1,[.13,.85,.13],-k*.45);put(box,rd,k*.5,1.35,d+s*.16,[.09,2,.07],k*.62);put(box,bk,k*.66,.55,d+s*.18,[.14,.55,.12],k*.62)})});row(8,(t,n)=>{put(box,bk,t,h+.12,0,[.34,.28+(n%2)*.22,.24]);put(box,rd,t,h-.04,0,[.42,.06,.3])})}
 else if(i===24){const au=M(0xf2b91a,{m:.9,r:.22,e:0x5a3c00}),dk=M(0x8a6400,{m:.8,r:.3}),gr=M(0x2dff6a,{e:0x12c040}),dm=M(0xffffff,{m:.3,r:.05,e:0x88aacc});
  face((d,s)=>{put(ball,au,0,1.95,d,[.72,.62,.2]);put(ball,au,0,1.98,d+s*.2,[.36,.4,.26]);put(box,dk,0,1.72,d+s*.42,[.3,.06,.14]);put(box,gr,0,1.55,d+s*.45,[.05,.3,.04]);eyes(d,s,gr,2.08,.055,.09);for(let j=0;j<4;j++)put(ball,j%2?dk:au,0,1.45-j*.24,d+s*.1,[.26,.17,.2]);[[.55,1,1],[.4,.55,.75]].forEach(([y,sc_,q])=>put(ring,au,0,y,d+s*.12,[.55*sc_+.1,.24*sc_+.08,.9*q],0,0))});
  [[-.6,.7],[-.45,2.3],[.5,2.4],[.62,1],[-.3,1.4],[.35,1.7]].forEach(([t,y])=>both(d=>put(gem,dm,t,y,d*.8,[.11,.15,.07])));row(10,t=>put(box,au,t,h,0,[.42,.16,.24]))}
 else if(i===25){const rk=M(0x3b2a27,{r:1}),lv=M(0xff6a00,{e:0xff4000}),hot=M(0xffd23f,{e:0xffa000});row(8,(t,n)=>{put(rock,rk,t,.4+(n%2)*.2,0,[.34,.42,.3]);put(rock,rk,t,h-.15+(n%3)*.1,0,[.3,.32,.28])});row(6,(t,n)=>both(d=>put(box,lv,t,1.2+(n%2)*.6,d*.55,[.07,1,.04],n%2?.7:-.6)));
  face((d,s)=>{put(rock,rk,0,1.7,d,[.66,.66,.36]);put(box,hot,0,1.28,d+s*.3,[.55,.2,.12]);lr(k=>{put(cone,rk,k*.06,1.34,d+s*.4,[.05,.18,.05],Math.PI);put(box,hot,k*.09,1.9,d+s*.34,[.2,.08,.08],k*.45);put(cone,rk,k*.2,2.45,d,[.17,1,.17],-k*.7)})})}
 else if(i===26){const or=M(0xffa51f,{m:.5,r:.3,e:0x6a3400}),wh=M(0xf1f4f8,{m:.6,r:.3}),bk=M(0x1b1d22,{m:.6}),bl=M(0x40e0ff,{e:0x10b0e0});
  face((d,s)=>{put(ball,or,0,1.75,d,[.66,.6,.36]);lr(k=>{put(cone,or,k*.17,2.38,d,[.2,.42,.14],-k*.3);put(ball,wh,k*.08,1.42,d+s*.28,[.26,.22,.2]);put(box,bk,k*.16,1.92,d+s*.3,[.3,.07,.1],-k*.4);put(box,bk,k*.19,1.66,d+s*.28,[.24,.06,.1],k*.25);put(box,wh,k*.5,1.6,d,[.45,1.2,.2],k*.28);put(box,or,k*.52,1.6,d+s*.12,[.09,1.3,.08],k*.28);put(cone,wh,k*.045,1.17,d+s*.42,[.045,.22,.045],Math.PI)});put(box,bk,0,1.15,d+s*.3,[.42,.24,.14]);put(ball,bk,0,1.52,d+s*.48,[.11,.08,.08]);put(box,bk,0,2.1,d+s*.3,[.09,.34,.1]);eyes(d,s,bl,1.8,.085,.1)});row(9,(t,n)=>put(box,n%2?wh:bk,t,h+.05,0,[.4,.22,.3]))}
 else if(i===27){const rd=M(0xb0142c,{e:0x4a0010}),dk=M(0x1c070d,{m:.4}),bn=M(0xe8dcc8),gl=M(0xff3050,{e:0xd00020});
  face((d,s)=>{[-.5,-.17,.17,.5].forEach(t=>{put(box,dk,t,1.15,d*.85,[.42,1.75,.1]);put(half,rd,t,2,d*1.05,[.23,.34,1]);put(box,gl,t,1.3,d*1.05,[.05,1.1,.04]);put(ball,gl,t,.45,d*1.1,[.08,.08,.06])});put(ball,bn,0,2.25,d+s*.2,[.26,.28,.18]);put(box,bn,0,1.98,d+s*.2,[.26,.16,.14]);eyes(d,s*.9,dk,2.28,.035,.07)});
  lr(k=>{put(cyl,dk,k*len/2,h/2,0,[.19,h,.19]);put(cone,rd,k*len/2,h+.4,0,[.22,.8,.22]);for(let j=0;j<4;j++)put(cone,j?rd:dk,k*(.42+j*.09),h+.55-j*j*.05,0,[.2,.95-j*.13,.06],-k*(.3+j*.38))});row(9,t=>put(cone,dk,t,h+.15,0,[.11,.4,.11]))}
 else if(i===28){const ic=M(0xe8faff,{o:.92,e:0x2a5a80,r:.1}),bl=M(0x7fc8ee,{e:0x1a4a70}),fur=M(0xffffff,{e:0x556070}),dk=M(0x10283a),ey=M(0x40d8ff,{e:0x20b0ff});
  row(11,(t,n)=>{put(cone,ic,t,h-.3-(n%3)*.14,0,[.14,.65+(n%3)*.28,.36],Math.PI);put(gem,ic,t,h+.1,0,[.2,.35+(n%2)*.25,.2]);put(gem,bl,t,.25,0,[.3,.45,.36])});
  face((d,s)=>{for(let n=0;n<12;n++){const a=n/12*Math.PI*2;put(cone,fur,Math.cos(a)*.17,1.65+Math.sin(a)*.55,d,[.18,.45,.18],a-Math.PI/2)}put(ball,fur,0,1.65,d,[.52,.56,.34]);put(ball,bl,0,1.6,d+s*.17,[.34,.36,.24]);put(box,dk,0,1.32,d+s*.36,[.32,.2,.1]);lr(k=>{put(cone,fur,k*.045,1.38,d+s*.43,[.045,.16,.045],Math.PI);put(box,fur,k*.08,1.87,d+s*.36,[.24,.09,.09],k*.35)});eyes(d,s,ey,1.76,.075,.08)})}
 else{const wh=M(0xf6f2ee,{e:0x333333}),rd=M(0xff2048,{e:0x80001a}),pu=M(0xa040ff,{e:0x40108a}),tq=M(0x22e0d0,{e:0x0a6a60}),au=M(0xffd23f,{m:.8,e:0x6a4a00}),dk=M(0x170b24);
  face((d,s)=>{put(ball,wh,0,1.55,d,[.52,.6,.32]);put(ball,rd,0,1.52,d+s*.34,[.13,.13,.12]);put(half,rd,0,1.33,d+s*.29,[.28,.2,.6],Math.PI);lr(k=>{put(box,dk,k*.085,1.74,d+s*.3,[.09,.26,.05]);put(ball,au,k*.085,1.74,d+s*.33,[.06,.06,.05]);put(cone,k<0?pu:tq,k*.17,2.25,d,[.2,.85,.18],-k*.95);put(ball,au,k*.29,2.5,d,[.1,.1,.1]);put(ball,k<0?tq:pu,k*.13,1.2,d,[.3,.14,.2])});put(cone,rd,0,2.45,d,[.2,.8,.18]);put(ball,au,0,2.9,d,[.1,.1,.1]);
   [[-.55,2.3,pu],[-.55,.7,tq],[.55,2.1,rd],[.52,.6,pu]].forEach(([t,y,c],n)=>{put(box,c,t,y,d*.7,[.5,.08,.05],n%2?.6:-.6);put(box,c,t,y,d*.7,[.08,.42,.05],n%2?.6:-.6)})});row(10,(t,n)=>put(ball,[pu,tq,rd,au][n%4],t,h+.08,0,[.16,.16,.16]))}}
// काम सिर्फ़ अपनी दीवार का; धीमा/धक्का/रोकना Bots पर चलता है
function glooPower(a,i){const g0=gen,x=a.m.position.x+3*Math.sin(a.r),z=a.m.position.z+3*Math.cos(a.r);let n=0;const seen=new Set();
 const id=setInterval(()=>{if(g0!==gen||!playing||obs.indexOf(a)<0)return clearInterval(id);const now=performance.now();
  if(now-a.t>gLife(i)){clearInterval(id);return breakGloo(a)}
  if(phase!==2||roundOver||(br&&br.over))return;n++;const sec=n%10===0,near=(p,r)=>Math.hypot(p.pos.x-x,p.pos.z-z)<r&&Math.abs((p.y||0)-(a.h-gSize(i).h))<3;
  const mine=r=>!me.dead&&!me.knock&&me.hp>0&&near(me,r),heal=(p,v)=>p.hp=Math.min(200,p.hp+v),foes=r=>targets().filter(e=>!e.knock&&near(e,r)),slow=(e,k,ms)=>{e.slowK=k;e.slowT=now+ms},zap=(r,d)=>{if(sec)foes(r).forEach(e=>hurtE(e,d))};
  if(i===0)foes(4.5).forEach(e=>slow(e,.45,300));else if(i===1)zap(4,8);else if(i===2){if(sec&&mine(4))heal(me,6)}
  else if(i===5){if(sec&&mine(4)){const k=me.gun;if(!GUNS[k].melee){if(finite())me.res[k]=Math.min(GUNS[k].m*5,me.res[k]+Math.ceil(GUNS[k].m/10));else me.ammo[k]=Math.min(GUNS[k].m,me.ammo[k]+Math.ceil(GUNS[k].m/10));hudT=0}}}
  else if(i===7){if(mine(4))me.hid=now+300}else if(i===8)foes(4).forEach(e=>{const dx=e.pos.x-x,dz=e.pos.z-z,d=Math.hypot(dx,dz)||1;step(e,dx/d*.35,dz/d*.35)})
  else if(i===9){if(sec){if(mine(5))heal(me,4);if(br)Object.values(br.ents).forEach(e=>{if(e.team===0&&!e.dead&&!e.knock&&near(e,5))heal(e,4)})}}
  else if(i===10)zap(7,5);else if(i===11)zap(2.8,18);else if(i===14)foes(3.5).forEach(e=>{if(!seen.has(e)){seen.add(e);hurtE(e,40)}})
  else if(i===15){if(sec&&mine(4))heal(me,3);foes(4).forEach(e=>slow(e,.6,300))}else if(i===16){if(mine(5))me.boostT=now+400}
  else if(i===20)zap(4.5,10);else if(i===21){if(n%25===0)foes(4.5).forEach(e=>{slow(e,0,900);hurtE(e,8)})}
  else if(i===22){if(sec){if(mine(5))heal(me,5);if(br)Object.values(br.ents).forEach(e=>{if(e.team===0&&!e.dead&&!e.knock&&near(e,5))heal(e,5)})}}
  else if(i===23)zap(3,15);else if(i===24)zap(5.5,7);else if(i===25)zap(3,20);else if(i===26){if(mine(5))me.boostT=now+400}
  else if(i===27){if(sec)foes(3.5).forEach(e=>{hurtE(e,8);if(mine(99))heal(me,4)})}else if(i===28)foes(5).forEach(e=>slow(e,.3,300))
  else if(i===29)foes(4).forEach(e=>{const dx=e.pos.x-x,dz=e.pos.z-z,d=Math.hypot(dx,dz)||1;step(e,dx/d*.35,dz/d*.35)})
  else if(i===17){if(n%25===0)foes(4.5).forEach(e=>{slow(e,0,800);hurtE(e,6)})}else if(i===18){zap(3,12);foes(3).forEach(e=>slow(e,.6,300))}},100)}
// ===== B.R में गिनती की गोलियाँ =====
const finite=()=>!!(br&&!br.cs&&me.res);
function fillGun(p){const k=p.gun,need=GUNS[k].m-p.ammo[k];if(p===me&&finite()){const t=Math.max(0,Math.min(need,me.res[k]||0));me.ammo[k]+=t;me.res[k]-=t}else p.ammo[k]=GUNS[k].m}
const giveAmmo=mags=>me.guns.forEach(k=>{if(!GUNS[k].melee)me.res[k]=(me.res[k]||0)+GUNS[k].m*mags});
const ammoText=i=>finite()?me.ammo[i]+'/'+me.res[i]:me.ammo[i]+'/'+GUNS[i].m;
// ===== GUILD =====
const CRESTS=['⚔️','🛡️','🦅','🐉','🔥','👑','🐯','⭐'],GMAX=30,GFEE=10;
let guilds=null,gTab='list',gCrest=0,gFind='',gSub=false;
const myGid=()=>Object.keys(guilds||{}).find(k=>guilds[k]?.m?.[uid]);
const gList=()=>Object.entries(guilds||{}).filter(([,g])=>g&&g.n&&g.m).map(([id,g])=>{const m=Object.values(g.m),pts=m.reduce((a,x)=>a+(+x.rp||0),0);return{id,g,n:m.length,pts,lv:1+Math.floor(pts/1000),lead:g.m[g.o]?.n||'-'}}).sort((a,b)=>b.pts-a.pts);
const gErr=e=>{dbe(e);toast('Guild save नहीं हुआ (internet / database rules जाँचें)')};
function gSync(){const id=myGid(),name=id?guilds[id].n:'';if(S.guild!==name){S.guild=name;save();if(db)db.ref('users/'+uid).update({g:name})}
 if(id&&(+guilds[id].m[uid].rp||0)!==(S.rp||0))db.ref(`guilds/${id}/m/${uid}`).update({rp:S.rp||0}).catch(gErr)}
function showGuild(){$('guild').hidden=false;gTab=myGid()?'my':'list';if(db&&!gSub){gSub=true;db.ref('guilds').on('value',s=>{guilds=s.val()||{};gSync();if(!$('guild').hidden&&document.activeElement?.tagName!=='INPUT')gDraw()},e=>{gSub=false;gErr(e)})}gDraw()}
function el(tag,cls,text,on){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;if(on)e.onclick=on;return e}
function gJoin(x){if(myGid())return toast('पहले अपना Guild छोड़ें');if(level()<(x.g.lv||1))return toast('Level '+x.g.lv+' चाहिए');if(x.n>=GMAX)return toast('Guild भरा हुआ है');const me_={n:S.name,rp:S.rp||0};
 if(x.g.ap)db.ref(`guilds/${x.id}/r/${uid}`).set(me_).then(()=>toast('Request भेज दी ✔')).catch(gErr);else db.ref(`guilds/${x.id}/m/${uid}`).set(me_).then(()=>toast('Guild join हो गया ✔')).catch(gErr)}
function gCreate(name,lv,ap){if(!db||!guilds)return toast('Guild के लिए internet ज़रूरी है');if(myGid())return toast('पहले अपना Guild छोड़ें');name=name.trim();if(name.length<3)return toast('नाम कम से कम 3 अक्षर का');
 if(gList().some(x=>x.g.n.toLowerCase()===name.toLowerCase()))return toast('यह नाम पहले से है');if(S.coins<GFEE)return toast('Coins कम हैं');
 db.ref('guilds/'+uid+'_'+Date.now().toString(36)).set({n:name,c:gCrest,lv,ap,o:uid,m:{[uid]:{n:S.name,rp:S.rp||0}}}).then(()=>{S.coins-=GFEE;save();refresh();gTab='my';gDraw();toast('Guild बन गया ✔')}).catch(gErr)}
function gRow(x){const r=el('div','grow');r.appendChild(el('i','crest',CRESTS[x.g.c]||CRESTS[0]));const a=el('div','gi');a.appendChild(el('b','',x.g.n));a.appendChild(el('small','','Lv. '+x.lv+'  👥 '+x.n+'/'+GMAX+'  ★ '+x.pts));r.appendChild(a);const l=el('div','gi');l.appendChild(el('small','','Leader'));l.appendChild(el('span','',x.lead));r.appendChild(l);
 const mine=x.g.m[uid],asked=x.g.r?.[uid];r.appendChild(el('button',x.g.ap?'':'blue',mine?'✔':asked?'भेजी ✔':x.g.ap?'APPLY':'JOIN',mine||asked?null:()=>gJoin(x)));return r}
function gDraw(){const body=$('gbody');body.innerHTML='';[...$('gtabs').children].forEach(b=>b.classList.toggle('on',b.dataset.t===gTab));$('gcoins').textContent='Ⓟ '+S.coins;const mid_=myGid();$('gleave').hidden=!mid_;
 if(!db||!guilds){body.appendChild(el('p','',db?'Guild list आ रही है...':'Guild के लिए internet से जुड़ना ज़रूरी है'));return}
 if(gTab==='create'){const f=el('div','gbox');f.appendChild(el('h4','','CREATE GUILD'));const name=el('input');name.placeholder='Guild Name';name.maxLength=16;f.appendChild(name);
   const c=el('div','gline'),show=el('b','crest',CRESTS[gCrest]),mv=d=>()=>{gCrest=(gCrest+d+CRESTS.length)%CRESTS.length;show.textContent=CRESTS[gCrest]};c.appendChild(el('button','','‹',mv(-1)));c.appendChild(show);c.appendChild(el('button','','›',mv(1)));f.appendChild(c);
   const lt=el('small','','Level requirement: 1'),rg=el('input');rg.type='range';rg.min=1;rg.max=20;rg.value=1;rg.oninput=()=>lt.textContent='Level requirement: '+rg.value;f.appendChild(lt);f.appendChild(rg);
   const ap=el('label','gline'),cb=el('input');cb.type='checkbox';ap.appendChild(cb);ap.appendChild(el('span','','Admin Approval (बंद = Auto-join)'));f.appendChild(ap);
   f.appendChild(el('button','gmake','CREATE GUILD  Ⓟ'+GFEE,()=>gCreate(name.value,+rg.value,cb.checked?1:0)));body.appendChild(f)}
 if(gTab!=='my'){const box=el('div','gbox glist');box.appendChild(el('h4','','GUILD LIST / RECOMMENDATIONS'));const rows=el('div');
   const fill=()=>{rows.innerHTML='';const L=gList().filter(x=>x.g.n.toLowerCase().includes(gFind.toLowerCase()));if(!L.length)rows.appendChild(el('p','','कोई Guild नहीं मिला। CREATE GUILD से बनाएँ।'));L.slice(0,50).forEach(x=>rows.appendChild(gRow(x)))};
   if(gTab==='join'){const q=el('input');q.placeholder='Guild का नाम खोजें';q.value=gFind;q.oninput=()=>{gFind=q.value;fill()};box.appendChild(q)}else gFind='';fill();box.appendChild(rows);body.appendChild(box);return}
 const box=el('div','gbox glist');body.appendChild(box);if(!mid_){box.appendChild(el('p','','आप किसी Guild में नहीं हैं'));return}const g=guilds[mid_],own=g.o===uid;box.appendChild(el('h4','',(CRESTS[g.c]||CRESTS[0])+' '+g.n));
 Object.entries(g.m).sort((a,b)=>(b[1].rp||0)-(a[1].rp||0)).forEach(([id,u])=>{const r=el('div','grow');r.appendChild(el('span','gi',(id===g.o?'👑 ':'')+u.n+(id===uid?' (आप)':'')));r.appendChild(el('small','',(u.rp||0)+' RP'));if(own&&id!==uid)r.appendChild(el('button','red','हटाएँ',()=>db.ref(`guilds/${mid_}/m/${id}`).remove().catch(gErr)));box.appendChild(r)});
 if(own&&g.r){box.appendChild(el('h4','','Join Requests'));Object.entries(g.r).forEach(([id,u])=>{const r=el('div','grow');r.appendChild(el('span','gi',u.n));r.appendChild(el('button','blue','✔',()=>{if(Object.keys(g.m).length>=GMAX)return toast('Guild भरा हुआ है');db.ref(`guilds/${mid_}/m/${id}`).set(u).then(()=>db.ref(`guilds/${mid_}/r/${id}`).remove()).catch(gErr)}));r.appendChild(el('button','red','✖',()=>db.ref(`guilds/${mid_}/r/${id}`).remove().catch(gErr)));box.appendChild(r)})}}
function gLeave(){const id=myGid();if(!id)return;const own=guilds[id].o===uid;if(!confirm(own?'Guild ख़त्म (Disband) करें? सभी सदस्य बाहर हो जाएँगे।':'Guild छोड़ें?'))return;
 db.ref(own?'guilds/'+id:`guilds/${id}/m/${uid}`).remove().then(()=>{gTab='list';gDraw()}).catch(gErr)}
// ===== पहले online खिलाड़ी, न मिले तो bot =====
let mmStop=null;
const othersOnline=()=>Object.keys(online).some(i=>i!==uid);
async function findMatch(kind,onHost,onBot){if(mmStop||playing)return;if(!db||!linked||navigator.onLine===false||!othersOnline())return onBot();
 const ref=db.ref('queue/'+kind);let done=false,timer,tick;
 const end=()=>{if(done)return false;done=true;clearTimeout(timer);clearInterval(tick);mmStop=null;$('wait').hidden=true;return true};
 mmStop=()=>{if(end())db.ref('queue/'+kind).transaction(v=>v&&v.id===uid?null:v).catch(dbe)};
 $('wait').hidden=false;let left=8;const show=()=>$('wt').textContent='00:0'+Math.max(0,left--);show();tick=setInterval(show,1000);toast('Online खिलाड़ी ढूँढ रहे हैं...');
 try{const off=(await db.ref('.info/serverTimeOffset').once('value')).val()||0;let other=null;
  await ref.transaction(v=>{other=null;const now=Date.now()+off;if(v&&v.id!==uid&&now-v.t<9000){other=v;return null}return{id:uid,n:S.name,t:now}});
  if(done)return;if(other){end();return onHost(other)}
  ref.onDisconnect().remove()}catch(e){dbe(e);if(end())onBot();return}
 timer=setTimeout(async()=>{if(done)return;let mine=false;try{await ref.transaction(v=>{mine=!!v&&v.id===uid;return mine?null:v})}catch(e){dbe(e);mine=true}
   if(done)return;if(mine){end();toast('कोई online नहीं मिला, Bot के साथ');onBot()}else timer=setTimeout(()=>{if(end())onBot()},4000)},8000)} // किसी ने ले लिया है तो उसका संदेश आने दें
const startWH=()=>findMatch('wh',o=>{const m=uid+'_'+o.id+'_'+Date.now();db.ref('starts/'+o.id).set({mm:'wh',host:uid,mid:m}).catch(dbe);begin('online',o.id,m,'vs',true)},()=>begin('bot'));
const startCS=map=>findMatch('cs',o=>{party={role:'host',pid:o.id,pname:o.n,tmp:true};beginCS(map)},()=>beginCS(map));
// ===== Admin के आदेश (ban, delete, rank/level, season) =====
let banned=false,admOn=false;
// Admin का तोहफ़ा / coins: हर आदेश सिर्फ़ एक बार लागू होता है
const GIFT={o:['own','eq',()=>OUT.map(x=>x[2]),'कपड़े'],p:['pown','pn',()=>PNAMES,'पैंट'],g:['gown','gc',()=>GNAMES,'Gloo Skin'],h:['chars','ch',()=>CHARS.map(x=>x&&x[0]),'Character'],a:['pcs','pc',()=>PARA.map(x=>x[0]),'Parachute'],e:['emo',null,()=>EMOTES.map(x=>x[0]),'Emote'],s:['gss','gs',()=>SKINS.map(x=>x[0]),'Gun Skin']};
function applyGift(x){if(x.t==='coins'){const n=Math.round(+x.n)||0,old=S.coins;S.coins=Math.max(0,old+n);const d=S.coins-old;return d?(d>0?'💰 +'+d+' coins मिले':'💰 '+(-d)+' coins घटाए गए'):''}
 const G=GIFT[x.cat];if(!G)return'';const[own,eq,names,label]=G,i=x.i,name=names()[i];if(!Number.isInteger(i)||!name)return'';S[own]=S[own]||(x.cat==='h'||x.cat==='e'?[]:[0]);
 if(x.t==='item'){const tm=(S.temp||[]).some(k=>k.cat===x.cat&&k.i===i);if(tm)S.temp=S.temp.filter(k=>!(k.cat===x.cat&&k.i===i));else if(S[own].includes(i))return'';if(tm)return'🎁 '+label+': '+name+' अब हमेशा के लिए आपका';S[own].push(i);return'🎁 '+label+': '+name+' मिला'}
 if(x.t==='take'&&S[own].includes(i)&&(i>0||x.cat==='e')){S[own]=S[own].filter(k=>k!==i);if(eq&&S[eq]===i)S[eq]=0;return label+': '+name+' वापस लिया गया'}return''}
function applyGifts(all){const done=S.got=S.got||{};let n=0;
 for(const k of Object.keys(all||{}).sort()){const x=all[k];if(done[k]||!x)continue;done[k]=1;n++;const t=applyGift(x);if(t)(S.gmsg=S.gmsg||[]).push(t+(x.m?' — “'+String(x.m).slice(0,80)+'”':''))}
 if(!n)return;save();upd();if(!$('shop').hidden)shop();showGift()}
function showGift(){if(playing||!S.gmsg||!S.gmsg.length||!$('gift').hidden||!$('inad').hidden||!$('rep').hidden||!$('rup').hidden||!$('sea').hidden)return;const L=$('giftl');L.textContent='';S.gmsg.slice(-8).forEach(t=>{const p=document.createElement('p');p.textContent=t;L.appendChild(p)});$('gift').hidden=false;sfx(900,.4,.5)}
function giftOk(){S.gmsg=[];save();$('gift').hidden=true}
setInterval(showGift,2000);
function applyAdmin(a){a=a||{};applyGifts(a.gift);
 if(!!a.noads!==!!S.admNoAds||!!a.nomatch!==!!S.admNoM||!!a.nolobby!==!!S.admNoL){S.admNoAds=!!a.noads;S.admNoM=!!a.nomatch;S.admNoL=!!a.nolobby;save();adUI();
  if(noLobbyAds())$('adlobby').innerHTML='';else if(!playing)adLobby();
  if(noMatchAds()){document.querySelectorAll('.adres').forEach(x=>x.remove());clearInterval(endAd.id);clearTimeout(endAd.wait);$('inad').hidden=true;$('inadbox').innerHTML=''}
  if(playing)matchAd()}
banned=!!a.ban;$('ban').hidden=!banned;if(banned){mmStop&&mmStop();if(playing)toLobby()}
 if(a.del&&a.del>(S.delTs||0)){banned=true;db.ref('users/'+uid).remove().catch(dbe);db.ref('online/'+uid).remove().catch(dbe);localStorage.removeItem('psb');return location.reload()}
 const s=a.set;if(s&&s.ts>(S.admTs||0)){if(typeof s.rp==='number')S.rp=Math.max(0,s.rp);if(typeof s.crp==='number')S.crp=Math.max(0,s.crp);if(typeof s.min==='number')S.min=Math.max(0,s.min);S.admTs=s.ts;save();refresh();toast('Admin ने आपका rank/level बदला है')}}
function applySeason(v){if(!v)return;let changed=false;for(const[k,pts,at]of[['br','rp','sbr'],['cs','crp','scs']]){const s=v[k];if(!s||!(s.n>(S[at]||1)))continue;
   const old=S[pts]||0,on=S[at]||1;noteBest();S[pts]=Math.floor(old*Math.min(100,Math.max(0,s.keep??50))/100);S[at]=s.n;changed=true;if(old>0||(S.ts&&S.ts.m>0))(S.seas=S.seas||[]).push({k,from:old,to:S[pts],o:on,n:s.n})}
 if(changed){save();refresh()}}
// नया सीज़न: पहले पुरानी rank, 2 सेकंड बाद पलट कर नई
let seaT=0;
function showSeason(){const q=S.seas&&S.seas[0];if(!q||playing||!S.in||!$('sea').hidden||!$('inad').hidden||!$('rep').hidden||!$('rup').hidden||!$('unbox').hidden)return;
 const nm=q.k==='br'?'B.R.':'C.S.',card=$('seac'),face=(p,n)=>{const i=rankIdx(p);$('seab').innerHTML=badge(i,'big');$('sear').textContent=nm+' '+RANKS[i][0]+' · '+p+' RP';$('sean').textContent=nm+' Season '+n};
 $('seah').textContent='🏁 '+nm+' Season '+q.o+' ख़त्म';face(q.from,q.o);card.style.transition='none';card.style.transform='none';$('sea').hidden=false;sfx(600,.4,.4);
 clearTimeout(seaT);seaT=setTimeout(()=>{card.style.transition='transform .4s ease-in';card.style.transform='rotateY(90deg)';seaT=setTimeout(()=>{face(q.to,q.n);$('seah').textContent='⭐ नया '+nm+' Season '+q.n;card.style.transition='none';card.style.transform='rotateY(-90deg)';card.offsetWidth;card.style.transition='transform .5s ease-out';card.style.transform='rotateY(0deg)';sfx(2600,.4,.4)},420)},2000)}
function closeSeason(){clearTimeout(seaT);$('sea').hidden=true;S.seas.shift();save()}
setInterval(showSeason,1500);
// ---------- हर rank up पर कुछ दिनों का तोहफ़ा ----------
const TDAYS=3,ownOf=cat=>{const[own]=GIFT[cat];return S[own]=S[own]||(cat==='h'||cat==='e'?[]:[0])};
function rankGift(cs,from,to){const sn=(cs?S.scs:S.sbr)||1,done=S.rwd=S.rwd||{};let got=false;
 for(let r=rankIdx(from)+1;r<=rankIdx(to);r++){const key=(cs?'c':'b')+sn+':'+r;if(done[key])continue;done[key]=1;
  const pool=[];for(const cat in GIFT)GIFT[cat][2]().forEach((n,i)=>{if(n&&(i>0||cat==='e')&&!ownOf(cat).includes(i))pool.push([cat,i,n])});if(!pool.length)continue;
  const[cat,i,n]=pool[Math.floor(Math.random()*pool.length)];ownOf(cat).push(i);(S.temp=S.temp||[]).push({cat,i,until:Date.now()+TDAYS*864e5});(S.gmsg=S.gmsg||[]).push('⭐ '+RANKS[r][0]+' का तोहफ़ा: '+GIFT[cat][3]+' “'+n+'” ('+TDAYS+' दिन के लिए)');got=true}
 if(got)save()}
function expireTemp(){if(playing||!S.temp||!S.temp.length)return;const now=Date.now(),old=S.temp.filter(x=>x.until<=now);if(!old.length)return;S.temp=S.temp.filter(x=>x.until>now);
 for(const x of old){const[own,eq,names,label]=GIFT[x.cat];S[own]=(S[own]||[]).filter(k=>k!==x.i);if(eq&&S[eq]===x.i)S[eq]=0;toast('⌛ '+label+' “'+names()[x.i]+'” का समय पूरा हुआ')}save();upd();if(!$('shop').hidden)shop()}
setInterval(expireTemp,30000);setTimeout(expireTemp,3000);
// ---------- खिलाड़ी की प्रोफ़ाइल ----------
function noteBest(){const B=S.best=S.best||{};for(const[k,p,sn]of[['br',S.rp||0,S.sbr||1],['cs',S.crp||0,S.scs||1]]){const i=rankIdx(p),b=B[k]=B[k]||{i:0,s:[]};if(i>b.i){b.i=i;b.s=[sn]}else if(i&&i===b.i&&!b.s.includes(sn))b.s.push(sn)}return B}
const bestPub=()=>{const B=noteBest();return{br:[B.br.i,B.br.s.length],cs:[B.cs.i,B.cs.s.length]}};
const ageText=t=>{const d=Math.max(0,Math.floor((Date.now()-t)/864e5)),y=Math.floor(d/365),m=Math.floor(d%365/30);return(y?y+' साल ':'')+(m?m+' महीने ':'')+(d%365%30)+' दिन'};
async function showProfile(id){const me_=id===uid,b=modal(me_?'मेरी प्रोफ़ाइल':'खिलाड़ी की प्रोफ़ाइल');let u=me_?{name:S.name,lvl:level(),rp:S.rp||0,crp:S.crp||0,born:S.born,best:bestPub(),photo:S.photo,o:S.eq}:{...users[id],...online[id]};
 b.textContent='लोड हो रहा है...';if(!me_&&db&&linked)try{u={...u,...(await db.ref('users/'+id).once('value')).val()}}catch(_){}
 if($('md').hidden)return;b.textContent='';const el=(cls,text,par=b)=>{const d=document.createElement('div');d.className=cls;if(text!==undefined)d.textContent=text;par.appendChild(d);return d};
 const top=el('pfh');top.appendChild(ava(u.name,u.photo,u.o));const t=el('',undefined,top);el('pfn',u.name||id,t);el('','ID: '+id+' · Level '+(u.lvl||1),t);
 el('',u.born?'कितना पुराना: '+ageText(u.born):'कितना पुराना: पता नहीं');const y=u.born?Math.floor((Date.now()-u.born)/(365*864e5)):0;
 el('pfo',y>=1?'🎖 पुराना खिलाड़ी (Old Player) · '+y+' साल':'Old Player का title: '+(u.born?Math.max(1,365-Math.floor((Date.now()-u.born)/864e5))+' दिन बाक़ी':'अभी नहीं'));
 const row=el('pfr');for(const[k,label,pts]of[['br','B.R.',u.rp||0],['cs','C.S.',u.crp||0]]){const c=el('pfc',undefined,row),i=rankIdx(pts),bs=(u.best&&u.best[k])||[i,i?1:0];el('',label+' Rank',c);el('',undefined,c).innerHTML=badge(i,'big');el('pfn',RANKS[i][0],c);el('',pts+' RP',c);
  const hi=el('pfhi',undefined,c);el('',undefined,hi).innerHTML=badge(bs[0],'mini');el('','सबसे ऊँची: '+RANKS[bs[0]][0],hi);el('',bs[1]+' बार पहुँचे',hi)}
 if(me_){const x=document.createElement('button');x.textContent='Logout';x.onclick=logout;b.appendChild(x)}}
function adminListen(){if(admOn)return;admOn=true;db.ref('adm/'+uid).on('value',s=>applyAdmin(s.val()),dbe);db.ref('config/season').on('value',s=>applySeason(s.val()),dbe)}
const seen_=()=>{if(db&&S.in&&!banned){db.ref('users/'+uid).update({last:Date.now(),coins:S.coins,lvl:level(),min:Math.round(S.min)}).catch(dbe)}};
setInterval(seen_,60000);document.addEventListener('visibilitychange',seen_);
if(S.in)goLobby();
loading();
setTimeout(loadGLB,100);

const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ================= CS: कैश + हर राउंड से पहले स्टोर =================
const CASH={start:1500,win:1600,loss:1400,kill:300,max:9500};
const CPRICE=[2000,1200,1400,900,2000,2500,1000,1300,1500,2200]; // GUNS 0..9 के दाम
const CGEAR=[['vest','🦺 वेस्ट','शरीर का डैमेज घटाए (LV 3 तक)',600,3],['helm','⛑ हेलमेट','हेडशॉट डैमेज घटाए (LV 3 तक)',500,3],['fix','🔧 रिपेयर किट','वेस्ट और हेलमेट फिर मज़बूत',200,1],
['glc','🧊 Gloo','ओट की दीवार (4 तक)',200,4],['nade','💣 ग्रेनेड','धमाका (3 तक)',300,3],['flash','⚡ फ़्लैश','दुश्मन 3 सेकंड अंधा (2 तक)',200,2],['smoke','🌫 स्मोक','धुएँ के पार दुश्मन नहीं देखता (2 तक)',150,2],['mush','🍄 मशरूम','तुरंत +60 HP (3 तक)',100,3],
['med','✚ मेडकिट','+1 (4 तक)',150,4],['smed','💉 इंजेक्शन','+1 (3 तक)',150,3],[11,'🔪 चाकू','पास की लड़ाई',200,1],[12,'🗡 तलवार','लंबी पहुँच',400,1]];
const PERKS={cash:['💰 ज़्यादा कैश','हर राउंड का इनाम +20%'],med:['🩹 डॉक्टर','हर राउंड +1 मेडकिट'],gloo:['🧊 बिल्डर','हर राउंड +1 Gloo']};
// कवच: LV के हिसाब से 20/30/40% कम, मार खाते-खाते टूटता है
const ARM=[0,.2,.3,.4];
const armor=(d,head)=>{if(!br||!br.cs)return d;const k=head?'helm':'vest',L=me[k]||0;if(!L)return d;const q=Math.round(d*(1-ARM[L]));me[k+'D']=(me[k+'D']??100)-(d-q)*.8;if(me[k+'D']<=0){me[k]=0;toast(head?'⛑ हेलमेट टूट गया':'🦺 वेस्ट टूट गया')}return q};
// राउंड की शुरुआत: मरे थे तो खरीदा सामान गया, बचे थे तो साथ रहा
function csKit(){const fresh=br.round===1||br.lost;if(fresh){br.big=[];br.sides=[...new Set([10,sideGun()])];me.vest=me.helm=0;me.nade=me.flash=me.smoke=me.mush=0;me.glc=1;me.med=2;me.smed=1}else{me.glc=Math.max(1,me.glc);me.med=Math.max(2,me.med);me.smed=Math.max(1,me.smed)}
 if(br.perk==='med')me.med++;if(br.perk==='gloo')me.glc++;
 if(!me.online&&S.unl)me.med=me.smed=me.glc=999;br.bought={};$('gsel').hidden=true;
 if(trainNext){trainNext=false;br.train=true}
 if(br.train){br.T=br.R=1e6;br.big=[0,5];br.sides=[10,11,12];me.glc=me.med=me.nade=me.flash=me.smoke=me.mush=99;csGuns(0);$('nc').textContent=me.nade;const E=Object.values(br.ents).filter(e=>e.team===1);E.forEach((e,i)=>{e.pos.x=(i-(E.length-1)/2)*4;e.pos.z=22-i%2*6});csReady();return}
 csGuns(br.big[0]??br.sides[br.sides.length-1]);$('nc').textContent=me.nade;br.snap=csSnap();br.mates=Object.values(br.ents).filter(e=>e.team===0).map(e=>[e.name,GUNS[Math.floor(rnd()*NG)].n]);$('cstore').hidden=false;csStore()}
const SNAPK=['vest','helm','vestD','helmD','glc','nade','flash','smoke','mush','med','smed'];
const csSnap=()=>({cash:br.cash,big:[...br.big],sides:[...br.sides],me:SNAPK.map(k=>me[k])});
function csGuns(cur){setGuns([...br.big,...br.sides,FIST]);me.gun=cur!==undefined&&me.guns.includes(cur)?cur:me.guns[0];hudT=0}
function gearInfo(j){const [k,n,d,base,max]=CGEAR[j],side=typeof k==='number',arm=k==='vest'||k==='helm';
 if(k==='fix'){const worn=['vest','helm'].some(a=>me[a]&&(me[a+'D']??100)<100);return{k,n,d,price:base,full:!worn,have:0,max}}
 const have=side?+br.sides.includes(k):+me[k]||0,price=arm?base+300*have:base;return{k,n:arm?n+' LV'+Math.min(3,have+1):n,d:arm?d+(have?' · अभी LV'+have:''):d+(max>1?' · अभी '+(have>99?'∞':have):''),price,full:have>=max,have,max,side}}
function csStore(){const P=gunPics(),card=(on,dis,id,pic,name,sub,price)=>'<button data-b="'+id+'" class="'+(on?'on':'')+(dis?' no':'')+'">'+pic+'<b>'+name+'</b><small>'+sub+'</small><em>'+price+'</em></button>';
 const guns=CPRICE.map((c,i)=>{const own=br.big.includes(i),G=GUNS[i];return card(own,!own&&br.cash<c,'g'+i,'<img src="'+P[i]+'" alt="">',G.n,'Body '+rng(G.b,G.bm)+' · HS '+rng(G.h,G.hm),own?'✔ आपके पास':'$'+c)}).join('');
 const gear=CGEAR.map((_,j)=>{const g=gearInfo(j);return card(g.full&&g.k!=='fix',g.full?g.k==='fix':br.cash<g.price,'x'+j,'',g.n,g.d,g.full?(g.k==='fix'?'ठीक है':'✔ पूरा'):'$'+g.price)}).join('');
 let top='<div class="mates">'+br.mates.map(([n,g])=>'<span>'+esc(n)+' · '+g+'</span>').join('')+'</div>';
 if(br.round===1){top+='<h4>Skill Preset</h4><div class="chips">'+Array.from({length:5},(_,i)=>(S.presets||[])[i]).map((p,i)=>'<button data-b="p'+i+'" class="'+(br.preset===i?'on':'')+'">'+(i+1)+' · '+presetName(p)+'</button>').join('')+'</div><h4>इस मैच का एक Perk चुनें</h4><div class="chips">'+Object.entries(PERKS).map(([k,[n,d]])=>'<button data-b="k'+k+'" class="'+(br.perk===k?'on':'')+'">'+n+'<small>'+d+'</small></button>').join('')+'</div>'}
 $('cstore').innerHTML='<div class="chd"><b>राउंड '+br.round+' · '+br.cs.score.join(' : ')+'</b><span class="cash">💵 $'+br.cash+'</span><span>⏱ <i id="cst">'+Math.max(0,Math.ceil(selT))+'</i></span><button data-b="u" class="un">↩ वापस</button><button data-b="ok">✔ तैयार</button></div><div class="cbd">'+top+'<h4>बंदूकें (2 तक)</h4><div class="cgr">'+guns+'</div><h4>कवच और सामान</h4><div class="cgr">'+gear+'</div></div>';
 $('cstore').onclick=e=>{const b=e.target.closest('button');if(b)csBuy(b.dataset.b)}}
function csBuy(id){if(!br||!br.cs||phase!==0)return;if(id==='ok')return csReady();const n=+id.slice(1);let cur=me.gun;
 if(id==='u'){const q=br.snap;br.cash=q.cash;br.big=[...q.big];br.sides=[...q.sides];SNAPK.forEach((k,i)=>me[k]=q.me[i]);br.bought={};cur=br.big[0]}
 else if(id[0]==='p'){br.preset=n;const p=(S.presets||[])[n];if(!p)toast('यह preset खाली है: लॉबी के PRESET में save करें');else{br.sides=br.sides.filter(i=>i!==sideGun());usePreset(p);br.sides=[...new Set([10,...br.sides,sideGun()])];cur=br.big[0]??sideGun()}}
 else if(id[0]==='k')br.perk=id.slice(1);
 else if(id[0]==='g'){const k=br.big.indexOf(n);if(k>=0){if(!br.bought['g'+n])return;br.big.splice(k,1);br.cash+=CPRICE[n];delete br.bought['g'+n];cur=br.big[0]} // इसी बार खरीदा हो तो वापसी
  else{if(br.cash<CPRICE[n])return toast('पैसे कम हैं');if(br.big.length>1){const old=br.big.shift();if(br.bought['g'+old]){br.cash+=CPRICE[old];delete br.bought['g'+old]}}br.big.push(n);br.cash-=CPRICE[n];br.bought['g'+n]=1;cur=n}}
 else{const g=gearInfo(n);if(g.full)return;if(br.cash<g.price)return toast('पैसे कम हैं');br.cash-=g.price;if(g.side){br.sides.push(g.k);if(!br.big.length)cur=g.k}else if(g.k==='fix')me.vestD=me.helmD=100;else{me[g.k]=g.have+1;if(g.k==='vest'||g.k==='helm')me[g.k+'D']=100}}
 $('nc').textContent=me.nade;sfx(900,.1,.3);const t=$('cstore').querySelector('.cbd'),y=t?t.scrollTop:0;csGuns(cur);csStore();$('cstore').querySelector('.cbd').scrollTop=y;updHud()}
function csReady(){if(!br||!br.cs||phase!==0)return;$('cstore').hidden=true;me.ammo=GUNS.map(g=>g.m);const oq=GUNS.slice(0,NG).map((_,i)=>i).sort(()=>rnd()-.5);opp.guns=oq.slice(0,2);opp.gun=opp.guns[0];phase=1;cdT=2;hudT=0;updHud()}
// ---------- राउंड का नतीजा / आख़िरी टेबल ----------
function csTable(){const rows=[{n:S.name+' (आप)',t:0,as:br.as||0,k:br.csk||0,d:br.md||0,dmg:STAT.a.d,me:1},...Object.values(br.ents).map((e,i)=>({n:e.name+(e.bot?' '+(i+1):''),t:e.team,as:e.as||0,k:e.k||0,d:e.dt||0,dmg:e.dmg||0}))];
 rows.forEach(r=>r.sc=r.k*100+r.dmg/4-r.d*20);const top=rows.reduce((a,b)=>b.sc>a.sc?b:a);top.mvp=1;return rows.sort((a,b)=>a.t-b.t||b.sc-a.sc)}
const csRows=T=>'<table><tr><th>खिलाड़ी</th><th>K</th><th>D</th><th>DMG</th></tr>'+T.map(r=>'<tr class="t'+r.t+(r.me?' me':'')+'"><td>'+(r.mvp?'⭐ ':'')+esc(r.n)+'</td><td>'+r.k+'</td><td>'+r.d+'</td><td>'+Math.round(r.dmg)+'</td></tr>').join('')+'</table>';
function csShowRound(win,s,gain,kr){$('rnd').innerHTML='<div><h2 class="'+(win?'w':'l')+'">'+(win?'जीत!':'हार')+'</h2><div class="rsc"><b>'+s[0]+'</b><span>हमारी टीम · दुश्मन</span><b>'+s[1]+'</b></div>'+(gain?'<p>💵 +$'+gain+(kr?' ('+kr+' kill)':'')+' · कुल $'+br.cash+'</p>':'')+csRows(csTable())+'</div>';$('rnd').hidden=false}
function vsBanner(w,r,end){const gn=gen;let left=7;const el=$('vsx');el.innerHTML='<h1 class="'+(w?'w':'l')+'">'+(w?'BOOYAH!':'हार')+'</h1><div class="vsb"><b>'+r[0]+'</b><i>VS</i><b>'+r[1]+'</b></div><div class="vsbtn"><button data-a="again">फिर से खेलें</button><button data-a="go">आगे (<span id="vsn">7</span>s)</button></div>';el.hidden=false;$('banner').textContent='';if(w)fireworks(5000);
 const go=again=>{clearInterval(vsBanner.id);el.hidden=true;$('fwc')&&($('fwc').style.display='none');if(gn!==gen)return;end();if(again){toHome();beginCS(2)}};
 clearInterval(vsBanner.id);vsBanner.id=setInterval(()=>{if(gn!==gen){clearInterval(vsBanner.id);el.hidden=true;return}if(--left<=0)return go(false);$('vsn').textContent=left},1000);el.onclick=e=>{const a=e.target.closest('button');if(a)go(a.dataset.a==='again')}}
function csReport(w,r,T,O={}){const me_=T.find(t=>t.me),RP=()=>(O.br?S.rp:S.crp)||0,again=O.again||(()=>beginCS(2)),pts=O.br?O.pts:(w?40:-15)+STAT.a.n,xp=20+me_.k*10+(w?50:0),coins=200;addXP(w?50:0);
 const i=rankIdx(RP()),lo=RANKS[i][1],hi=RANKS[i+1]?RANKS[i+1][1]:lo+1,stars=Math.min(4,1+Math.floor(3*(RP()-lo)/(hi-lo)));
 const el=$('rep');el.hidden=false;const rank=()=>el.innerHTML='<div class="rankc"><h3>'+RANKS[i][0]+'</h3>'+badge(i,'big')+'<div class="stars">'+'★'.repeat(stars)+'<i>'+'★'.repeat(4-stars)+'</i></div><p>'+(O.lines||(w?'जीत':'हार')+' <b>'+(w?'+40':'-15')+'</b><br>निशाने पर गोली <b>+'+STAT.a.n+'</b>')+'<br>कुल <b>'+(pts>=0?'+':'')+pts+'</b> → '+RP()+' RP</p><button data-a="tbl">आगे ▶</button></div>';
 const rate=t=>Math.max(1,Math.min(15,3+t.k*1.6+t.dmg/400+t.as*.6-t.d*.5)).toFixed(1);
 const tbl=()=>el.innerHTML='<div class="csr"><h2>'+(O.title||(w?'🏆 जीत · BOOYAH!':'हार')+' · '+r[0]+' : '+r[1])+'</h2><table><tr><th>रेटिंग</th><th>खिलाड़ी</th><th>K / D / A</th><th>DMG</th><th></th></tr>'+T.map((t,n)=>'<tr class="t'+t.t+(t.me?' me':'')+'"><td>'+rate(t)+'</td><td>'+(t.mvp?'⭐ ':'')+esc(t.n)+'</td><td>'+t.k+' / '+t.d+' / '+t.as+'</td><td>'+Math.round(t.dmg)+'</td><td>'+(t.me?'':'<button class="like" data-a="like">👍</button>')+'</td></tr>').join('')+'</table><p>Headshot '+STAT.a.h+' · यह मैच कैसा लगा? <span class="fb">'+[1,2,3,4,5].map(n=>'<button data-a="s'+n+'">☆</button>').join('')+'</span></p><button data-a="again">🔁 फिर से खेलें</button> <button data-a="rew">🏠 लॉबी</button></div>';
 const rew=()=>{const D=mDay();el.innerHTML='<div class="rewd"><h3>इनाम</h3><p class="big">🪙 +'+coins+' · ⭐ +'+xp+' XP</p><p>PSB Pass Level <b>'+passLv()+'</b></p><div class="xpb"><s style="width:'+(S.xp||0)%100+'%"></s></div>'+MISSIONS.map(([k,n,need])=>'<div class="rm"><span>'+n+'</span><b>'+Math.min(need,Math.round(D[k]))+' / '+need+'</b></div>').join('')+'<button data-a="ok">ठीक है</button></div>'};
 rank();el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;if(a==='tbl')tbl();else if(a==='like'){b.textContent='👍 1';b.disabled=true}else if(a&&a[0]==='s'&&a.length===2){S.fb=+a[1];save();[...b.parentNode.children].forEach((c,j)=>c.textContent=j<S.fb?'★':'☆');toast('आपकी राय के लिए धन्यवाद!')}else if(a==='again'){toHome();again()}else if(a==='rew')rew();else if(a==='ok'||b.id==='repok')toHome()}}
// ---------- टीम सूची (HP और दूरी) ----------
function teamUI(){const b=$('team'),on=br&&!EDIT&&(br.cs||br.tn>1);b.hidden=!on;if(!on)return;const row=(i,name,hp,knock,dead,dist)=>'<div class="'+(dead?'out':knock?'kn':'')+'"><u class="c'+i+'">'+(i+1)+'</u><span>'+esc(name)+'</span><small>'+(dead?'☠':knock?'KNOCK':dist===null?'':Math.round(dist)+'m')+'</small><i><s style="width:'+Math.max(0,Math.min(100,hp/2))+'%"></s></i></div>';
 b.innerHTML=[row(0,S.name,me.hp,me.knock,me.dead,null),...Object.values(br.ents).filter(e=>e.team===0).map((e,i)=>row(i+1,e.name+(e.bot?' '+(i+1):''),e.hp,e.knock,e.dead,Math.hypot(e.pos.x-me.pos.x,e.pos.z-me.pos.z)))].join('')}
{S.f2=S.f2===undefined?1:S.f2;const f=$('fire2');let id=null,x=0,y=0;
 f.addEventListener('pointerdown',e=>{if(EDIT)return;e.preventDefault();id=e.pointerId;x=e.clientX;y=e.clientY;try{f.setPointerCapture(id)}catch(_){}firing=true;shoot()});
 f.addEventListener('pointermove',e=>{if(e.pointerId!==id||EDIT)return;const k=sens()*1.3;yaw-=(e.clientX-x)*.006*k;pitch=clampP(pitch-(e.clientY-y)*.006*k*(S.inv?-1:1));x=e.clientX;y=e.clientY});
 ['pointerup','pointercancel'].forEach(n=>f.addEventListener(n,e=>{if(e.pointerId===id){id=null;if(!EDIT)firing=false}}));$('f2').checked=!!S.f2}

// ================= आवाज़ =================
function sv(){return (S.vs??100)/100}
function setVol(k,v){S[k]=+v;if(k==='vm'&&mGain)mGain.gain.value=v/100;$(k+'v').textContent=v+'%';save()}
function setTab(t){document.querySelectorAll('#stab button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('#set .spg').forEach(d=>d.hidden=d.dataset.t!==t)}
for(const k of ['vm','vs']){$(k).value=S[k]??100;$(k+'v').textContent=(S[k]??100)+'%'}
// ================= मैच के दौरान सबसे ऊपर notification वाला विज्ञापन =================
const TAD={first:20000,every:75000,show:9000};let tadNext=0,tadEnd=0;
function topAdOff(){tadNext=tadEnd=0;$('tnad').hidden=true;$('tnbox').innerHTML='';$('hud').classList.remove('tn')}
function topAd(){const now=performance.now();if(noSlot()||!playing||noMatchAds()||navigator.onLine===false||S.madS||EDIT)return topAdOff(); // ऊपर वाला स्थायी बैनर चालू हो तो दूसरा ad नहीं
 if(phase!==2||scoped||!$('rnd').hidden){if(tadEnd){tadEnd=0;$('tnad').hidden=true;$('tnbox').innerHTML='';$('hud').classList.remove('tn');tadNext=now+TAD.every}return}
 if(!tadNext)tadNext=now+TAD.first;
 if(tadEnd){if(now>tadEnd)topAdClose()}else if(now>tadNext){$('tnad').hidden=false;$('hud').classList.add('tn');adBanner($('tnbox'));tadEnd=now+TAD.show}}
function topAdClose(){tadEnd=0;tadNext=performance.now()+TAD.every;$('tnad').hidden=true;$('tnbox').innerHTML='';$('hud').classList.remove('tn')}
$('tnx').onclick=topAdClose;
// ================= रोज़ के मिशन =================
const MISSIONS=[['m','2 मैच खेलें',2,100],['k','5 दुश्मन गिराएँ',5,200],['d','1000 damage दें',1000,200],['h','3 headshot लगाएँ',3,150]];
function mDay(){const t=new Date().toDateString();if(!S.day||S.day.t!==t)S.day={t,m:0,k:0,h:0,d:0,got:{}};return S.day}
function missionAdd(a){const D=mDay();for(const k in a)D[k]+=a[k]||0}
function showMissions(){const D=mDay(),b=modal('रोज़ के मिशन');MISSIONS.forEach(([k,n,need,coin])=>{const have=Math.min(need,D[k]),done=have>=need,got=D.got[k],r=document.createElement('div');r.className='msn';
 r.innerHTML='<span><b>'+n+'</b><i><s style="width:'+(100*have/need)+'%"></s></i><small>'+Math.round(have)+' / '+need+' · इनाम '+coin+' Ⓟ</small></span><button'+(done&&!got?'':' disabled')+'>'+(got?'✔ मिल गया':done?'इनाम लें':'बाकी')+'</button>';
 r.lastChild.onclick=()=>{if(D.got[k]||D[k]<need)return;D.got[k]=1;S.coins+=coin;save();refresh();toast('+'+coin+' P-Coins');showMissions()};b.appendChild(r)});
 line(b,'हर दिन नए सिरे से शुरू होते हैं')}
// ================= गोल Emote Wheel =================
function emoteWheel(p){const n=p.children.length;[...p.children].forEach((b,i)=>{const ring=n>8&&i>=8?1:0,cnt=ring?n-8:Math.min(n,8),a=(ring?i-8:i)/cnt*6.283-1.5708,r=ring?44:n>8?26:36;
 const [ic,...nm]=b.textContent.split(' ');b.innerHTML='<i>'+ic+'</i><small>'+nm.join(' ')+'</small>';b.style.left=(50+r*Math.cos(a))+'%';b.style.top=(50+r*Math.sin(a))+'%'});
 const x=document.createElement('button');x.className='wx';x.textContent='✖';x.onclick=()=>p.hidden=true;p.appendChild(x)}
// ================= टीम बुलावा =================
let ivT=0;
function showInvite(name){let left=4;$('ivn').textContent=name;$('ivav').textContent=(name||'?').trim().charAt(0).toUpperCase();$('ivs').textContent=left+' s';$('inv').hidden=false;clearInterval(ivT);ivT=setInterval(()=>{if($('inv').hidden)return clearInterval(ivT);$('ivs').textContent=--left+' s';if(left<=0){clearInterval(ivT);$('inv').hidden=true}},1000)}

// ================= v4 : मैच के अंदर =================
let kfBy=null,kfAt=0,trainNext=false;
const el4=(id,parent,html,tag='div')=>{const d=document.createElement(tag);d.id=id;d.hidden=true;d.innerHTML=html||'';parent.appendChild(d);return d};
el4('kfeed',$('hud')).hidden=false;el4('marks',$('hud')).hidden=false;el4('dmgn',$('hud')).hidden=false;el4('streak',$('hud'));el4('rint',$('hud'));el4('chatm',$('hud'));el4('clog',$('hud')).hidden=false;el4('vsx',document.body);el4('squad',document.body);
for(const[id,ic,lbl]of[['ping','📍','निशान'],['chat','💬','मैसेज'],['flash','⚡','फ़्लैश'],['smoke','🌫','स्मोक'],['mush','🍄','मशरूम']]){const b=el4(id,$('hud'),ic+'<small></small>','button');b.className='hb';b.setAttribute('aria-label',lbl);b.hidden=false}
function feedLine(k,g,v){if(!k&&!v)return;const d=document.createElement('p');d.innerHTML=k?'<b>'+esc(k)+'</b> '+(g?'['+esc(g)+']':'➜')+' <span>'+esc(v)+'</span>':'☠ <span>'+esc(v)+'</span>';const f=$('kfeed');f.appendChild(d);while(f.children.length>4)f.firstChild.remove();setTimeout(()=>d.remove(),4500)}
{const bd=brDamage;brDamage=function(e,d){const was=e.dead,kn=e.knock;bd(e,d);if(!br||!((!was&&e.dead)||(!kn&&e.knock)))return;const now=performance.now(),mine=now-(e.hitBy||0)<150,bot=kfBy&&now-kfAt<30?kfBy:null;
  if(bot){feedLine(bot.name,'',e.name);if(bot.team===0&&now-(e.hitBy||0)<5000){br.as=(br.as||0)+1}else if(bot.team===0)0}else if(mine)feedLine(S.name,GUNS[me.gun].n,e.name);else if(e.dead)feedLine('','',e.name);
  if(br.net===null&&!br.train&&e.team===0&&e.dead)chatAdd(e.name,'मैं गिर गया!')}}
{const he=hurtE;hurtE=function(e,d){e.hitBy=performance.now();he(e,d)}}
// लगातार kill की घोषणा
let stk=0,stkAt=0,lastKills=0,lastHp=200;
const STREAK=['','','डबल किल!','ट्रिपल किल!','क्वाड्रा किल!','कमाल! 5 किल'];
function announce(t){const a=$('streak');a.textContent=t;a.hidden=false;clearTimeout(announce.t);announce.t=setTimeout(()=>a.hidden=true,1800);try{if(S.kv!==0){tone(520,780,.18,.25,'square');tone(780,1040,.22,.22,'triangle')}}catch(e){}}
const buzz=ms=>{if(S.vib!==0&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};
{const hm=hitMark;hitMark=function(head,d){hm(head,d);if(S.dn===0)return;const n=document.createElement('b');n.textContent=Math.round(d);n.className=head?'h':'';n.style.left=(50+rnd()*8-4)+'%';$('dmgn').appendChild(n);setTimeout(()=>n.remove(),600)}}
// ---------- निशान (ping) और बातचीत ----------
let PING=null;
function ping_(){if(!playing||phase!==2||!R)return;updateCam();ray.setFromCamera({x:0,y:0},cam);const foes=br?Object.values(br.ents).filter(e=>!e.dead&&foe(e)):[];const h=ray.intersectObjects([...wallM,...foes.flatMap(e=>e.g.hit||[])])[0];
 const pt=h&&h.point?h.point.clone():me.pos.clone().add(V(-Math.sin(yaw)*20,0,-Math.cos(yaw)*20));const enemy=!!(h&&h.object.userData.e);PING={p:pt,enemy,t:performance.now()+8000};sfx(1400,.1,.3);
 chatAdd(S.name,enemy?'दुश्मन यहाँ है!':'यहाँ चलो');if(br)for(const e of Object.values(br.ents))if(e.bot&&e.team===0){e.wx=pt.x+rnd()*4-2;e.wz=pt.z+rnd()*4-2}}
const CHATS=['मेरे पीछे आओ','मदद करो!','दुश्मन सामने है','रुको','हमला करो!','शाबाश!'];
function chatAdd(n,t){const d=document.createElement('p');d.innerHTML='<b>'+esc(n)+':</b> '+esc(t);const f=$('clog');f.appendChild(d);while(f.children.length>3)f.firstChild.remove();setTimeout(()=>d.remove(),5000)}
function say4(i){$('chatm').hidden=true;chatAdd(S.name,CHATS[i]);if(!br)return;if(br.net&&br.ally)db.ref(`br/rooms/${br.net}/h/${br.ally}`).push({msg:CHATS[i]}).catch(dbe);
 const B=Object.values(br.ents).filter(e=>e.bot&&e.team===0&&!e.dead);if(i<2)B.forEach(e=>{e.wx=me.pos.x+rnd()*4-2;e.wz=me.pos.z+rnd()*4-2});if(B.length&&i<5)setTimeout(()=>br&&chatAdd(B[0].name,'ठीक है!'),900)}
$('chatm').innerHTML=CHATS.map((c,i)=>'<button onclick="say4('+i+')">'+c+'</button>').join('');
// ---------- फ़्लैश / स्मोक / मशरूम ----------
function lob(kind){if(!br||phase!==2||me.dead||me.knock)return;if(!(me[kind]>0))return toast('ख़त्म');
 if(kind==='mush'){if(me.hp>=200)return toast('HP पूरी है');me.mush--;me.hp=Math.min(200,me.hp+60);hudT=0;sfx(700,.2,.3);return}
 me[kind]--;hudT=0;const s0=sc,g0=gen,from=me.pos.clone().add(V(0,(me.y||0)+1.5,0)),to=V(me.pos.x-Math.sin(yaw)*13,.4,me.pos.z-Math.cos(yaw)*13),m=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),new THREE.MeshBasicMaterial({color:kind==='flash'?0xffffff:0x99a3ad}));m.position.copy(from);s0.add(m);const t0=performance.now();
 (function f(){const k=Math.min(1,(performance.now()-t0)/800);if(g0!==gen)return s0.remove(m);m.position.set(from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*k+Math.sin(k*Math.PI)*3,from.z+(to.z-from.z)*k);if(k<1)return requestAnimationFrame(f);s0.remove(m);if(!br)return;
  if(kind==='flash'){sfx(3000,.3,.6);let n=0;for(const e of Object.values(br.ents))if(foe(e)&&!e.dead&&Math.hypot(e.pos.x-to.x,e.pos.z-to.z)<9){e.blind=performance.now()+3000;n++}if(n)announce('⚡ '+n+' दुश्मन अंधे!')}
  else{const c=new THREE.Mesh(new THREE.SphereGeometry(3.6,18,14),new THREE.MeshBasicMaterial({color:0xb9c0c8,transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide}));c.position.set(to.x,1.6,to.z);s0.add(c);const q={x:to.x,y:1.6,z:to.z,s:s0,m:c};(br.smk=br.smk||[]).push(q);setTimeout(()=>{s0.remove(c);if(br&&br.smk)br.smk=br.smk.filter(o=>o!==q)},9000)}})()}
{const ls=los;los=function(a,b){if(br&&br.smk&&br.smk.length){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=dx*dx+dy*dy+dz*dz||1;for(const q of br.smk){const t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy+(q.z-a.z)*dz)/L));if(Math.hypot(a.x+dx*t-q.x,a.y+dy*t-q.y,a.z+dz*t-q.z)<3.4)return false}}return ls(a,b)}}
for(const k of['flash','smoke','mush'])$(k).addEventListener('pointerdown',e=>{if(EDIT)return;e.preventDefault();lob(k)});
$('ping').addEventListener('pointerdown',e=>{if(EDIT)return;e.preventDefault();ping_()});
$('chat').addEventListener('pointerdown',e=>{if(EDIT)return;e.preventDefault();$('chatm').hidden=!$('chatm').hidden});
// ---------- राउंड की शुरुआत का बैनर ----------
{const rd=csReady;csReady=function(){const was=br&&br.cs&&phase===0;rd();if(!was||br.train)return;const t=br.cs.score,b=$('rint');b.innerHTML='<h2>राउंड '+br.round+'</h2><p>'+(t[0]===3&&t[1]===3?'आख़िरी राउंड!':t[0]===3?'मैच पॉइंट!':t[1]===3?'बचाओ!':'4 राउंड जीतने वाली टीम विजेता')+'</p>';b.hidden=false;clearTimeout(say4.r);say4.r=setTimeout(()=>b.hidden=true,2200)}}
{const cr=csRound;csRound=function(){if(br&&br.smk){br.smk.forEach(q=>q.s.remove(q.m));br.smk=[]}PING=null;$('kfeed').innerHTML='';cr()}}
// ---------- हर frame: निशान, दूरी, red-dot, घोषणाएँ ----------
const PV=new THREE.Vector3();
function mark(x,y,z,cls,text){if(!cam||!PV.project)return'';PV.set(x,y,z).project(cam);if(PV.z>1||Math.abs(PV.x)>1||Math.abs(PV.y)>1)return'';return'<span class="'+cls+'" style="left:'+((PV.x+1)*50).toFixed(1)+'%;top:'+((1-PV.y)*50).toFixed(1)+'%">'+text+'</span>'}
let mkAt=0;
function fx4(){requestAnimationFrame(fx4);if(!playing){if(!$('squad').hidden&&!cntId)$('squad').hidden=true;return}const now=performance.now();if(now<mkAt)return;mkAt=now+50;
 if(S.fps&&R&&!R._cap){const rr=R.render.bind(R);let t=0;R._cap=1;R.render=(a,c)=>{if(playing&&a===sc&&S.fps&&S.fps<60){const n=performance.now();if(n-t<1000/S.fps-4)return;t=n}rr(a,c)}}
 let h='';if(br&&(br.cs||br.tn>1))Object.values(br.ents).filter(e=>e.team===0&&!e.dead).forEach((e,i)=>{h+=mark(e.pos.x,(e.y||0)+2.3,e.pos.z,'al'+(e.knock?' kn':''),(e.knock?'✚ ':'▼ ')+Math.round(Math.hypot(e.pos.x-me.pos.x,e.pos.z-me.pos.z))+'m')});
 if(PING){if(now>PING.t)PING=null;else h+=mark(PING.p.x,PING.p.y+1,PING.p.z,PING.enemy?'pg en':'pg',(PING.enemy?'⚠':'📍')+' '+Math.round(Math.hypot(PING.p.x-me.pos.x,PING.p.z-me.pos.z))+'m')}
 $('marks').innerHTML=h;$('sco').classList.toggle('rd',me.gun!==5);
 const k=br?br.kills:0;if(k>lastKills){stk=now-stkAt<10000?stk+1:1;stkAt=now;buzz(60);if(stk>1)announce(STREAK[Math.min(5,stk)])}lastKills=k;
 if(me.hp<lastHp-.5)buzz(30);lastHp=me.hp;
 for(const n of['flash','smoke','mush']){const b=$(n),c=br&&me[n]||0;b.hidden=!(c>0)&&!EDIT;b.lastChild.textContent=c}
 $('ping').hidden=$('chat').hidden=!br;if(!br)$('chatm').hidden=true;
 if(br&&!br.cs&&S.ap&&br.near&&me.guns.filter(i=>i<NG).length<2)pickGun()}
requestAnimationFrame(fx4);
{const tl=toLobby;toLobby=function(){if(br&&br.train&&STAT)STAT.saved=1;tl();PING=null;lastKills=0;$('kfeed').innerHTML=$('clog').innerHTML=$('marks').innerHTML='';for(const i of['chatm','streak','rint','vsx','squad'])$(i).hidden=true;clearInterval(vsBanner.id)}}
// ================= v4 : Training Ground =================
function training(){if(playing||banned||cntId||brWait)return;$('maps').hidden=true;mmStop&&mmStop();const n=csN,p=party;csN=4;party=null;trainNext=true;beginCSNow(2,null);csN=n;party=p;trainNext=false;if(br&&br.train){toast('🎯 Training: सब सामान मुफ़्त · बाहर निकलने के लिए ⚙ → ✖ Exit');cdT=.5}}
{const bb=brBots;brBots=function(...a){if(br&&br.train)return;bb(...a)}}
{const cf=csFinish;csFinish=function(win){if(!br.train)return cf(win);if(br.respawn)return;const cur=br;br.respawn=setTimeout(()=>{if(br!==cur)return;br.respawn=0;Object.values(br.ents).forEach(e=>{Object.assign(e,{hp:200,dead:false,knock:false,die:0});e.g.visible=true});Object.assign(me,{hp:200,dead:false,knock:false});me.g.visible=true;$('banner').textContent=''},1800)}}
// ================= v4 : सेटिंग "खेल" =================
{const tab=document.createElement('button');tab.dataset.t='g';tab.textContent='🎯 खेल';tab.onclick=()=>setTab('g');$('stab').appendChild(tab);
 const pg=document.createElement('div');pg.className='spg';pg.dataset.t='g';pg.hidden=true;$('stab').parentNode.insertBefore(pg,$('set').querySelector('.card>button'));
 const opt=(key,label,def,list)=>'<div class="opt"><span>'+label+'</span><div>'+list.map(([v,t])=>'<button data-k="'+key+'" data-v="'+v+'" class="'+((S[key]??def)==v?'on':'')+'">'+t+'</button>').join('')+'</div></div>';
 var drawOpt=()=>pg.innerHTML=opt('ct','Crosshair',0,[[0,'नया'],[1,'क्लासिक'],[2,'डॉट']])+opt('dn','Damage के अंक',1,[[0,'बंद'],[1,'चालू']])+opt('vib','Vibration',1,[[0,'बंद'],[1,'चालू']])+opt('kv','Kill घोषणा की आवाज़',1,[[0,'बंद'],[1,'चालू']])+opt('ap','बंदूक Auto-pickup (BR)',0,[[0,'बंद'],[1,'चालू']])+opt('jf','जॉयस्टिक',1,[[0,'एक जगह'],[1,'अँगूठे के नीचे']])+opt('jr','पूरा आगे धकेलने पर भागना',1,[[0,'बंद'],[1,'चालू']])+opt('f2s','बायाँ फ़ायर',0,[[0,'हमेशा'],[1,'सिर्फ़ Scope में']])+opt('fps','FPS',60,[[30,'30'],[45,'45'],[60,'हाई']])+opt('ssc','Scope sensitivity',100,[[50,'धीमी'],[100,'सामान्य'],[150,'तेज़']])
  +'<b>HUD Layout</b><div class="huds">'+[1,2,3,4].map(n=>'<button data-hud="'+n+'">HUD '+n+'</button>').join('')+'<button data-hud="5">PSB पुराना</button><button data-hud="0">मेरा पुराना</button></div><button data-rec="1">'+(REC?'⏹ Recording रोकें और save करें':'⏺ Screen Recording (सिर्फ़ 3D दृश्य)')+'</button>';
 pg.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k){S[b.dataset.k]=+b.dataset.v;save();crossType();drawOpt()}else if(b.dataset.hud!==undefined)hudPreset(+b.dataset.hud);else if(b.dataset.rec)record()}}
function crossType(){const c=$('cross');c.classList.toggle('ct1',S.ct===1);c.classList.toggle('ct2',S.ct===2)}
const HUDS={1:{},2:{fire:['6%','62%'],joy:['70%','60%'],jump:['26%','80%'],crouch:['18%','60%'],run:['26%','45%'],scope:['4%','42%']},3:{scope:['80%','30%'],jump:['90%','30%'],crouch:['70%','30%'],fire2:['3%','30%'],fire:['80%','60%']},4:{fire:['82%','70%'],jump:['92%','56%'],crouch:['92%','84%'],scope:['82%','52%'],gloo:['66%','80%'],nade:['74%','84%']}};
function hudPreset(n){Object.keys(HUDS).forEach(k=>Object.keys(HUDS[k]).forEach(i=>{const e=$(i);e.style.left=e.style.top=e.style.right=e.style.bottom=''}));for(const i of Object.keys(S.pos||{})){const e=$(i);if(e)e.style.left=e.style.top=e.style.right=e.style.bottom=''}
 S.pos=JSON.parse(JSON.stringify(HUDS[n]));S.lay=4;save();if(playing)applyLayout();toast('HUD '+n+' लग गया')}
let REC=null;
function record(){if(REC){REC.stop();return}const c=R&&R.domElement;if(!playing||!c||!c.captureStream||!window.MediaRecorder)return toast('Recording मैच के अंदर, Chrome में चलती है');
 const chunks=[],m=new MediaRecorder(c.captureStream(30));m.ondataavailable=e=>chunks.push(e.data);m.onstop=()=>{REC=null;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));a.download='PSB-Arena-'+Date.now()+'.webm';a.click();toast('Video save हो गया');drawOpt()};m.start();REC=m;setTimeout(()=>{if(REC===m)m.stop()},60000);toast('⏺ Recording शुरू (ज़्यादा से ज़्यादा 1 मिनट)');drawOpt()}
drawOpt();crossType();
// ================= v4 : लॉबी =================
function addXP(n){S.xp=(S.xp||0)+n;save()}
const passLv=()=>Math.floor((S.xp||0)/100)+1;
{const ma=missionAdd;missionAdd=function(a){ma(a);addXP((a.m||0)*20+(a.k||0)*10)}}
function showPass(){const b=modal('PSB PASS · Level '+passLv()+' · '+(S.xp||0)%100+'/100 XP');S.pass=S.pass||{};for(let l=2;l<=15;l++){const sk=l%5===0,c=l*30,got=S.pass[l],ok=passLv()>=l,d=document.createElement('div');d.className='pass'+(ok?' ok':'');d.innerHTML='<b>Lv '+l+'</b><span>'+(sk?'🔫 Gun Skin':'🪙 '+c+' P-Coins')+'</span><button'+(ok&&!got?'':' disabled')+'>'+(got?'✔':ok?'लें':'🔒')+'</button>';
 d.lastChild.onclick=()=>{if(S.pass[l]||passLv()<l)return;S.pass[l]=1;const r=sk?givePrize([0,0,0,0,'s']):(S.coins+=c,c+' P-Coins');save();refresh();toast('मिला: '+r);showPass()};b.appendChild(d)}line(b,'मैच खेलने और kill करने से XP मिलती है')}
// रोज़ आने का इनाम (7 दिन)
const DAILY=[100,150,200,250,300,400,0];
function dailyGift(){const t=new Date().toDateString();if(S.daily===t)return;const y=new Date(Date.now()-864e5).toDateString(),day=S.daily===y?(S.streak||0)%7+1:1,b=modal('Welcome! रोज़ का इनाम');
 const g=document.createElement('div');g.className='days';g.innerHTML=DAILY.map((c,i)=>'<span class="'+(i+1<day?'got':i+1===day?'now':'')+'"><b>दिन '+(i+1)+'</b>'+(c?'🪙 '+c:'🔫 Skin')+'</span>').join('');b.appendChild(g);
 const x=document.createElement('button');x.textContent='इनाम लें';x.onclick=()=>{if(S.daily===t)return;S.daily=t;S.streak=day;const r=DAILY[day-1]?(S.coins+=DAILY[day-1],DAILY[day-1]+' P-Coins'):givePrize([0,0,0,0,'s']);save();refresh();$('md').hidden=true;toast('मिला: '+r)};b.appendChild(x)}
function showEvent(){const b=modal('🎉 इवेंट'),d=document.createElement('div');d.className='evban';d.innerHTML='<h2>फ़्री GUN SKIN</h2><p>लगातार 7 दिन आइए, सातवें दिन मुफ़्त gun skin<br>आपका क्रम: <b>'+(S.streak||0)+' / 7</b></p>';b.appendChild(d);line(b,'रोज़ के मिशन पूरे करके सिक्के कमाएँ','देखें',showMissions);line(b,'PSB Pass के इनाम','खोलें',showPass)}
setInterval(()=>{const g=$('gob');if(playing||cntId||!S.terms||S.daily===new Date().toDateString()||!g||!g.offsetParent||!$('md').hidden)return;const r=g.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(top&&g.contains(top)&&!dailyGift.seen){dailyGift.seen=1;dailyGift()}},2000);
// PRESET स्क्रीन
const AVA=['🦁','🐯','🦅','🐺','🔥','⚡','👑','💀'];
const presetName=p=>p?((p.ch&&CHARS[p.ch]?CHARS[p.ch][1]:'★')+' '+GUNS[p.side].n):'खाली';
function usePreset(p){if(!p)return;if(!p.ch||S.chars.includes(p.ch))S.ch=p.ch;if(SIDES.includes(p.side))S.side=p.side;if(S.own.includes(p.eq))S.eq=p.eq;save()}
function showPresets(){const b=modal('PRESET');S.presets=S.presets||[];for(let i=0;i<5;i++){const p=S.presets[i],d=document.createElement('div');d.className='prs';d.innerHTML='<b>'+(i+1)+'</b><span>'+(p?presetName(p)+' · '+(OUT[p.eq]||OUT[0])[2]:'खाली')+'</span><button>अभी वाला save करें</button><button'+(p?'':' disabled')+'>लगाएँ</button>';
  d.children[2].onclick=()=>{S.presets[i]={ch:S.ch,side:sideGun(),eq:S.eq};save();showPresets()};d.children[3].onclick=()=>{usePreset(S.presets[i]);paintPrev();toast('Preset '+(i+1)+' लग गया')};b.appendChild(d)}
 line(b,'नया Skill character लेना है?','STORE खोलें',()=>{$('md').hidden=true;openShop('char')});const a=document.createElement('div');a.className='avas';a.innerHTML='प्रोफ़ाइल अवतार: ';AVA.forEach(c=>{const x=document.createElement('button');x.textContent=c;x.className=S.ava===c?'on':'';x.onclick=()=>{S.ava=c;save();avatar();showPresets()};a.appendChild(x)});b.appendChild(a)}
function avatar(){if(!S.ava)return;document.documentElement.style.setProperty('--ava','"'+S.ava+'"');document.body.classList.add('hasava')}
avatar();
{const bt=[...document.querySelectorAll('#bbar button')].find(b=>/PRESET/.test(b.textContent));if(bt)bt.onclick=showPresets}
// मैच से पहले टीम के card
function showSquad(){const names=[[S.name,passLv()],...(party?[[party.pname||'दोस्त','?']]:[])];const tn=sel[0]==='c'?csN:sel==='br'?teamN:1;while(names.length<tn)names.push(['Team '+names.length,'BOT']);
 $('squad').innerHTML=names.slice(0,4).map(([n,l],i)=>'<div class="c'+i+'"><i>'+(i===0&&S.ava?S.ava:n.charAt(0).toUpperCase())+'</i><b>'+esc(n)+'</b><small>'+(l==='BOT'?'Bot साथी':'Level '+l)+'</small>'+(i===0?'<small>'+((S.ts||{}).k||0)+' kills · '+((S.ts||{}).m||0)+' मैच</small>':'')+'</div>').join('');$('squad').hidden=false}
{const pt=preTimer;preTimer=function(run,can){const was=cntId;pt(()=>{$('squad').hidden=true;run()},can);if(cntId&&cntId!==was)showSquad()}}
// टीम बुलावा: जवाब और 5 मिनट के लिए रोकना
const BLOCK={};
{const q=document.createElement('select');q.id='ivq';q.innerHTML=['अभी मन नहीं है','बाद में खेलेंगे','मैच में हूँ'].map(t=>'<option>'+t+'</option>').join('');const l=document.createElement('label');l.innerHTML='<input type="checkbox" id="ivblock"> 5 मिनट तक इसका बुलावा न दिखे';$('inv').append(q,l)}
$('ivr').onclick=()=>{if($('ivblock').checked&&showInvite.from)BLOCK[showInvite.from]=Date.now()+3e5;$('inv').hidden=true;toast('मना किया: '+$('ivq').value)};

// ================= वीडियो जैसे कंट्रोल =================
function stickRun(mx,mz,L){return S.jr!==0&&!scoped&&!firing&&!me.crouch&&!me.prone&&L>.92&&mz<-.7}
for(const[id,ic,lbl]of[['qsw','🔫','बंदूक बदलें'],['rld','⟳','Reload'],['eye','👁','चारों तरफ़ देखें'],['bag','🎒','बैग']]){const b=el4(id,$('hud'),ic+'<small></small>','button');b.className='hb';b.setAttribute('aria-label',lbl);b.hidden=false}
el4('rring',$('hud'));el4('bagp',$('hud'));
const HB=(id,f)=>$(id).addEventListener('pointerdown',e=>{if(EDIT)return;e.preventDefault();f(e)});
HB('qsw',()=>{if(!playing)return;const L=me.guns.filter(i=>!GUNS[i].melee);if(!L.length)return;sw(L[(L.indexOf(me.gun)+1)%L.length])});
HB('rld',()=>{if(!playing||phase!==2||GUNS[me.gun].melee||me.reload>0)return;if(me.ammo[me.gun]>=GUNS[me.gun].m)return toast('मैगज़ीन पूरी है');if(!finite()||me.res[me.gun]>0){me.reload=1.3;try{reloadSfx()}catch(e){}}else toast('गोलियाँ ख़त्म')});
// फ़्री-लुक: कैमरा घूमे, चलने की दिशा न बदले
const FL={id:null,x:0,y:0,y0:0,p0:0};
{const b=$('eye');HB('eye',e=>{FL.id=e.pointerId;FL.x=e.clientX;FL.y=e.clientY;FL.y0=FL.p0=0;try{b.setPointerCapture(e.pointerId)}catch(_){}});
 b.addEventListener('pointermove',e=>{if(e.pointerId!==FL.id)return;const k=sens()*1.3;FL.y0-=(e.clientX-FL.x)*.008*k;FL.p0-=(e.clientY-FL.y)*.006*k;FL.x=e.clientX;FL.y=e.clientY});
 ['pointerup','pointercancel'].forEach(n=>b.addEventListener(n,()=>{FL.id=null;FL.y0=FL.p0=0}));
 const u=updateCam;updateCam=function(dt){if(!FL.y0&&!FL.p0)return u(dt);const y=yaw,p=pitch;yaw+=FL.y0;pitch=clampP(pitch+FL.p0);u(dt);yaw=y;pitch=p}}
HB('bag',()=>{const p=$('bagp');if(!p.hidden){p.hidden=true;return}const row=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>',n=v=>v>=99?'∞':v||0;
 p.innerHTML='<h4>🎒 बैग</h4>'+me.guns.filter(i=>i!==FIST).map(i=>row(GUNS[i].n,GUNS[i].melee?'—':me.ammo[i]+(finite()?' / '+(me.res[i]||0):' / ∞'))).join('')+row('✚ मेडकिट',n(me.med))+row('💉 इंजेक्शन',n(me.smed))+row('🧊 Gloo',n(me.glc))+row('💣 ग्रेनेड',n(me.nade))+(br?row('⚡ फ़्लैश',n(me.flash))+row('🌫 स्मोक',n(me.smoke))+row('🍄 मशरूम',n(me.mush))+(br.cs?row('🦺 वेस्ट','LV '+(me.vest||0))+row('⛑ हेलमेट','LV '+(me.helm||0))+row('💵 कैश','$'+br.cash):''):'')+'<button onclick="$(\'bagp\').hidden=true">बंद करें</button>';p.hidden=false});
{function fx5(){requestAnimationFrame(fx5);if(!playing){$('bagp').hidden=true;$('rring').hidden=true;return}
 $('run').classList.toggle('going',!!(me.run||(me.sp>6)));
 const r=$('rring');if(me.reload>0){r.hidden=false;r.style.background='conic-gradient(#fff '+Math.round((1-me.reload/1.3)*360)+'deg,#fff3 0)'}else r.hidden=true}
 requestAnimationFrame(fx5)}
// नया (वीडियो जैसा) लेआउट एक बार लगता है; आपका पुराना लेआउट "HUD मेरा पुराना" से वापस आता है
if(S.lay!==4){if(S.pos&&Object.keys(S.pos).length)S.posOld=S.pos;S.pos={};S.sz={};S.lay=4;save()}
{const h=document.querySelector('#set .huds');}
{const hp=hudPreset;hudPreset=function(n){if(n===0){if(!S.posOld)return toast('पुराना सेव लेआउट नहीं है');hp(1);S.pos=JSON.parse(JSON.stringify(S.posOld));save();if(playing)applyLayout();return toast('आपका पुराना लेआउट लग गया')}document.body.classList.toggle('hudold',n===5);hp(n===5?1:n);S.hudc=n===5?1:0;save()}}
document.body.classList.toggle('hudold',!!S.hudc);

// ================= तीन Luck Spin इवेंट =================
let luckTab=0;
const LTABS=[['सामान्य',200,LUCK.slice()],['🔫 हथियार',300,[['Gun Skin',30,'#e0662a',0,'s'],['100 Ⓟ',30,'#2f7fb0',100],['Parachute',10,'#2e8b46',0,'a'],['200 Ⓟ',20,'#1f9a7a',200],['500 Ⓟ',10,'#d99a12',500]]],['👕 फ़ैशन',300,[['कपड़े',25,'#c0392b',0,'o'],['Emote',25,'#8e44ad',0,'e'],['Gloo Skin',15,'#3fb6e0',0,'g'],['100 Ⓟ',25,'#2f7fb0',100],['500 Ⓟ',10,'#d99a12',500]]]];
{const d=document.createElement('div');d.id='ltabs';d.innerHTML=LTABS.map((t,i)=>'<button data-i="'+i+'">'+t[0]+'</button>').join('');$('luck').querySelector('.lhead').after(d);
 d.onclick=e=>{const b=e.target.closest('button');if(!b||lbusy)return;luckTab=+b.dataset.i;LUCK.splice(0,LUCK.length,...LTABS[luckTab][2]);openLuck()};
 const ol=openLuck;openLuck=function(){ol();[...d.children].forEach((b,i)=>b.classList.toggle('on',i===luckTab))}}
// ================= PET और गाड़ी का रंग =================
const PETS=[['कोई नहीं',0,''],['🦊 लोमड़ी',800,'मेडकिट पर +20 HP ज़्यादा'],['🦉 उल्लू',1200,'हर kill पर +25 HP']];
const CARC=[['असली रंग',0,null],['काली',300,0x16181c],['गुलाबी',300,0xe0468a],['सुनहरी',600,0xd9a21b],['हरी',300,0x1f8f55]];
S.pets=S.pets||[0];S.cars=S.cars||[0];
function showGarage(){const b=modal('PET और गाड़ी');const sec=(t,list,key,own,desc)=>{line(b,t);list.forEach((it,i)=>{const d=document.createElement('div');d.className='prs';const has=S[own].includes(i),on=(S[key]||0)===i;d.innerHTML='<span>'+it[0]+(desc&&it[2]?' · <small>'+it[2]+'</small>':'')+'</span><button>'+(on?'✔ लगा है':has?'लगाएँ':'Ⓟ '+it[1])+'</button>';
  d.lastChild.onclick=()=>{if(!S[own].includes(i)){if(S.coins<it[1])return toast('Coins कम हैं');S.coins-=it[1];S[own].push(i)}S[key]=i;save();refresh();showGarage()};b.appendChild(d)})};
 sec('— साथी PET —',PETS,'pet','pets',true);sec('— गाड़ी का रंग (Battle Royale) —',CARC,'carc','cars')}
{const mc=mkCar;mkCar=function(x,z,a,col){const c=CARC[S.carc||0][2];mc(x,z,a,c===null?col:c)}}
let PET=null,petHeal=0,petKills=0;
function mkPet(t){const g=new THREE.Group(),M=c=>new THREE.MeshLambertMaterial({color:c}),A=(geo,c,x,y,z,rx=0)=>{const o=new THREE.Mesh(geo,M(c));o.position.set(x,y,z);o.rotation.x=rx;g.add(o)},B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
 if(t===1){A(B(.26,.24,.5),0xe8772a,0,.34,0);A(B(.22,.2,.22),0xe8772a,0,.54,.3);A(B(.1,.08,.14),0xffffff,0,.5,.45);for(const s of[-1,1]){A(new THREE.CylinderGeometry(0,.06,.14,6),0x5a2a10,s*.08,.71,.28);A(B(.07,.22,.07),0x5a2a10,s*.09,.11,.17);A(B(.07,.22,.07),0x5a2a10,s*.09,.11,-.17)}A(new THREE.CylinderGeometry(0,.11,.5,8),0xffb066,0,.44,-.46,-1.9)}
 else{A(new THREE.SphereGeometry(.17,10,8),0x7a5a3a,0,0,0);A(new THREE.SphereGeometry(.13,10,8),0xc9a77a,0,.2,.03);for(const s of[-1,1]){A(new THREE.SphereGeometry(.04,6,6),0xffd21f,s*.06,.22,.15);A(B(.3,.03,.18),0x5a3f28,s*.26,.03,0)}}
 return g}
function petTick(){if(!playing){PET=null;return}const t=S.pet||0;if(!t)return;
 if(!PET||PET.sc!==sc||PET.t!==t){if(PET)PET.sc.remove(PET.g);PET={g:mkPet(t),sc,t};sc.add(PET.g);PET.g.position.set(me.pos.x+1,0,me.pos.z+1);petKills=br?br.kills:0}
 const g=PET.g,yy=me.yaw,tx=me.pos.x+Math.cos(yy)*.9+Math.sin(yy)*.5,tz=me.pos.z-Math.sin(yy)*.9+Math.cos(yy)*.5,ty=(me.y||0)+(t===2?2+Math.sin(performance.now()/300)*.12:0),dx=tx-g.position.x,dz=tz-g.position.z;
 if(Math.hypot(dx,dz)>.15)g.rotation.y=Math.atan2(dx,dz);const k=Math.hypot(dx,dz)>15?1:.12;g.position.x+=dx*k;g.position.z+=dz*k;g.position.y+=(ty-g.position.y)*.3;g.visible=!me.dead&&!scoped;
 if(t===1&&petHeal>0&&me.heal<=0&&!me.dead)me.hp=Math.min(200,me.hp+20);petHeal=me.heal;
 if(t===2&&br){if(br.kills>petKills&&me.hp>0)me.hp=Math.min(200,me.hp+25);petKills=br.kills}}
// ================= Big Head और Social Island =================
function toggleBig(){S.big=S.big?0:1;save();$('bigb').textContent='Big Head: '+(S.big?'On':'Off')}
function bigHeads(){if(!S.big||!br)return;for(const e of Object.values(br.ents)){if(e.bh)continue;e.bh=1;e.g.children.forEach(c=>{if(c.position.y>1.6){c.scale.multiplyScalar(1.9);c.position.x*=1.9;c.position.z*=1.9;c.position.y=1.74+(c.position.y-1.74)*1.9+.16}})}}
function social(){training();if(!br||!br.train)return;br.social=1;for(const e of Object.values(br.ents))if(e.team===1){e.dead=true;e.g.visible=false}toast('🏝 Social Island: घूमिए, इमोट कीजिए, कोई लड़ाई नहीं')}
{const cf=csFinish;csFinish=function(w){if(br&&br.social)return;cf(w)}}
function fx6(){requestAnimationFrame(fx6);petTick();bigHeads();if(VC&&!voicePeer())voiceOff();$('mic').hidden=!voicePeer();$('mic').classList.toggle('on',!!VC)}
// ================= टीम वाली आवाज़ (सिर्फ़ party के दोस्त से) =================
let VC=null;
const voicePeer=()=>party&&party.pid||br&&br.ally||null;
async function voice(){if(VC)return voiceOff();const pid=voicePeer();if(!pid)return toast('पहले दोस्त के साथ team बनाएँ');if(!db||!navigator.mediaDevices||!window.RTCPeerConnection)return toast('इस phone/browser में voice नहीं चलती');
 let mic;try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){return toast('Mic की अनुमति नहीं मिली')}
 const key='br/voice/'+[uid,pid].sort().join('_'),ref=db.ref(key),caller=uid<pid,pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]}),au=new Audio();au.autoplay=true;
 const me_=VC={pc,mic,ref,key,au,seen:''};mic.getTracks().forEach(t=>pc.addTrack(t,mic));pc.ontrack=e=>{au.srcObject=e.streams[0];au.play().catch(()=>{});toast('🎙 आवाज़ जुड़ गई')};
 const full=()=>new Promise(k=>{if(pc.iceGatheringState==='complete')return k();const t=setTimeout(k,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);k()}})});
 const t0=Date.now();if(caller)await db.ref(key+'/o').remove();await db.ref(key+'/a').remove();await db.ref(key+'/w/'+uid).set(t0);
 ref.on('value',async s=>{if(VC!==me_)return;const v=s.val()||{};try{
  if(caller){const w=v.w&&v.w[pid];if(w&&me_.seen!=='o'+w&&pc.signalingState==='stable'&&!pc.currentRemoteDescription){me_.seen='o'+w;await pc.setLocalDescription(await pc.createOffer());await full();db.ref(key+'/o').set({sdp:pc.localDescription.sdp,to:w})}
   else if(v.a&&pc.signalingState==='have-local-offer')await pc.setRemoteDescription({type:'answer',sdp:v.a.sdp})}
  else if(v.o&&v.o.to===t0&&!pc.currentRemoteDescription&&me_.seen!=='a'){me_.seen='a';await pc.setRemoteDescription({type:'offer',sdp:v.o.sdp});await pc.setLocalDescription(await pc.createAnswer());await full();db.ref(key+'/a').set({sdp:pc.localDescription.sdp})}}catch(e){console.warn('voice',e)}});
 toast('🎙 Mic चालू: दोस्त भी mic दबाए')}
function voiceOff(){const v=VC;if(!v)return;VC=null;v.ref.off();db.ref(v.key+'/w/'+uid).remove();v.mic.getTracks().forEach(t=>t.stop());v.pc.close();v.au.srcObject=null;toast('🎙 Mic बंद')}
{const b=el4('mic',document.body,'🎙','button');b.onclick=voice}
// ================= World Chat =================
const MUTE={};let wcOn=false,wcAt=0;
const wcBad=t=>/(https?:|www\.|\.(com|in|net|org)\b|\d[\d\s-]{8,}\d|@)/i.test(t);
function worldChat(){const p=$('wchat');p.hidden=false;if(wcOn||!db)return;wcOn=true;
 db.ref('br/worldchat').on('value',s=>{const all=Object.entries(s.val()||{}).sort((a,b)=>a[1].t-b[1].t);if(all.length>60)all.slice(0,all.length-40).forEach(([k])=>db.ref('br/worldchat/'+k).remove());
  const box=$('wcl');box.innerHTML=all.slice(-25).filter(([,m])=>m&&!MUTE[m.u]&&!wcBad(String(m.m))).map(([,m])=>'<p><b data-u="'+esc(String(m.u))+'">'+esc(String(m.n).slice(0,16))+'</b> '+esc(String(m.m).slice(0,80))+'</p>').join('')||'<p>अभी कोई message नहीं</p>';box.scrollTop=1e6})}
function wcSend(){const i=$('wci'),t=i.value.trim().slice(0,80);if(!t||!db)return;if(wcBad(t))return toast('Link, phone number या email नहीं भेज सकते');if(Date.now()-wcAt<3000)return toast('ज़रा रुककर भेजें');wcAt=Date.now();i.value='';db.ref('br/worldchat').push({u:uid,n:S.name,m:t,t:Date.now()}).catch(dbe)}
{const w=el4('wchat',document.body,'<div class="wh"><b>💬 World Chat</b><button id="wcx">✖</button></div><div id="wcl"></div><div class="wf"><input id="wci" maxlength="80" placeholder="message लिखें..."><button id="wcs">भेजें</button></div><small>नाम छूने पर उस खिलाड़ी के message छिप जाते हैं। निजी जानकारी न लिखें।</small>');
 $('wcx').onclick=()=>w.hidden=true;$('wcs').onclick=wcSend;$('wci').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')wcSend()};$('wcl').onclick=e=>{const u=e.target.dataset.u;if(u&&u!==uid){MUTE[u]=1;e.target.parentNode.remove();toast('इस खिलाड़ी के message छिपा दिए')}}}
requestAnimationFrame(fx6);

// ================= Custom Room (code से दोस्त को बुलाएँ) =================
let CR=null;const CRT=600000; // code 10 मिनट तक चलता है
function crClose(){if(CR&&db)db.ref('br/croom/'+CR).remove();CR=null}
async function crMake(){if(!db)return toast('Internet चाहिए');crClose();let c,old,n=0;
 try{do{c=String(100000+Math.floor(Math.random()*900000));old=(await db.ref('br/croom/'+c).once('value')).val()}while(old&&Date.now()-old.t<CRT&&++n<5);
  await db.ref('br/croom/'+c).set({by:uid,name:S.name,t:Date.now()});db.ref('br/croom/'+c).onDisconnect().remove();CR=c;showRoom()}catch(e){dbe(e)}}
async function crJoin(c){if(!db)return toast('Internet चाहिए');if(!/^\d{6}$/.test(c))return toast('6 अंकों का code डालें');
 try{const v=(await db.ref('br/croom/'+c).once('value')).val();if(!v||Date.now()-v.t>CRT)return toast('यह room नहीं मिला या बंद हो गया');if(v.by===uid)return toast('यह आपका ही room है');
  await db.ref('br/croom/'+c).remove();await db.ref('accepts/'+v.by).set({by:uid,name:S.name,look:LK()});party={role:'guest',pid:v.by,pname:String(v.name).slice(0,16)};renderParty();$('md').hidden=true;toast('Room में जुड़ गए। Host START दबाएगा')}catch(e){dbe(e)}}
function showRoom(){const b=modal('Custom Room');const add=(h,t,f)=>{const e=document.createElement(h);e.textContent=t;if(f)e.onclick=f;b.appendChild(e);return e},gap=()=>b.appendChild(document.createElement('br'));
 if(party){add('p',party.pname+' आपके साथ है');add('button','Room छोड़ें',()=>{leaveParty();showRoom()});return}
 if(CR){add('p','आपका Room code:');add('h2',CR).id='crcode';add('small','दोस्त को यह code बताएँ। 10 मिनट तक चलेगा।');gap();add('button','Room बंद करें',()=>{crClose();showRoom()});return}
 add('button','➕ Room बनाएँ',crMake);gap();const i=add('input','');i.id='crin';i.maxLength=6;i.inputMode='numeric';i.placeholder='दोस्त का code';i.onkeydown=e=>e.stopPropagation();add('button','जुड़ें',()=>crJoin(i.value.trim()));gap();add('small','Room में आप और एक दोस्त; बाकी खिलाड़ी bots होंगे।')}
setInterval(()=>{if(CR&&party){crClose();$('md').hidden=true}},500);
