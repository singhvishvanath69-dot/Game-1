// Node server से जुड़ने वाला client (Firebase Realtime Database जैसा ही इस्तेमाल होता है)
// server.js से गेम खोलें तो अपने-आप चलता है। गेम कहीं और (जैसे GitHub Pages) हो तो server का पता यहाँ लिखें:
const REMOTE_SERVER=''; // जैसे 'wss://your-app.onrender.com'
(function(){const url=window.NODE_MODE?(location.protocol==='https:'?'wss://':'ws://')+location.host:REMOTE_SERVER;if(!url)return;
 window.NODE_WAIT=true;let ws,open=false,nid=0,offset=0;const subs=new Map(),waits=new Map(),queue=[],ods=new Set(),conn=[];
 const raw=o=>ws.send(JSON.stringify(o));
 const send=o=>{if(open)raw(o);else queue.push(o)};
 const ask=o=>new Promise(res=>{o.id=++nid;waits.set(o.id,res);send(o)});
 const snap=(v,p)=>({val:()=>v??null,ref:p?ref(p):undefined});
 function ref(p){return{set:v=>ask({op:'set',path:p,val:v}),update:v=>ask({op:'update',path:p,val:v}),remove:()=>ask({op:'set',path:p,val:null}),
  push:v=>ask({op:'set',path:p+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),val:v}),
  limitToLast(){return this},onDisconnect:()=>({remove:()=>{ods.add(p);send({op:'od',path:p})}}),
  once:()=>p==='.info/serverTimeOffset'?Promise.resolve(snap(offset)):ask({op:'get',path:p}).then(m=>snap(m.val)),
  on(ev,cb){if(p==='.info/connected'){conn.push(cb);setTimeout(()=>cb(snap(open)),0);return}const sid=++nid;subs.set(sid,{p,ev,cb});if(open)raw({op:'sub',sid,path:p,ev})},
  off(){for(const[id,s]of subs)if(s.p===p)subs.delete(id);send({op:'unsub',path:p})},
  async transaction(f){for(let i=0;i<5;i++){const cur=(await ask({op:'get',path:p})).val,next=f(cur);const r=await ask({op:'cas',path:p,expect:cur,val:next});if(r.ok)return{snapshot:snap(r.val)}}throw new Error('transaction failed')}}}
 function start(){ws=new WebSocket(url);
  ws.onmessage=e=>{const m=JSON.parse(e.data);
   if(m.t==='hello'){offset=m.now-Date.now();open=true;for(const p of ods)raw({op:'od',path:p});for(const[sid,s]of subs)raw({op:'sub',sid,path:s.p,ev:s.ev});queue.splice(0).forEach(raw);
    if(!window.NODE_DB){window.NODE_DB={ref};window.FB_OK=true;window.onFB&&window.onFB()}conn.forEach(cb=>cb(snap(true)))}
   else if(m.t==='r'){const w=waits.get(m.id);waits.delete(m.id);w&&w(m)}
   else{const s=subs.get(m.sid);if(s)s.cb(snap(m.val,m.t==='c'?s.p+'/'+m.key:undefined))}};
  ws.onclose=()=>{if(open)conn.forEach(cb=>cb(snap(false)));open=false;setTimeout(start,2000)}}
 start()})();
