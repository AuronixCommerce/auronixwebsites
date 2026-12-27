"use client";
import {IndustryPicker} from "./industry-picker";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {ArrowLeft,ArrowRight,ArrowUpRight,Check,Download} from "lucide-react";
import {industries,site} from "@/lib/content";
import {Proof} from "./proof";
const fields={
 business:"Business name",industry:"Industry",name:"Contact name",email:"Email",phone:"Phone (optional)",website:"Existing website (optional)",
 description:"Describe your business",objectives:"Website objectives",audience:"Target audience",pages:"Required pages",features:"Required features",
 design:"Design preferences",branding:"Branding requirements",content:"Existing content and content needs",requirements:"Additional requirements",
 budget:"Budget preference (optional)",timeline:"Desired timeline (optional)",
};
type Field=keyof typeof fields;
type Values=Partial<Record<Field,string>>;
const intake:Field[][]=[["business","industry","name","email","phone","website"],["description","audience","objectives","pages","features"],["design","branding","content","requirements","budget","timeline"],[]];
const planner:Field[][]=[["business","industry","website"],["objectives"],["audience"],["pages"],["features"],["design"],["branding","content"],["description","requirements","budget","timeline"],[]];
const intakeTitles=["Business & contact","Website goals","Design & requirements","Review your request"];
const plannerTitles=["Business type","Website objectives","Target audience","Required pages","Required features","Visual preferences","Branding & content","Project requirements","Review your plan"];
const requiredIntake=new Set<Field>(["business","industry","name","email","description"]);
const requiredPlanner=new Set<Field>(["business","industry","objectives"]);
const savedKey="aw-intake-draft",plannerKey="aw-plan-draft";
function cleanValues(v:unknown):Values{
 if(!v||typeof v!=="object")return {};
 return Object.fromEntries(Object.entries(v).filter(([k,x])=>k in fields&&typeof x==="string").map(([k,s])=>[k,String(s).slice(0,2400)]));
}
function fieldInput(key:Field,values:Values,update:(key:Field,value:string)=>void,required:Set<Field>){
 const value=values[key]||"";
 const req=required.has(key);
 if(key==="industry")return <IndustryPicker key={key} required={req} value={value} onChange={v=>update(key,v)}/>;
 return <label key={key}>{fields[key]}{req?" *":""}{["description","audience","objectives","requirements","branding","content","features","pages","design"].includes(key)?<textarea required={req} minLength={key==="description"&&req?15:undefined} maxLength={key==="description"?2400:key==="requirements"?1200:800} value={value} onChange={e=>update(key,e.target.value)}/>:<input required={req} type={key==="email"?"email":key==="website"?"url":key==="phone"?"tel":"text"} autoComplete={key==="email"?"email":key==="name"?"name":key==="phone"?"tel":undefined} maxLength={key==="website"?300:key==="email"?254:120} value={value} onChange={e=>update(key,e.target.value)} placeholder={key==="website"?"https://example.com":undefined}/>}</label>;
}
function summary(values:Values){
 return "AURONIX WEBSITES\nWebsite project brief\n\n"+Object.entries(fields).map(([k,title])=>title+"\n"+(values[k as Field]||"To be confirmed")).join("\n\n");
}
function download(values:Values){
 const data=summary(values);
 const url=URL.createObjectURL(new Blob([data],{type:"text/plain;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download="Auronix-Website-Brief.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function readDraft(key:string){try{return cleanValues(JSON.parse(localStorage.getItem(key)||"{}"));}catch{return {};}}
export function ProjectForm({mode,emailOnly=false}:{emailOnly?:boolean;mode:"intake"|"planner"|"brief"}){
 const router=useRouter(),isIntake=mode==="intake",single=mode==="brief";
 const [values,setValues]=useState<Values>({}),[step,setStep]=useState(0),[loaded,setLoaded]=useState(false);
 const [consent,setConsent]=useState(false),[proof,setProof]=useState(""),[attempt,setAttempt]=useState(0),[trap,setTrap]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [source,setSource]=useState("direct"),[requestId,setRequestId]=useState(""),[result,setResult]=useState<{reference:string;token:string;emailSent:boolean}|null>(null);
 const groups=single?[Object.keys(fields).filter(k=>!["name","email","phone"].includes(k)) as Field[],[]]:isIntake?intake:planner;
 const titles=single?["Edit your project brief","Review your project brief"]:isIntake?intakeTitles:plannerTitles;
 const key=isIntake?savedKey:plannerKey;
 const final=step===groups.length-1;
 useEffect(()=>{
  const transfer=sessionStorage.getItem(isIntake?"aw-transfer":"aw-aio-brief");
  const next={...readDraft(key)};
  if(transfer){try{Object.assign(next,cleanValues(JSON.parse(transfer)));}catch{}sessionStorage.removeItem(isIntake?"aw-transfer":"aw-aio-brief");}
  if(next.industry&&!industries.some(i=>i.title===next.industry))next.industry="Other";
  setValues(next);
  const query=new URLSearchParams(location.search), raw=(query.get("utm_medium")||"").toLowerCase();
  setSource(({email:"email",organic:"organic",social:"social",referral:"referral"} as Record<string,string>)[raw]||(document.referrer&&new URL(document.referrer).origin!==location.origin?"referral":"direct"));
  const existing=sessionStorage.getItem("aw-request-id");
  const id=existing||crypto.randomUUID();sessionStorage.setItem("aw-request-id",id);setRequestId(id);setLoaded(true);
 },[key,isIntake]);
 function update(field:Field,value:string){setValues(v=>({...v,[field]:value}));}
 function go(next:number){setStep(next);setNotice("");document.getElementById("form-heading")?.scrollIntoView({block:"nearest"});}
 async function submit(e:React.FormEvent){
  e.preventDefault();setNotice("");
  if(!final){if(!single&&groups[step].includes("industry")&&!values.industry){setNotice("Select an industry to continue.");document.querySelector<HTMLButtonElement>(".aw-choice")?.focus();return;}go(step+1);return;}
  if(!isIntake){download(values);return;}
  if(!consent||busy||!requestId)return;
  const missing=intake.findIndex(group=>group.some(f=>requiredIntake.has(f)&&!values[f]?.trim()));
  if(missing>=0){go(missing);return;}
  if(emailOnly){
    const body=encodeURIComponent(summary(values));
    const long=body.length>1650;
    if(long)download(values);
    setNotice(long?"Attach the downloaded brief and send the message in your email app. Nothing has been submitted online.":"Send the draft in your email app. If it didn’t open, download your brief and email it to "+site.email+".");
    window.location.href="mailto:"+site.email+"?subject=Free%20homepage%20concept&body="+(long?"Please%20see%20my%20attached%20website%20brief.":body);
    return;
  }
  setBusy(true);
  try{
   const r=await fetch("/api/leads",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...values,confirmed:true,requestId,source,trap,proof})});
   const data=await r.json();if(!r.ok)throw new Error(data.error||"Request was not saved.");
   setResult(data);localStorage.removeItem(savedKey);sessionStorage.removeItem("aw-request-id");
  }catch(e){setNotice(e instanceof Error?e.message:"Request was not saved. Please retry.");}
  finally{setBusy(false);setAttempt(v=>v+1);}
 }
 if(result)return <section className="form-shell"><span className="eyebrow"><Check size={16}/> REQUEST SAVED</span><h2>{result.reference}</h2><p>{result.emailSent?"Your confirmation was accepted by our mail server.":"Your request was saved. Email confirmation is unavailable. Keep the private tracking link below."}</p><Link className="button primary" href={"/track#token="+result.token}>Track your request <ArrowUpRight size={17}/></Link></section>;
 return <form className="form-shell" onSubmit={submit}>
 <div className="row spread"><span className="eyebrow">STEP {step+1} OF {groups.length}</span><button type="button" className="text-link" disabled={!loaded} onClick={()=>{localStorage.setItem(key,JSON.stringify(values));setNotice("Draft saved on this device.");}}>Save draft</button></div>
 <div className="progress" aria-hidden="true">{groups.map((_,i)=><span key={i} className={i<=step?"filled":""}/>)}</div>
 {emailOnly&&step===0&&<p className="mail-option">Prefer to email us directly? <a className="text-link" href={"mailto:"+site.email+"?subject=Free%20homepage%20concept"}>{site.email}</a></p>}
 <h2 id="form-heading" key={step}>{titles[step]}</h2>
 {!final?<div className="form-grid">{groups[step].map(f=>fieldInput(f,values,update,isIntake?requiredIntake:single?new Set<Field>():requiredPlanner))}</div>:<>
 {emailOnly&&<p>Send the request from your email app to <b>{site.email}</b>. Online tracking is unavailable for email requests. <button type="button" className="text-link" onClick={()=>download(values)}>Download brief <Download size={15}/></button></p>}
 <dl className="review">{Object.entries(values).filter(([,v])=>v?.trim()).map(([k,v])=><div key={k}><dt>{fields[k as Field]}</dt><dd>{v}</dd></div>)}</dl>
 {isIntake&&<><label className="check-label"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/>I confirm Auronix Websites may use these details to respond to this request.</label>{!emailOnly&&<Proof onToken={setProof} attempt={attempt}/>}</>}
 </>}
 <label className="trap" aria-hidden="true">Leave this field empty<input tabIndex={-1} autoComplete="off" value={trap} onChange={e=>setTrap(e.target.value)}/></label>
 {notice&&<p className="notice" role="status">{notice}</p>}
 <div className="form-actions">{step>0?<button className="button outline" type="button" onClick={()=>go(step-1)}><ArrowLeft size={16}/> Back</button>:<span/>}
 <div className="row">{final&&!isIntake&&<button className="button outline" type="button" onClick={()=>{sessionStorage.setItem("aw-transfer",JSON.stringify(values));router.push("/free-demo");}}>Convert to demo request</button>}
 <button className="button primary" disabled={busy||!loaded||(final&&isIntake&&(!consent||!emailOnly&&!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!proof))}>{busy?"Saving…":!final?"Continue":isIntake?emailOnly?"Open email draft":"Submit demo request":"Download brief"}{final&&!isIntake?<Download size={17}/>:<ArrowRight size={17}/>}</button></div></div>
 {!isIntake&&final&&<Link className="text-link" href={"/aio?prompt="+encodeURIComponent("Help me refine a website brief for "+(values.industry||"my business")+". My goals are: "+(values.objectives||"not decided yet"))}>Continue planning with AIO <ArrowUpRight size={17}/></Link>}
 </form>;
}
export function ContactForm(){
 const [proof,setProof]=useState(""),[attempt,setAttempt]=useState(0),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 return <form className="form-shell" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;setBusy(true);setStatus("");try{const data=Object.fromEntries(new FormData(form));const r=await fetch("/api/contact",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...data,proof})});const out=await r.json();if(!r.ok)throw new Error(out.error);setStatus(out.emailSent?"Inquiry saved. Confirmation accepted by the mail server.":"Inquiry saved. Confirmation email is unavailable.");form.reset();}catch(e){setStatus(e instanceof Error?e.message:"Could not save your inquiry.");}finally{setBusy(false);setAttempt(a=>a+1);}}}>
 <div className="form-grid"><label>Name<input name="name" required maxLength={120} autoComplete="name"/></label><label>Email<input name="email" type="email" maxLength={254} required autoComplete="email"/></label><label className="full">How can we help?<textarea name="message" minLength={15} maxLength={2400} required/></label></div>
 <label className="trap" aria-hidden="true">Leave empty<input name="trap" tabIndex={-1} autoComplete="off"/></label><Proof onToken={setProof} attempt={attempt}/><button className="button primary" disabled={busy||!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!proof}>{busy?"Saving…":"Send inquiry"} <ArrowRight size={17}/></button>{status&&<p className="notice" role="status">{status}</p>}</form>;
}
export function TrackForm(){
 const [token,setToken]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[result,setResult]=useState<{reference:string;business:string;status:string}|null>(null);
 useEffect(()=>{const initial=new URLSearchParams(location.hash.slice(1)).get("token");if(initial){setToken(initial);history.replaceState(null,"",location.pathname);}},[]);
 return <form className="form-shell" onSubmit={async e=>{e.preventDefault();setBusy(true);setStatus("");setResult(null);try{const r=await fetch("/api/track",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token:token.trim()})});const out=await r.json();if(!r.ok)throw new Error(out.error);setResult(out);}catch(e){setStatus(e instanceof Error?e.message:"Tracking is unavailable.");}finally{setBusy(false);}}}><label>Private tracking token<input required value={token} maxLength={100} onChange={e=>setToken(e.target.value)} autoComplete="off"/></label><button className="button primary spaced" disabled={busy}>{busy?"Checking…":"Check status"} <ArrowRight size={17}/></button>{status&&<p className="error" role="alert">{status}</p>}{result&&<div className="notice" role="status"><strong>{result.reference} · {result.business}</strong><p>{result.status}</p></div>}</form>;
}
