const DEFAULT_POLICY={"regularTarget": 5, "startupTarget": 0, "verifiedPayTarget": 0, "unknownPayLimit": 5, "remoteTarget": 0, "remoteDayTarget": 0, "salaryFloor": 0, "desiredAnnualNet": 0, "shiftPreference": "", "workPreference": "", "startupPreference": "", "roles": "", "locations": "", "exclusions": "", "notes": "", "timezone": "Asia/Kolkata", "reportTime": "20:00", "searchTimes": "08:00, 14:00", "searchDays": "daily", "applicationMode": "draft", "emailMode": "draft"};
const POLICY_KEY="private-search-policy.json";
const POLICY_MARKER='<script id="policy" type="application/json">{}</script>';
async function loadPolicy(env){const v=await env.RECORDS.get(POLICY_KEY);return v?JSON.parse(await v.text()):{settings:DEFAULT_POLICY,revision:0,updatedAt:null}}
function validatePolicy(x){if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==Object.keys(DEFAULT_POLICY).length)return false;
 for(const k of Object.keys(DEFAULT_POLICY)){if(typeof x[k]!==typeof DEFAULT_POLICY[k])return false;if(typeof x[k]==="number"&&(!Number.isFinite(x[k])||x[k]<0||x[k]>(["salaryFloor","desiredAnnualNet"].includes(k)?10000:100)||(!["salaryFloor","desiredAnnualNet"].includes(k)&&!Number.isInteger(x[k]))))return false;if(typeof x[k]==="string"&&x[k].length>2000)return false}
 if(x.verifiedPayTarget>x.regularTarget||x.unknownPayLimit>x.regularTarget||x.remoteTarget>x.regularTarget+x.startupTarget||x.remoteDayTarget>x.remoteTarget)return false;
 try{new Intl.DateTimeFormat("en",{timeZone:x.timezone})}catch{return false}
 const time=/^([01]\d|2[0-3]):[0-5]\d$/;if(!time.test(x.reportTime)||!x.searchTimes.split(",").every(v=>time.test(v.trim()))||x.searchTimes.split(",").length>12)return false;
 return ["","Day","Night","Rotating"].includes(x.shiftPreference)&&["","Remote","Hybrid","On-site"].includes(x.workPreference)&&["daily","weekdays"].includes(x.searchDays)&&["draft","request","authorized"].includes(x.applicationMode)&&["draft","authorized"].includes(x.emailMode)}
const KEY='atlas-records-v1.json';
const REPORT_KEY='atlas-reports-v1.json';
const reportMarker='<script id="reports" type="application/json">[]</script>';
const marker='<script id="records" type="application/json">[]</script>';
const headers={"cache-control":"private, no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
const asJSON=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{...headers,"content-type":"application/json; charset=utf-8"}});
async function load(env){if(!env.RECORDS)throw new Error("Record storage unavailable");const a=await env.RECORDS.get(KEY);return a?JSON.parse(await a.text()):INITIAL}
async function loadReports(env){if(!env.RECORDS)throw new Error("Report storage unavailable");const a=await env.RECORDS.get(REPORT_KEY);return a?JSON.parse(await a.text()):INITIAL_REPORTS}
function validateReports(reports){if(!Array.isArray(reports)||reports.length>10000)return false;const dates=new Set();return reports.every(r=>r&&typeof r.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&typeof r.markdown==="string"&&r.markdown.length<=500000&&!dates.has(r.date)&&(dates.add(r.date),true))}
function validate(rows){
 if(!Array.isArray(rows)||rows.length>10000)return false;
 let seen=new Set();
 for(const r of rows){
 if(!r||typeof r!=="object"||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||typeof r.company!=="string"||typeof r.role!=="string"||typeof r.status!=="string")return false;
 if(!['Confirmed','Sent – receipt pending','Failed delivery'].includes(r.status))return false;
 if(r.roleCategory!==undefined&&!["Red Team / Offensive Security","Security Research","Blue Team / Defensive Security","Other Cybersecurity","Unknown"].includes(r.roleCategory))return false;
 if(r.roleCategoryEvidence!==undefined&&(typeof r.roleCategoryEvidence!=="string"||r.roleCategoryEvidence.length>4000))return false;
 if(r.startup!==undefined&&!["Yes","No","Unknown"].includes(r.startup))return false;
 for(const k of ["startupType","startupEvidence","startupChecked","applicationTrack"])if(r[k]!==undefined&&(typeof r[k]!=="string"||r[k].length>2000))return false;
 if(r.startupSources!==undefined&&(!Array.isArray(r.startupSources)||r.startupSources.length>12||r.startupSources.some(u=>typeof u!=="string"||u.length>1200||!u.startsWith("https://"))))return false;
 if(!['Yes','No'].includes(r.recruiterReply)||!['Pending','Received','Not applicable'].includes(r.assessment)||!['Waiting','Interview invited','Interview declined','Rejected','Not delivered'].includes(r.outcome))return false;
 for(const k of ['ctcLow','ctcHigh','netLow','netHigh'])if(r[k]!==null&&(typeof r[k]!=='number'||!Number.isFinite(r[k])||r[k]<0))return false;
 if(r.events!==undefined&&(!Array.isArray(r.events)||r.events.length>100||r.events.some(e=>!e||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||typeof e.title!=='string'||(e.time!==undefined&&typeof e.time!=='string'))))return false;
 const id=[r.date,r.company,r.role,r.req].join('|');if(seen.has(id))return false;seen.add(id)
 }
 return true
}

const COMMIT_PREFIX="private-commitments/";
const allowedStatus=["Busy","Free","Tentative","Out of Office"],allowedType=["Personal","Meeting","Interview","Office","Travel","Other"];
const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
const validTime=x=>typeof x==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const validId=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
function validCommit(x){return x&&typeof x==="object"&&validDate(x.date)&&validTime(x.start)&&validTime(x.end)&&x.end>x.start&&typeof x.title==="string"&&x.title.trim().length>0&&x.title.length<=120&&allowedStatus.includes(x.status)&&allowedType.includes(x.type)&&typeof x.allDay==="boolean"&&typeof x.notes==="string"&&x.notes.length<=1000&&(!x.id||validId(x.id))}
async function commitmentsList(env){let out=[],cursor; do{const page=await env.RECORDS.list({prefix:COMMIT_PREFIX,limit:1000,...(cursor?{cursor}:{})});const chunk=await Promise.all(page.objects.map(async o=>{const x=await env.RECORDS.get(o.key);return x?JSON.parse(await x.text()):null}));out.push(...chunk.filter(Boolean));if(out.length>10000)throw new Error("Too many commitments");cursor=page.truncated?page.cursor:null}while(cursor);return out.sort((a,b)=>(a.date+" "+a.start).localeCompare(b.date+" "+b.start))}

const DOC_PREFIX="private-docs-v1/";
function docPath(value){if(typeof value!=="string"||value.length>1100||value.includes("\u0000")||value.split("/").some(x=>!x||x==="."||x==="..")||value.includes("://")||! /\/(Job Application Details|Submitted Resume)\.pdf$/.test(value))return null;return value}
function pathFromURL(value){return docPath(value)}
const digest=async (bytes,algorithm="SHA-256")=>Array.from(new Uint8Array(await crypto.subtle.digest(algorithm,bytes)),x=>x.toString(16).padStart(2,"0")).join("");
function decode64(s,max){if(typeof s!=="string"||s.length>Math.ceil(max/3)*4+4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error("Bad base64");const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(!b.length||b.length>max)throw Error("Bad length");return b}
async function docHandler(req,env,u){
 if(!env.RECORDS)return asJSON({error:"Document storage unavailable"},503);
 const path=docPath(u.searchParams.get("path"));if(!path)return asJSON({error:"Invalid document path"},400);
 const rows=await load(env);if(!rows.some(r=>[r.detailsURL,r.resumeURL].some(x=>pathFromURL(x)===path)))return asJSON({error:"Document not in application archive"},404);
 const key=DOC_PREFIX+await digest(new TextEncoder().encode(path))+"/",route=u.pathname.slice("/api/documents/".length);
 if(req.method==="POST"&&route==="sync"){
  if(req.headers.get("origin")&&req.headers.get("origin")!==u.origin)return asJSON({error:"Cross-origin request rejected"},403);
  if(!(req.headers.get("content-type")||"").toLowerCase().startsWith("application/json"))return asJSON({error:"JSON required"},415);
  if(Number(req.headers.get("content-length")||0)>24_000_000)return asJSON({error:"Payload too large"},413);
  const raw=await req.text();if(raw.length>24_000_000)return asJSON({error:"Payload too large"},413);let x;try{x=JSON.parse(raw)}catch{return asJSON({error:"Invalid JSON"},400)}
  if(!x||typeof x.sha256!=="string"||!/^[a-f0-9]{64}$/.test(x.sha256)||!Array.isArray(x.pages)||x.pages.length<1||x.pages.length>80)return asJSON({error:"Invalid document"},400);
  let pdf;try{pdf=decode64(x.pdf,8_000_000)}catch{return asJSON({error:"Invalid PDF bytes"},400)}if(new TextDecoder().decode(pdf.slice(0,5))!=="%PDF-"||await digest(pdf)!==x.sha256)return asJSON({error:"PDF checksum mismatch"},400);
  const pages=[];try{for(const p of x.pages){const b=decode64(p.png,4_000_000);if(b[0]!==137||b[1]!==80||b[2]!==78||b[3]!==71||b[4]!==13||b[5]!==10||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width>6000||p.height>6000||typeof p.text!=="string"||p.text.length>100000)throw Error("Bad page");pages.push({b,width:p.width,height:p.height,text:p.text})}}catch{return asJSON({error:"Invalid rendered pages"},400)}
  const version=key+x.sha256+"/";await env.RECORDS.put(version+"original.pdf",pdf,{httpMetadata:{contentType:"application/pdf"}});
  for(let i=0;i<pages.length;i++)await env.RECORDS.put(version+(i+1)+".png",pages[i].b,{httpMetadata:{contentType:"image/png"}});
  const meta={sha256:x.sha256,pages:pages.map(({width,height,text})=>({width,height,text}))};await env.RECORDS.put(key+"meta.json",JSON.stringify(meta),{httpMetadata:{contentType:"application/json"}});return asJSON({saved:true,sha256:meta.sha256,pages:meta.pages.length});
 }
 if(req.method!=="GET"&&req.method!=="HEAD")return asJSON({error:"Method not allowed"},405);
 const obj=await env.RECORDS.get(key+"meta.json");if(!obj)return asJSON({error:"Document not synced"},404);
 const meta=JSON.parse(await obj.text());if(route==="meta")return asJSON(meta);
 const version=key+meta.sha256+"/";let file,type,disposition;
 if(route==="pdf"){file="original.pdf";type="application/pdf";disposition='attachment; filename="'+(path.endsWith("Submitted Resume.pdf")?"Submitted Resume.pdf":"Job Application Details.pdf")+'"'}
 else if(route==="page"){const n=Number(u.searchParams.get("page"));if(!Number.isInteger(n)||n<1||n>meta.pages.length)return asJSON({error:"Page not found"},404);file=n+".png";type="image/png"}
 else return asJSON({error:"Unknown document action"},404);
 const body=await env.RECORDS.get(version+file);if(!body)return asJSON({error:"Document page missing"},404);
 return new Response(req.method==="HEAD"?null:body.body,{headers:{...headers,"content-type":type,...(disposition?{"content-disposition":disposition}:{})}});
}
export default {async fetch(req,env){
 const u=new URL(req.url);
 try{
 if(u.pathname==="/api/settings"){
 if(req.method==="GET")return asJSON(await loadPolicy(env));
 if(req.method!=="POST")return asJSON({error:"Method not allowed"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==u.origin)return asJSON({error:"Cross-origin request rejected"},403);
 if(!(req.headers.get("content-type")||"").toLowerCase().startsWith("application/json"))return asJSON({error:"JSON required"},415);
 const raw=await req.text();if(raw.length>20000)return asJSON({error:"Payload too large"},413);
 let x;try{x=JSON.parse(raw)}catch{return asJSON({error:"Invalid JSON"},400)}
 if(!x||!validatePolicy(x.settings)||!Number.isInteger(x.expectedRevision))return asJSON({error:"Check quotas, time values and field limits"},400);
 const previous=await loadPolicy(env);if(x.expectedRevision!==previous.revision)return asJSON({error:"Settings changed; reload before saving"},409);
 const next={settings:x.settings,revision:previous.revision+1,updatedAt:new Date().toISOString()};
 await env.RECORDS.put(POLICY_KEY,JSON.stringify(next),{httpMetadata:{contentType:"application/json"}});
 return asJSON(await loadPolicy(env))
 }
 if(u.pathname.startsWith("/api/documents/"))return await docHandler(req,env,u);

 if((u.pathname==="/api/commitments"||u.pathname.startsWith("/api/commitments/"))){
   // Owner-only access is enforced by Sites before execution; no cross-origin writes.
   if(!env.RECORDS)return asJSON({error:"Calendar unavailable"},503);
   if(req.method==="GET"&&u.pathname==="/api/commitments")return asJSON(await commitmentsList(env));
   if(!["POST","DELETE"].includes(req.method))return asJSON({error:"Method not allowed"},405);
   if(req.headers.get("origin")&&req.headers.get("origin")!==u.origin)return asJSON({error:"Cross-origin request rejected"},403);
   if(!(req.headers.get("content-type")||"").toLowerCase().startsWith("application/json"))return asJSON({error:"JSON required"},415);
   if(req.method==="POST"&&u.pathname==="/api/commitments"){
     const raw=await req.text();if(raw.length>8000)return asJSON({error:"Payload too large"},413);
     let x;try{x=JSON.parse(raw)}catch{return asJSON({error:"Invalid JSON"},400)}
     if(!validCommit(x))return asJSON({error:"Invalid commitment"},400);
     let id=x.id;if(id&&!await env.RECORDS.get(COMMIT_PREFIX+id))return asJSON({error:"Commitment not found"},404);
     if(!id)id=crypto.randomUUID();
     const saved={id,date:x.date,start:x.allDay?"00:00":x.start,end:x.allDay?"23:59":x.end,title:x.title.trim(),type:x.type,status:x.status,allDay:x.allDay,notes:x.notes.trim(),updatedAt:new Date().toISOString()};
     await env.RECORDS.put(COMMIT_PREFIX+id,JSON.stringify(saved),{httpMetadata:{contentType:"application/json"}});return asJSON(saved)
   }
   if(req.method==="DELETE"&&u.pathname.startsWith("/api/commitments/")){
    const id=u.pathname.slice("/api/commitments/".length);if(!validId(id))return asJSON({error:"Invalid commitment ID"},400);
    if(!await env.RECORDS.get(COMMIT_PREFIX+id))return asJSON({error:"Commitment not found"},404);
    await env.RECORDS.delete(COMMIT_PREFIX+id);return asJSON({deleted:true})
   }
   return asJSON({error:"Invalid calendar request"},400);
 }

 if(req.method==='POST'&&['/api/records','/api/reports'].includes(u.pathname)){
 const isReport=u.pathname.endsWith('/reports');
 // Sites owner-only access policy is enforced before this handler.
 // Browser cross-origin writes are not allowed; cloud tasks use service access.
 if(req.headers.get('origin')&&req.headers.get('origin')!==u.origin)return asJSON({error:'Cross-origin request rejected'},403);
 if(!(req.headers.get('content-type')||'').toLowerCase().startsWith('application/json'))return asJSON({error:'JSON required'},415);
 const raw=await req.text();if(raw.length>8_000_000)return asJSON({error:'Payload too large'},413);
 let rows;try{rows=JSON.parse(raw)}catch{return asJSON({error:'Invalid JSON'},400)}
 if(!(isReport?validateReports(rows):validate(rows)))return asJSON({error:'Invalid record or report schema or duplicate'},400);
 await env.RECORDS.put(isReport?REPORT_KEY:KEY,JSON.stringify(rows),{httpMetadata:{contentType:'application/json'}});
 const saved=await (isReport?loadReports(env):load(env));return asJSON({saved:saved.length});
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return asJSON({error:'Method not allowed'},405);
 if(u.pathname==='/api/records')return asJSON(await load(env));
 if(u.pathname==='/api/reports')return asJSON(await loadReports(env));
 if(u.pathname!=='/')return new Response("Not found",{status:404,headers});
 const [rows,reportList,policy]=await Promise.all([load(env),loadReports(env),loadPolicy(env)]);
 const html=TEMPLATE.replace(POLICY_MARKER,()=>'<script id="policy" type="application/json">'+JSON.stringify(policy).replace(/</g,"\\u003c")+'</script>').replace(marker,()=>'<script id="records" type="application/json">'+JSON.stringify(rows).replace(/</g,"\\u003c")+'</script>').replace(reportMarker,()=>'<script id="reports" type="application/json">'+JSON.stringify(reportList).replace(/</g,"\\u003c")+'</script>');
 return new Response(req.method==='HEAD'?null:html,{headers:{...headers,"content-type":"text/html; charset=utf-8","content-security-policy":"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"}});
 }catch{return asJSON({error:'Record storage unavailable'},503)}
}};
