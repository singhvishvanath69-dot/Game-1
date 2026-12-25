// ===== Firebase config (PSB Education in MP) =====
const firebaseConfig={apiKey:"AIzaSyDiiwC2f_1_69wTKDfXSNRkAcp4_ldZGYo",authDomain:"psb-education-in-mp.firebaseapp.com",databaseURL:"https://psb-education-in-mp-default-rtdb.firebaseio.com",projectId:"psb-education-in-mp",storageBucket:"psb-education-in-mp.firebasestorage.app",messagingSenderId:"300532993680",appId:"1:300532993680:web:5be4ae53f09aab40c55215",measurementId:"G-Z6M2HTHY1X"};
window.FB_OK=false;
(function(){const bases=[['https://www.gstatic.com/firebasejs/10.12.2/','.js'],['https://cdnjs.cloudflare.com/ajax/libs/firebase/10.12.2/','.min.js']],files=['firebase-app-compat','firebase-auth-compat','firebase-database-compat'];
 function seq(l,i,cb){if(i>=l.length)return cb();const s=document.createElement('script');s.src=l[i];s.onload=()=>seq(l,i+1,cb);s.onerror=()=>cb('err');document.head.appendChild(s)}
 function tryB(k){if(k>=bases.length)return;seq(files.map(f=>bases[k][0]+f+bases[k][1]),0,e=>{if(!e&&window.firebase&&firebase.database&&firebase.auth){firebase.initializeApp(firebaseConfig);window.FB_OK=true;window.onFB&&window.onFB()}else tryB(k+1)})}tryB(0)})();
