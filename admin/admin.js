import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getDatabase, ref, get, onValue } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = id => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
let users = {};
let allReports = [];
let stopUsers = null;

function say(message){ $("authMessage").textContent = message; }
function fmt(value){ if(!value)return "—"; const d=new Date(value); return Number.isNaN(d.getTime())?"—":d.toLocaleString(); }
function esc(value){ return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function render(){
  const q=$("search").value.trim().toLowerCase();
  const entries=Object.entries(users);
  const filtered=entries.filter(([uid,u])=>(uid+" "+(u.device?.model||"")+" "+(u.device?.name||"")).toLowerCase().includes(q));
  $("deviceCount").textContent=String(entries.length);
  $("reportCount").textContent=String(allReports.length);
  const risky=allReports.reduce((n,r)=>n+(r.findings||[]).filter(f=>["critical","high"].includes(String(f.severity).toLowerCase())).length,0);
  $("riskCount").textContent=String(risky);
  $("deviceRows").innerHTML=filtered.length?filtered.map(([uid,u])=>{
    const rows=Object.values(u.reports||{}); const latest=rows.sort((a,b)=>(b.generatedAt||0)-(a.generatedAt||0))[0];
    return `<tr><td><b>${esc(u.device?.name||u.device?.model||"Unnamed device")}</b><br><span class="muted">${esc(uid)}</span></td><td>${fmt(latest?.generatedAt)}</td><td>${rows.length}</td><td><span class="pill">CONSENT REPORTS</span></td><td><button class="secondary" data-user="${esc(uid)}">View history</button></td></tr>`;
  }).join(""):'<tr><td colspan="5" class="empty">No matching users.</td></tr>';
  $("historyRows").innerHTML=allReports.length?allReports.slice().sort((a,b)=>(b.generatedAt||0)-(a.generatedAt||0)).map(r=>`<tr><td>${fmt(r.generatedAt)}</td><td>${esc(r.uid)}</td><td>${esc(r.device?.model||r.device?.name||"Unknown")}</td><td>${esc(r.source||"assessment")}</td><td class="${r.highCount?"risk":""}">${r.findingCount??(r.findings||[]).length}</td></tr>`).join(""):'<tr><td colspan="5" class="empty">No assessment history yet.</td></tr>';
  document.querySelectorAll("[data-user]").forEach(b=>b.addEventListener("click",()=>{ $("search").value=b.dataset.user; render(); }));
}
function flatten(data){const out=[];for(const [uid,u] of Object.entries(data||{}))for(const [id,r] of Object.entries(u.reports||{}))out.push({...r,uid,reportId:id});return out;}
async function verifyAdmin(user){
  const snap=await get(ref(db,"admins/"+user.uid));
  if(snap.val()!==true){await signOut(auth);$("console").hidden=true;$("loginPanel").hidden=false;say("Access denied: this account is not on the administrator allowlist.");return false;}
  return true;
}
onAuthStateChanged(auth,async user=>{
  if(stopUsers){stopUsers();stopUsers=null;}
  if(!user){$("console").hidden=true;$("loginPanel").hidden=false;$("adminIdentity").textContent="Administrator";return;}
  try{
    if(!await verifyAdmin(user))return;
    $("loginPanel").hidden=true;$("console").hidden=false;$("adminIdentity").textContent=user.email||user.uid;
    $("connectionState").textContent="Live database connection";
    stopUsers=onValue(ref(db,"users"),snap=>{users=snap.val()||{};allReports=flatten(users);render();},err=>{$("connectionState").textContent="Database read failed: "+err.message;});
  }catch(e){say("Could not verify administrator access: "+e.message);await signOut(auth);}
});
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();say("Signing in…");try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);}catch(err){say("Sign-in failed: "+err.message);}});
$("signOut").addEventListener("click",()=>signOut(auth));
$("search").addEventListener("input",render);
$("exportCsv").addEventListener("click",()=>{const rows=[["time","uid","device","source","findings"],...allReports.map(r=>[r.generatedAt||"",r.uid||"",r.device?.model||"",r.source||"",r.findingCount??(r.findings||[]).length])];const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="phonewatch-admin-history.csv";a.click();URL.revokeObjectURL(a.href);});