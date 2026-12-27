import {paid,type RecordDoc} from "./documents/model";
import type {GridRow} from "@/components/admin";
import type {Section} from "./admin-model";
import {list,type Entry} from "./store";
import type {Group} from "./website-data";

export async function records(group:Group|"feedback"|"previews"|""){
 if(!group)return [];
 const rows:Entry[]=group==="feedback"||group==="previews"
  ?(await list("leads")).flatMap(entry=>Object.entries(entry.data[group]||{}).map(([id,data])=>({id,data})))
  :await list(group);
 const when=(r:Entry)=>r.data.createdAt||r.data.updatedAt||0;
 return rows.sort((a,b)=>when(b)-when(a)||a.id.localeCompare(b.id));
}
export function row(doc:Entry,section:Section):GridRow{
 const d=doc.data;
 const date=d.createdAt||d.updatedAt;
 const iso=date?new Date(date).toISOString().slice(0,10):"—";
 const description=section==="leads"?[d.description,d.industry&&"Industry: "+d.industry,d.website&&"Website: "+d.website,d.phone&&"Phone: "+d.phone,d.audience&&"Audience: "+d.audience,d.objectives&&"Objectives: "+d.objectives,d.pages&&"Pages: "+d.pages,d.features&&"Features: "+d.features,d.design&&"Design: "+d.design,d.branding&&"Branding: "+d.branding,d.content&&"Content: "+d.content,d.budget&&"Budget: "+d.budget,d.timeline&&"Timeline: "+d.timeline,d.requirements&&"Requirements: "+d.requirements,d.message].filter(Boolean).join("\n"):String(d.description||d.message||d.summary||"");
 return {id:doc.id,title:String(d.title||d.business||d.job?.subject||d.reference||"Record"),secondary:String(d.reference||d.email||d.job?.to||""),status:String(d.status||""),
 reference:String(d.reference||""),created:iso,description,details:String(d.details||""),email:String(d.email||""),leadId:String(d.leadId||""),followUp:String(d.followUp||""),assigned:String(d.assigned||""),currency:String(d.currency||""),total:Number(d.total||0)};
}
export async function overview(){
 const [leads,projects,invoices,studio]=await Promise.all([list("leads"),list("projects"),list("invoices"),list("aw_documents")]);
 for(const row of studio){
  const d=row.data as RecordDoc,latest=d.versions.at(-1);
  if(!latest||latest.revoked||d.form.type!=="Invoice")continue;
  invoices.push({id:d.id,data:{status:latest.status==="Paid"?"Paid":"Outstanding",currency:d.form.currency,received:paid(latest)}});
 }
 const total=(rows:Entry[],...states:string[])=>rows.filter(x=>states.includes(x.data.status||"")).length;
 const count=leads.length,demos=leads.filter(x=>x.data.demoRequested).length;
 const approved=total(leads,"Approved","Development in progress","Revision stage","Completed");
 const qualified=approved+total(leads,"Quotation prepared");
 const metrics=[["Total leads",String(count)],["Demo requests",String(demos)],["Qualified leads",String(qualified)],["Lead conversion",count?(100*approved/count).toFixed(1)+"%":"0%"],["Active projects",String(total(projects,"Active","Review"))],["Completed projects",String(total(projects,"Completed"))],["Outstanding invoices",String(total(invoices,"Outstanding"))],["Paid invoices",String(total(invoices,"Paid"))]];
 const sources=["direct","email","organic","social","referral","import"].map(s=>[s,leads.filter(x=>x.data.source===s).length] as const);
 const revenue=["USD","CAD","GBP","EUR","AUD","PKR"].map(c=>[c,invoices.reduce((n,{data})=>data.currency===c?n+Number(data.received??(data.status==="Paid"?data.total||0:0)):n,0)] as const);
 return {metrics,sources,revenue};
}
