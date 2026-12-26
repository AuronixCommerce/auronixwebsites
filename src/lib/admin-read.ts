import type {DocumentSnapshot} from "firebase-admin/firestore";
import type {GridRow} from "@/components/admin";
import type {Section} from "./admin-model";
import {db} from "./store";
export function row(doc:DocumentSnapshot,section:Section):GridRow{
 const d=doc.data()||{};
 const date=d.createdAt?.toDate?.()||d.updatedAt?.toDate?.();
 const iso=date instanceof Date?date.toISOString().slice(0,10):"—";
 const description=section==="leads"?[d.description,d.industry&&"Industry: "+d.industry,d.website&&"Website: "+d.website,d.phone&&"Phone: "+d.phone,d.audience&&"Audience: "+d.audience,d.objectives&&"Objectives: "+d.objectives,d.pages&&"Pages: "+d.pages,d.features&&"Features: "+d.features,d.design&&"Design: "+d.design,d.branding&&"Branding: "+d.branding,d.content&&"Content: "+d.content,d.budget&&"Budget: "+d.budget,d.timeline&&"Timeline: "+d.timeline,d.requirements&&"Requirements: "+d.requirements,d.message].filter(Boolean).join("\n"):String(d.description||d.message||d.summary||"");
 return {id:doc.id,title:String(d.title||d.business||d.job?.subject||d.reference||"Record"),secondary:String(d.reference||d.email||d.job?.to||""),status:String(d.status||""),
 reference:String(d.reference||""),created:iso,description,details:String(d.details||""),email:String(d.email||""),leadId:String(d.leadId||""),followUp:String(d.followUp||""),assigned:String(d.assigned||""),currency:String(d.currency||""),total:Number(d.total||0)};
}
export async function overview(){
 const store=db();const leads=store.collection("leads"),requests=store.collection("demoRequests"),projects=store.collection("projects"),invoices=store.collection("invoices");
 const [all,demos,qualified,approved,active,complete,open,paid]=await Promise.all([
   leads.count().get(),requests.count().get(),leads.where("status","in",["Quotation prepared","Approved","Development in progress","Revision stage","Completed"]).count().get(),
   leads.where("status","in",["Approved","Development in progress","Revision stage","Completed"]).count().get(),
   projects.where("status","in",["Active","Review"]).count().get(),projects.where("status","==","Completed").count().get(),invoices.where("status","==","Outstanding").count().get(),invoices.where("status","==","Paid").count().get(),
 ]);
 const number=(n:{data:()=>{count:number}})=>n.data().count;
 const count=number(all);
 const sources=await Promise.all(["direct","email","organic","social","referral","import"].map(async s=>[s,number(await leads.where("source","==",s).count().get())] as const));
 const revenue=await Promise.all(["USD","CAD","GBP","EUR","AUD","PKR"].map(async c=>{
   const snap=await invoices.where("status","==","Paid").where("currency","==",c).get();
   return [c,snap.docs.reduce((sum,d)=>sum+Number(d.data().total||0),0)] as const;
 }));
 return {metrics:[["Total leads",String(count)],["Demo requests",String(number(demos))],["Qualified leads",String(number(qualified))],["Lead conversion",count?(100*number(approved)/count).toFixed(1)+"%":"0%"],["Active projects",String(number(active))],["Completed projects",String(number(complete))],["Outstanding invoices",String(number(open))],["Paid invoices",String(number(paid))]],sources,revenue};
}
