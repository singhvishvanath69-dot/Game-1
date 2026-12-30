// PSB Arena server: गेम की फ़ाइलें देता है + online खेल का realtime data (कोई npm package नहीं चाहिए)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,ROOT=__dirname,DATA=path.join(ROOT,'data.json');
const TOP=['online','users','req','invites','accepts','starts','left','matches','br','ping','guilds','queue','names'],SAVE=['users','req','guilds','names'];
const PUBLIC=['index.html','style.css','firebase-config.js','netdb.js','game.js','sw.js','manifest.json','ranks.webp','icon-192.png','icon-512.png','music.mp3','hero.glb','weapons.glb'];
const TYPES={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',webp:'image/webp',png:'image/png',mp3:'audio/mpeg'};
let tree={};try{tree=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch(_){}
const parts=p=>String(p).split('/').filter(k=>k&&!['__proto__','constructor','prototype'].includes(k));
const get=p=>{let v=tree;for(const k of parts(p)){if(v===null||typeof v!=='object'||!Object.hasOwn(v,k))return null;v=v[k]}return v};
function put(p,val){const k=parts(p);if(!TOP.includes(k[0]))return false;let v=tree;const chain=[];
  for(let i=0;i<k.length-1;i++){if(typeof v[k[i]]!=='object'||v[k[i]]===null){if(val===null)return true;v[k[i]]={}}chain.push([v,k[i]]);v=v[k[i]]}
  if(val===null){delete v[k.at(-1)];for(let i=chain.length-1;i>=0;i--){const[o,key]=chain[i];if(!Object.keys(o[key]).length)delete o[key]}}else v[k.at(-1)]=val;return true}
const clients=new Set();let dirty=false;
setInterval(()=>{if(!dirty)return;dirty=false;fs.writeFile(DATA,JSON.stringify(Object.fromEntries(SAVE.map(k=>[k,tree[k]||{}]))),()=>{})},5000).unref();
const overlap=(a,b)=>a===b||a.startsWith(b+'/')||b.startsWith(a+'/');
function emit(c,s){const v=get(s.path);
  if(s.ev==='value'){const j=JSON.stringify(v);if(j!==s.last){s.last=j;c.send({t:'v',sid:s.sid,val:v})}return}
  const keys=v&&typeof v==='object'?Object.keys(v):[];for(const k of s.seen)if(!keys.includes(k))s.seen.delete(k);
  for(const k of keys)if(!s.seen.has(k)){s.seen.add(k);c.send({t:'c',sid:s.sid,key:k,val:v[k]})}}
function changed(p){p=parts(p).join('/');if(SAVE.includes(p.split('/')[0]))dirty=true;for(const c of clients)for(const s of c.subs.values())if(overlap(s.path,p))emit(c,s)}
function write(p,val){if(put(p,val))changed(p)}
function handle(c,m){const p=parts(m.path||'').join('/');
  if(m.op==='sub'){const s={sid:m.sid,path:p,ev:m.ev,seen:new Set(),last:undefined};c.subs.set(m.sid,s);emit(c,s)}
  else if(m.op==='unsub'){for(const[id,s]of c.subs)if(s.path===p)c.subs.delete(id)}
  else if(m.op==='od')c.onClose.add(p);
  else if(m.op==='get')c.send({t:'r',id:m.id,val:get(p)});
  else{let ok=true;
    if(m.op==='set')write(p,m.val??null);
    else if(m.op==='update'&&m.val&&typeof m.val==='object')for(const k in m.val)write(p+'/'+k,m.val[k]);
    else if(m.op==='cas'){ok=JSON.stringify(get(p))===JSON.stringify(m.expect??null);if(ok)write(p,m.val??null)}
    c.send({t:'r',id:m.id,ok,val:m.op==='cas'?get(p):undefined})}}
const server=http.createServer((req,res)=>{let f=req.url.split('?')[0].slice(1)||'index.html';
  if(f==='health')return res.end('ok');
  if(!PUBLIC.includes(f)){res.writeHead(404);return res.end('not found')}
  fs.readFile(path.join(ROOT,f),(e,buf)=>{if(e){res.writeHead(404);return res.end('not found')}
    if(f==='index.html')buf=buf.toString().replace('<script src="firebase-config.js">','<script>window.NODE_MODE=1</script>\n<script src="firebase-config.js">');
    res.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream','Cache-Control':'no-cache'});res.end(buf)})});
// ---------- WebSocket ----------
const frame=(op,data)=>{const n=data.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):Buffer.alloc(10);
  if(n>=65536){h[0]=128|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}return Buffer.concat([h,data])};
server.on('upgrade',(req,sock)=>{const key=req.headers['sec-websocket-key'];if(!key)return sock.destroy();
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
  const c={subs:new Map(),onClose:new Set(),alive:true,send:o=>sock.writable&&sock.write(frame(1,Buffer.from(JSON.stringify(o))))};clients.add(c);
  let buf=Buffer.alloc(0),msg=[];
  const close=()=>{if(!clients.delete(c))return;sock.destroy();for(const p of c.onClose)write(p,null)};
  c.ping=()=>{if(!c.alive)return close();c.alive=false;sock.write(frame(9,Buffer.alloc(0)))};c.send({t:'hello',now:Date.now()});
  sock.on('data',d=>{buf=Buffer.concat([buf,d]);
    while(buf.length>=2){const fin=buf[0]&128,op=buf[0]&15;let n=buf[1]&127,i=2;
      if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);i=4}else if(n===127){if(buf.length<10)return;n=Number(buf.readBigUInt64BE(2));i=10}
      if(n>65536||!(buf[1]&128))return close();if(buf.length<i+4+n)return;
      const mask=buf.subarray(i,i+4),data=Buffer.from(buf.subarray(i+4,i+4+n));for(let k=0;k<n;k++)data[k]^=mask[k%4];buf=buf.subarray(i+4+n);
      if(op===8)return close();if(op===10){c.alive=true;continue}if(op===9){sock.write(frame(10,data));continue}
      msg.push(data);if(msg.reduce((a,b)=>a+b.length,0)>131072)return close();if(!fin)continue;
      try{handle(c,JSON.parse(Buffer.concat(msg).toString()));c.alive=true}catch(e){console.error('bad message:',e.message)}msg=[]}});
  sock.on('close',close);sock.on('error',close)});
setInterval(()=>{for(const c of clients)c.ping()},25000).unref();
server.listen(PORT,()=>console.log('PSB server चालू: http://localhost:'+PORT));
