// Login: Firebase Authentication. Data: our server API (/api).
import {auth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,
 sendPasswordResetEmail,updateProfile,signInWithPopup,GoogleAuthProvider,signOut} from "./firebase.js";

const STATUS=["Reported","In progress","Resolved"];
// Reports saved before the English version have old type names
const OLD_TYPES={"Khara pani":"Standing water","Band gutter":"Blocked sewer","Toota pipe":"Broken pipe","Khula manhole":"Open manhole","Pani nahi aa raha":"No water supply"};
const $=id=>document.getElementById(id);
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let user=null,admin=false,filter=-1,reports=[],last="",searchText="",sortMode="newest";
let adminFilter=-1,adminSearch="",adminSort="newest",toastTimer;

function note(t){
 const n=$("ok")||$("msg");if(!n)return;
 n.textContent=t;
 if(n.className==="toast"){clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.textContent="",4000)}
}
// After login, only redirect back to our own pages
const PAGES=["index.html","report.html","masle.html","hifazat.html","about.html","admin.html","profile.html"];
const nextPage=()=>{const n=new URLSearchParams(location.search).get("next");return PAGES.includes(n)?n:"index.html"};

// Request to the server, with the token if logged in
async function api(path,method="GET",body){
 const headers={};
 if(user)headers.Authorization="Bearer "+await user.getIdToken();
 if(body)headers["Content-Type"]="application/json";
 const res=await fetch("/api"+path,{method,headers,body:body&&JSON.stringify(body)});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(data.error||"The server had a problem.");
 return data;
}
async function load(){
 if(!$("reports")&&!$("admin")&&!$("home-stats")&&!$("profile"))return;
 try{
  const list=await api("/reports"),now=JSON.stringify(list);
  if(now!==last){last=now;reports=list;draw()}
 }catch(e){note("Could not load data.")}
}

let authReady;const ready=new Promise(res=>authReady=res);
onAuthStateChanged(auth,async u=>{
 user=u;admin=false;
 if(u)try{admin=(await api("/me")).admin}catch(e){}
 if(user!==u)return;   // the user changed in the meantime
 document.querySelectorAll(".adm").forEach(a=>a.hidden=!admin);
 const link=$("auth");if(link){link.textContent=u?"Logout":"Login";link.href=u?"#":"login.html"}
 if($("need"))$("need").hidden=!!u;
 document.querySelectorAll(".me").forEach(a=>a.hidden=!u);
 if($("profile"))showProfile(u);
 authReady();last="";draw();load();
});

setInterval(load,15000);   // fetch new reports every 15 seconds

const all=()=>reports.map(r=>({...r,type:OLD_TYPES[r.type]||r.type,s:STATUS[r.s]?r.s:0}));
const photo=r=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.img||"")?`<img src="${r.img}" alt="Photo of the problem">`:"";
const when=t=>t?new Date(t).toLocaleString():"";
const card=(r,extra)=>`<article class="card rep s${r.s}"><h3>${esc(r.type)}</h3><small>${esc(r.area)} · <em>${STATUS[r.s]}</em> · ${esc(when(r.time))}</small><p>${esc(r.note)}</p>${photo(r)}${extra}</article>`;

function draw(){
 const list=all();
 if($("reports")){
  $("filters").innerHTML=["All",...STATUS].map((t,i)=>`<button data-f="${i-1}" aria-pressed="${filter===i-1}">${t}</button>`).join("");
   const shown=list.filter(r=>(filter<0||r.s===filter)&&
    [r.type,r.area,r.note].some(v=>String(v||"").toLocaleLowerCase().includes(searchText)));
   shown.sort(sortMode==="popular"?(a,b)=>b.v-a.v:sortMode==="oldest"?(a,b)=>a.time-b.time:(a,b)=>b.time-a.time);
   $("reports").innerHTML=shown.map(r=>
   card(r,`<button class="btn" data-v="${esc(r.id)}" ${r.voted||r.mine?"disabled":""}>I have this problem too (${r.v})</button>`)).join("")||"<p>No matching reports. Try changing the search or filters.</p>";
 }
 if($("home-stats"))$("home-stats").innerHTML=[["Total reports",list.length],...STATUS.map((t,i)=>[t,list.filter(r=>r.s===i).length])].map(x=>`<div class="card"><b>${x[1]}</b>${x[0]}</div>`).join("");
 if($("profile")){
  const mine=list.filter(r=>r.mine).sort((a,b)=>b.time-a.time);
  $("my-stats").innerHTML=[["Total",mine.length],...STATUS.map((t,i)=>[t,mine.filter(r=>r.s===i).length])].map(x=>`<div class="card"><b>${x[1]}</b>${x[0]}</div>`).join("");
  $("mine").innerHTML=mine.map(r=>card(r,`<p>People affected: ${r.v}</p>`)).join("")||'<p>You have not sent any reports yet. <a href="report.html">Report a problem</a></p>';
 }
 if($("admin")){
  $("admin").hidden=!admin;$("denied").hidden=admin;
  if(!admin)return;
  $("stats").innerHTML=["All",...STATUS].map((t,i)=>`<button type="button" class="card" data-af="${i-1}" aria-pressed="${adminFilter===i-1}"><b>${i?list.filter(r=>r.s===i-1).length:list.length}</b>${t}</button>`).join("");
  if($("all").contains(document.activeElement)&&document.activeElement.tagName==="SELECT")document.activeElement.blur();
  const shown=list.filter(r=>(adminFilter<0||r.s===adminFilter)&&
   [r.type,r.area,r.note].some(v=>String(v||"").toLocaleLowerCase().includes(adminSearch)));
  shown.sort(adminSort==="popular"?(a,b)=>b.v-a.v:adminSort==="oldest"?(a,b)=>a.time-b.time:(a,b)=>b.time-a.time);
  $("all").innerHTML=shown.map(adminRow).join("")||`<p>${list.length?"No matching reports. Change the search or filter.":"No reports yet."}</p>`;
 }
}
const adminRow=r=>`<article class="card rep s${r.s}">
 <div class="thumb">${photo(r)||"<span>No photo</span>"}</div>
 <div class="info"><h3>${esc(r.type)} <em>${STATUS[r.s]}</em></h3><b>${esc(r.area)}</b>${r.note?`<p>${esc(r.note)}</p>`:""}<small>${esc(when(r.time))} · People affected: ${r.v}</small></div>
 <div class="actions"><label>Status<select data-s="${esc(r.id)}">${STATUS.map((t,i)=>`<option value="${i}" ${i===r.s?"selected":""}>${t}</option>`).join("")}</select></label>
 <button class="btn danger" data-d="${esc(r.id)}">Delete</button></div></article>`;

const shrink=file=>new Promise(res=>{const im=new Image(),u=URL.createObjectURL(file);
 im.onload=()=>{const k=Math.min(1,360/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL("image/jpeg",.55))};
 im.onerror=()=>res("");im.src=u});

const fail=e=>note(e?.message||"Could not save.");

const toLogin=()=>location.href="login.html?next="+(location.pathname.split("/").pop()||"index.html");

if($("f"))$("f").onsubmit=async e=>{
 e.preventDefault();const form=e.target,btn=form.querySelector("button"),d=new FormData(form),file=d.get("photo");
 btn.disabled=true;
 try{
  await ready;
  if(!user){note("Please log in first to send a report.");btn.disabled=false;return}
  const img=file&&file.size?await shrink(file):"";
  if(file&&file.size&&!img){note("This photo could not be opened. Choose a JPG or PNG photo.");btn.disabled=false;return}
  note("Sending...");
  await api("/reports","POST",{type:d.get("type"),area:d.get("area"),note:d.get("note"),img});
  note("Report sent.");form.reset();
 }catch(err){fail(err)}
 btn.disabled=false;
};

// Search reports by area/problem and sort them
if($("report-search"))$("report-search").addEventListener("input",e=>{
 searchText=e.target.value.trim().toLocaleLowerCase();draw();
});
if($("report-sort"))$("report-sort").addEventListener("change",e=>{
 sortMode=e.target.value;draw();
});
if($("clear-filters"))$("clear-filters").addEventListener("click",()=>{
 filter=-1;searchText="";sortMode="newest";
 $("report-search").value="";$("report-sort").value="newest";draw();
});

document.addEventListener("click",async e=>{
 const t=e.target;
 if(t.matches("#all .rep img")){
  const box=document.createElement("dialog"),big=new Image();
  box.className="zoom";big.src=t.src;big.alt=t.alt;box.append(big);
  box.onclick=()=>box.close();box.onclose=()=>box.remove();
  document.body.append(box);box.showModal();
 }
 if(t.dataset.f!==undefined){filter=+t.dataset.f;draw()}
 const af=t.closest("[data-af]");
 if(af){adminFilter=+af.dataset.af;draw()}
 try{
  if(t.id==="auth"&&user){e.preventDefault();await signOut(auth)}
  if(t.dataset.v){
   await ready;
   if(!user)return toLogin();
   await api(`/reports/${encodeURIComponent(t.dataset.v)}/vote`,"POST");await load();
  }
  if(t.dataset.d&&confirm("Delete this report?")){await api("/reports/"+encodeURIComponent(t.dataset.d),"DELETE");note("Report deleted.");await load()}
 }catch(err){fail(err)}
});
document.addEventListener("change",async e=>{
 const id=e.target.dataset.s;
 if(id)try{await api("/reports/"+encodeURIComponent(id),"PATCH",{s:+e.target.value});note("Status updated.");await load()}catch(err){fail(err);last="";await load()}
});

if($("a-search"))$("a-search").addEventListener("input",e=>{
 adminSearch=e.target.value.trim().toLocaleLowerCase();draw();
});
if($("a-sort"))$("a-sort").addEventListener("change",e=>{adminSort=e.target.value;draw()});

// ---- Login page ----
const ERR={
 "auth/invalid-credential":"Wrong email or password.",
 "auth/invalid-email":"The email is not valid.",
 "auth/email-already-in-use":"An account with this email already exists. Please log in.",
 "auth/weak-password":"Password must be at least 6 characters.",
 "auth/too-many-requests":"Too many attempts. Please try again later.",
 "auth/network-request-failed":"Check your internet connection.",
 "auth/popup-closed-by-user":"The Google window was closed.",
 "auth/popup-blocked":"Your browser blocked the popup. Please allow popups.",
 "auth/operation-not-allowed":"This sign-in method is not enabled in the Firebase console.",
 "auth/unauthorized-domain":"This domain is not authorized in Firebase."
};
if($("login")){
 const form=$("login");
 const run=async(task,done)=>{
  note("Please wait...");
  try{
   await task();
   if(done)return note(done);
   const isBoss=await api("/me").then(d=>d.admin).catch(()=>false);
   location.replace(isBoss&&!location.search?"admin.html":nextPage());
  }
  catch(err){note(ERR[err.code]||"Something went wrong: "+err.code)}
 };
 // The water level rises as the form is filled in
 const level=()=>{
  const signup=form.dataset.mode==="signup",p=form.password.value;
  let v=(form.email.value&&form.email.validity.valid?.4:0)+Math.min(p.length/6,1)*(signup?.3:.6);
  if(signup&&p.length>=6&&form.confirm.value===p)v+=.3;
  $("tank").style.setProperty("--level",v);
 };
 const setMode=m=>{
  const signup=m==="signup";form.dataset.mode=m;
  form.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===m));
  $("again").hidden=!signup;form.confirm.disabled=!signup;
  form.password.autocomplete=signup?"new-password":"current-password";
  $("title").textContent=signup?"Join your neighbourhood":"Welcome";
  $("go").textContent=signup?"Create account":"Login";
  $("reset").hidden=signup;note("");level();
 };
 form.querySelector(".tabs").onclick=e=>{if(e.target.dataset.mode)setMode(e.target.dataset.mode)};
 form.oninput=()=>{note("");level()};
 $("show").onchange=e=>form.password.type=form.confirm.type=e.target.checked?"text":"password";
 form.onsubmit=e=>{
  e.preventDefault();
  const email=form.email.value.trim(),pass=form.password.value;
  const make=form.dataset.mode==="signup";
  if(make&&form.confirm.value!==pass)return note("The passwords do not match.");
  run(()=>(make?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,email,pass));
 };
 $("google").onclick=()=>run(()=>signInWithPopup(auth,new GoogleAuthProvider()));
 $("reset").onclick=()=>{
  if(!form.email.reportValidity()||!form.email.value)return note("Enter your email first.");
  run(()=>sendPasswordResetEmail(auth,form.email.value.trim()),"If an account exists, a reset link has been sent to the email.");
 };
}

// ---- Profile page ----
function showProfile(u){
 $("profile").hidden=!u;
 if(!u)return;
 $("pf").elements.namedItem("name").value=u.displayName||"";
 $("p-email").textContent=u.email||"";
 $("p-since").textContent=u.metadata?.creationTime?new Date(u.metadata.creationTime).toLocaleDateString():"";
 // Google accounts have no password here to reset
 $("p-reset").hidden=!u.providerData?.some(x=>x.providerId==="password");
}
if($("pf")){
 $("pf").onsubmit=async e=>{
  e.preventDefault();
  try{await updateProfile(user,{displayName:e.target.elements.namedItem("name").value.trim()});note("Name saved.")}catch(err){fail(err)}
 };
 $("p-reset").onclick=async()=>{
  try{await sendPasswordResetEmail(auth,user.email);note("A password reset link has been sent to your email.")}catch(err){fail(err)}
 };
}
