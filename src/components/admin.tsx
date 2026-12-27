"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useState} from "react";
import {ArrowUpRight,Menu} from "lucide-react";
import {sections,type Section} from "@/lib/admin-model";
import {industries,statuses} from "@/lib/content";
export type GridRow={id:string;title:string;secondary:string;status:string;reference:string;created:string;description:string;details:string;email:string;leadId:string;followUp:string;assigned:string;currency:string;total:number;notes?:{text:string;date:string}[]};
export function AdminChrome({children,role}:{children:React.ReactNode;role:string}){
 const path=usePathname(),router=useRouter(),[open,setOpen]=useState(false);
 return <div className="admin-shell"><div className="admin-top row spread"><Link href="/admin" className="brand"><img src="/branding/logo.svg" width="298" height="48" alt="Auronix Websites admin"/></Link><button aria-label="Toggle admin navigation" onClick={()=>setOpen(!open)}><Menu size={22}/></button></div><aside className={"admin-nav "+(open?"open":"")}><Link href="/admin" onClick={()=>setOpen(false)}>Overview</Link><Link className={path==="/admin/documents"?"active":""} href="/admin/documents" onClick={()=>setOpen(false)}>Document Studio</Link>{Object.entries(sections).map(([key,s])=><Link className={path.startsWith("/admin/"+key)?"active":""} key={key} href={"/admin/"+key} onClick={()=>setOpen(false)}>{s.label}</Link>)}<button onClick={async()=>{await fetch("/api/admin/session",{method:"DELETE"});router.push("/admin/login");router.refresh();}}>Sign out · {role}</button></aside><section className="admin-main">{children}</section></div>;
}
export function AdminLogin(){
 const router=useRouter(),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[verify,setVerify]=useState(false);
 return <form className="admin-login" onSubmit={async e=>{
   e.preventDefault();if(busy)return;setStatus("");setBusy(true);
   try{
    const data=Object.fromEntries(new FormData(e.currentTarget));
    const res=await fetch("/api/admin/session",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
    const result=await res.json();if(!res.ok)throw new Error(result.error);
    if(result.verify){setVerify(true);return;}
    router.replace("/admin");router.refresh();
   }catch(e){setStatus(e instanceof Error?e.message:"Sign-in failed.");}
   finally{setBusy(false);}
 }}>
 {verify?<label key="code">Security code from your email<input autoFocus name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} pattern="[0-9]{6}"/></label>:<>
 <label>Email<input name="email" autoComplete="username" required type="email"/></label>
 <label>Password<input name="password" autoComplete="current-password" required type="password"/></label></>}
 <button className="button primary" disabled={busy}>{busy?"Checking…":verify?"Verify code":"Sign in"}</button>
 {verify&&<button type="button" disabled={busy} onClick={()=>{setVerify(false);setStatus("");}}>Back to sign in</button>}
 {status&&<p className="error" role="alert">{status}</p>}</form>;
}
function parseCSV(input:string){
 const out:string[][]=[];let cell="",line:string[]=[],quoted=false;
 for(let i=0;i<input.length;i++){
  const char=input[i];
  if(char==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(!quoted&&char===","){line.push(cell);cell="";}
  else if(!quoted&&char==="\n"){line.push(cell);if(line.some(Boolean))out.push(line);line=[];cell="";}
  else if(char!=="\r"||quoted)cell+=char;
 }
 if(quoted)throw new Error("A quoted CSV field was never closed.");
 if(cell||line.length){line.push(cell);out.push(line);}
 const header=out.shift()?.map(v=>v.replace(/^\uFEFF/,"").trim().toLowerCase())||[];
 const names=["business","name","email","description"];
 if(!names.every(k=>header.includes(k)))throw new Error("CSV columns required: business, name, email, description.");
 return out.map(row=>Object.fromEntries(names.map(k=>[k,row[header.indexOf(k)]?.trim()||""])));
}
export function AdminTools({section,rows,lead,canWrite}:{section:Section;rows:GridRow[];lead?:GridRow;canWrite:boolean}){
 const router=useRouter();
 const page=rows.length?rows[0]:undefined;
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[attachment,setAttachment]=useState(""),[draft,setDraft]=useState<GridRow|undefined>(),[sort,setSort]=useState<"date"|"title">("date"),[letter,setLetter]=useState("");
 const [lines,setLines]=useState([{label:"",quantity:1,unit:0}]);
 const [previewLead,setPreviewLead]=useState(lead?.id||"");
 const [paidId,setPaidId]=useState("");
 async function action(data:object){
  if(busy)return;
  setBusy(true);setMessage("");setAttachment("");
  try{
   const r=await fetch("/api/admin/action",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
   const result=await r.json();if(!r.ok)throw new Error(result.error);
   setAttachment(result.url||result.documentUrl||"");
   setMessage(result.added!==undefined?result.added+" imported, "+result.skipped+" skipped.":result.emailSent===false?"Saved. Email delivery was unavailable.":result.emailSent===true?"Saved. Email accepted by the mail server.":"Saved.");
   router.refresh();if("action" in data&&data.action==="removeLead")router.push("/admin/leads");
  }catch(e){setMessage(e instanceof Error?e.message:"Action failed.");}
  finally{setBusy(false);}
 }
 const visible=rows.filter(r=>(r.title+" "+r.status+" "+r.reference+" "+r.email).toLowerCase().includes(letter.toLowerCase()));
 if(sort==="title")visible.sort((a,b)=>a.title.localeCompare(b.title));
 const general=["projects","customers","portfolio","services","industries","faqs","settings"].includes(section);
 return <>
 {message&&<p role="status" className="notice">{message}</p>}{attachment&&<div className="notice"><label>Created link<input value={attachment} readOnly/></label><a className="text-link" href={attachment} target="_blank" rel="noreferrer">Open <ArrowUpRight size={15}/></a></div>}
 {lead?<><dl className="review">{Object.entries({Reference:lead.reference,Business:lead.title,Email:lead.email,Status:lead.status,Details:lead.description}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <h2>Internal notes</h2>{lead.notes?.length?<ul className="feature-list">{lead.notes.map((n,i)=><li key={i}>{n.text}<p>{n.date}</p></li>)}</ul>:<p>No notes yet.</p>}
 {canWrite&&<><form className="admin-form" onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));void action({action:"saveLead",id:lead.id,...f});}}><h2>Update lead</h2><div className="form-grid"><label>Status<select name="status" defaultValue={lead.status}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><label>Assigned to<input name="assigned" defaultValue={lead.assigned} maxLength={100}/></label><label>Follow-up date<input type="date" name="followUp" defaultValue={lead.followUp}/></label><label className="full">Add note<textarea name="note" maxLength={2500}/></label></div><button className="button primary" disabled={busy}>Save lead</button></form>
 <button className="button outline spaced" disabled={busy} onClick={()=>{if(window.confirm("Permanently delete this lead, its notes and supported linked records?"))void action({action:"removeLead",id:lead.id,confirmed:true});}}>Delete lead data</button></>}</>:
 <>
 {section==="leads"&&canWrite&&<div className="actions"><Link className="button outline" href="/api/admin/export" prefetch={false} download>Export leads CSV</Link><label className="file-label">Import validated CSV<input type="file" accept=".csv,text/csv" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>90000)throw new Error("Use a CSV smaller than 90 KB.");const input=await file.text();const rows=parseCSV(input);if(!rows.length||rows.length>100)throw new Error("Import 1–100 rows at a time.");if(window.confirm("Import "+rows.length+" leads? Duplicate email addresses will be skipped."))await action({action:"importLeads",rows});}catch(error){setMessage(error instanceof Error?error.message:"Import failed.");}e.target.value="";}}/></label></div>}
 <div className="form-grid"><label>Filter records on this page<input type="search" value={letter} onChange={e=>setLetter(e.target.value)}/></label><label>Sort<select value={sort} onChange={e=>setSort(e.target.value as "date"|"title")}><option value="date">Newest first</option><option value="title">Title A–Z</option></select></label></div>
 {visible.length?<div className="table-wrap"><table><thead><tr><th>Record</th><th>Status</th><th>Created</th><th>Action</th></tr></thead><tbody>{visible.map(r=><tr key={r.id}><td><strong>{r.title}</strong><small>{r.secondary||r.reference}</small>{r.description&&section==="feedback"&&<p>{r.description}</p>}</td><td>{r.status||"—"}</td><td>{r.created}</td><td>
 {section==="leads"?<Link href={"/admin/leads/"+r.id}>Open <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></Link>:section==="demos"&&canWrite&&r.status==="Active"?<button disabled={busy} onClick={()=>{if(window.confirm("Revoke this private link?"))void action({action:"revokePreview",id:r.id});}}>Revoke</button>:["quotations","invoices"].includes(section)?<div className="row"><a href={"/api/admin/document/"+section+"/"+r.id}>Download PDF</a><Link href={"/admin/documents?kind="+section+"&legacy="+r.id}>Copy to Studio</Link>{section==="invoices"&&r.status!=="Paid"&&canWrite&&<button onClick={()=>setPaidId(r.id)}>Record payment</button>}</div>:section==="emails"&&r.status==="failed"&&canWrite?<button onClick={()=>void action({action:"retryEmail",id:r.id})}>Retry delivery</button>:general&&canWrite?<button onClick={()=>setDraft(r)}>Edit</button>:"—"}
 </td></tr>)}</tbody></table></div>:<p className="empty">{page?"No matching records on this page.":"No records yet."}</p>}
 </>}
 {canWrite&&(section==="demos"||lead)&&<form className="admin-form" onSubmit={e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));void action({action:"createPreview",...data,days:Number(data.days),notify:data.notify==="on"});}}>
 <h2>Create a private preview</h2><div className="form-grid"><label>Lead ID<input name="leadId" required value={previewLead} onChange={e=>setPreviewLead(e.target.value)}/></label><label>Concept title<input name="title" required maxLength={180}/></label><label>Website layout<select name="industry">{industries.map(i=><option key={i.slug} value={i.slug}>{i.title}</option>)}</select></label><label>Expires after days<input name="days" type="number" defaultValue={14} min={1} max={60} required/></label><label className="full">Approved HTTPS concept URL (optional)<input name="url" type="url"/></label><label className="full">Concept notes<textarea name="summary" maxLength={6000}/></label><label className="check-label"><input name="notify" type="checkbox"/>Send the private link to this lead by email</label></div><button className="button primary" disabled={busy}>Create preview</button></form>}
 {canWrite&&general&&<form key={draft?.id||"new"} className="admin-form" onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));void action({action:"saveRecord",section,id:draft?.id,...f});}}>
 <h2>{draft?"Edit "+draft.title:"Create record"}</h2><div className="form-grid"><label>Title<input name="title" maxLength={180} required defaultValue={draft?.title}/></label><label>Status<select name="status" defaultValue={draft?.status||"Draft"}>{["Draft","Active","Review","Completed","Archived"].map(s=><option key={s}>{s}</option>)}</select></label><label>Email (optional)<input name="email" type="email" defaultValue={draft?.email}/></label><label className="full">Description<textarea name="description" maxLength={6000} defaultValue={draft?.description}/></label><label className="full">Scope, milestones, content or internal notes<textarea name="details" maxLength={6000} defaultValue={draft?.details}/></label></div><button className="button primary" disabled={busy}>Save record</button>{draft&&<button type="button" className="button outline" onClick={()=>setDraft(undefined)}>Create another</button>}</form>}
 {canWrite&&(section==="quotations"||section==="invoices")&&<details><summary>Quick entry using the original form</summary><form className="admin-form" onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));void action({action:"createDocument",kind:section,data:{...f,taxBps:Math.round(Number(f.taxBps)*100),discountMinor:Math.round(Number(f.discountMinor)*100),items:lines.map(l=>({label:l.label,quantity:l.quantity,unitMinor:Math.round(l.unit*100)}))}});}}>
 <h2>Prepare {section==="invoices"?"invoice":"quotation"}</h2><div className="form-grid"><label>Document title<input name="title" required maxLength={180}/></label><label>Customer<input name="customer" required maxLength={180}/></label><label>Customer email<input name="email" type="email"/></label><label>Currency<select name="currency">{["USD","CAD","GBP","EUR","AUD","PKR"].map(c=><option key={c}>{c}</option>)}</select></label><label>Tax rate (%)<input name="taxBps" type="number" min={0} max={100} step={0.01} defaultValue={0}/></label><label>Discount amount<input name="discountMinor" type="number" min={0} step={0.01} defaultValue={0}/></label><label>Due / valid until<input name="dueDate" type="date"/></label><label className="full">Project scope and hosting costs<textarea name="scope" maxLength={6000}/></label><label>Payment terms<textarea name="terms" maxLength={6000}/></label><label>Revision allowances<textarea name="revisions" maxLength={6000}/></label></div>
 {lines.map((line,i)=><div key={i} className="form-grid line-item"><label>Line item {i+1}<input required value={line.label} onChange={e=>setLines(v=>v.map((l,n)=>n===i?{...l,label:e.target.value}:l))}/></label><label>Quantity<input type="number" required min={1} max={1000} value={line.quantity} onChange={e=>setLines(v=>v.map((l,n)=>n===i?{...l,quantity:Number(e.target.value)}:l))}/></label><label>Unit price<input type="number" required min={0} step={0.01} value={line.unit} onChange={e=>setLines(v=>v.map((l,n)=>n===i?{...l,unit:Number(e.target.value)}:l))}/></label>{lines.length>1&&<button type="button" onClick={()=>setLines(v=>v.filter((_,n)=>n!==i))}>Remove line</button>}</div>)}
 <div className="actions"><button type="button" className="button outline" disabled={lines.length>=30} onClick={()=>setLines(v=>[...v,{label:"",quantity:1,unit:0}])}>Add line</button><button className="button primary" disabled={busy}>Save and generate PDF</button></div></form></details>}
 {paidId&&canWrite&&<form className="admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void action({action:"recordPayment",id:paidId,evidence:f.get("evidence"),confirmed:f.get("confirmed")==="on"});}}><h2>Record verified payment</h2><label>Payment evidence or receipt reference<input required name="evidence" minLength={4} maxLength={400}/></label><label className="check-label"><input type="checkbox" name="confirmed" required/>I verified that this payment was received.</label><button className="button primary" disabled={busy}>Record as paid</button><button type="button" className="button outline" onClick={()=>setPaidId("")}>Cancel</button></form>}
 </>;
}
