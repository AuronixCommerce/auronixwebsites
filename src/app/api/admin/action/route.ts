import {randomUUID} from "node:crypto";
import {adminAction,totals} from "@/lib/admin-model";
import {requireAdmin} from "@/lib/auth";
import {industries,site,statuses} from "@/lib/content";
import {digest,errorResponse,freshToken,HttpError,originCheck,privateHeaders,readJson} from "@/lib/security";
import {change,read,list,put,now,type Data} from "@/lib/store";
import {deliver,type MailJob} from "@/lib/mail";

function required(value:Data|null){
 if(!value)throw new HttpError(404,"Record not found.");
 return value;
}
export async function POST(req:Request){
 try{
  originCheck(req);
  const actor=await requireAdmin(true);
  const action=adminAction.parse(await readJson(req,90000));
  const audit=(target:string)=>put("auditLogs",randomUUID(),{target,action:action.action,actor:actor.uid,createdAt:now()});
  switch(action.action){
  case "saveLead":{
   await change("leads",action.id,prev=>{
    const lead=required(prev),notes=lead.notes||[];
    return {...lead,status:action.status,followUp:action.followUp,assigned:action.assigned,updatedAt:now(),
     notes:action.note?[{text:action.note,actor:actor.uid,createdAt:now()},...notes]:notes};
   });
   await audit(action.id);break;
  }
  case "createPreview":{
   if(!industries.some(i=>i.slug===action.industry))throw new HttpError(400,"Choose an available preview template.");
   if(action.url){const u=new URL(action.url);if(u.protocol!=="https:"||u.username||u.password)throw new HttpError(400,"Use an HTTPS design link.");}
   const id=randomUUID(),token=freshToken(),tokenHash=digest(token);
   const preview={leadId:action.leadId,title:action.title,industry:action.industry,summary:action.summary,url:action.url,tokenHash,expiresAt:now()+action.days*86400000,status:"Active",createdAt:now(),updatedAt:now()};
   const lead=await change("leads",action.leadId,prev=>{
    const data=required(prev);
    return {...data,status:"Demo ready",updatedAt:now(),previews:{...data.previews,[id]:preview}};
   });
   await put("previewKeys",tokenHash,{leadId:action.leadId,previewId:id});
   await audit(id);
   const url=new URL("/preview/"+token,process.env.APP_URL||site.domain).href;
   const emailSent=action.notify&&lead?.email?await deliver(id+"-preview",{to:lead.email,subject:"Your Auronix Websites concept is ready",lines:["Your private homepage concept is ready to review.","The link expires after "+action.days+" days."],url,label:"Review your homepage concept"}).catch(()=>false):false;
   return Response.json({ok:true,url,emailSent},{headers:privateHeaders});
  }
  case "revokePreview":{
   const owner=(await list("leads")).find(x=>x.data.previews?.[action.id]);
   if(!owner)throw new HttpError(404,"Preview not found.");
   await change("leads",owner.id,prev=>{
    const lead=required(prev),preview=required(lead.previews?.[action.id]||null);
    return {...lead,previews:{...lead.previews,[action.id]:{...preview,status:"Revoked",updatedAt:now()}}};
   });
   await audit(action.id);break;
  }
  case "createDocument":{
   const id=randomUUID();
   await put(action.kind,id,{...action.data,reference:(action.kind==="invoices"?"AW-I-":"AW-Q-")+id.slice(0,10).toUpperCase(),...totals(action.data),status:action.kind==="invoices"?"Outstanding":"Draft",createdAt:now(),updatedAt:now()});
   await audit(id);
   return Response.json({ok:true,documentUrl:"/api/admin/document/"+action.kind+"/"+id},{headers:privateHeaders});
  }
  case "recordPayment":{
   await change("invoices",action.id,prev=>{
    const invoice=required(prev);
    if(invoice.status==="Paid")throw new HttpError(409,"Payment is already recorded.");
    return {...invoice,status:"Paid",paymentEvidence:action.evidence,paidAt:now(),paidBy:actor.uid,updatedAt:now()};
   });
   await audit(action.id);break;
  }
  case "saveRecord":{
   const {title,description,details,email,status}=action;
   const id=action.id||randomUUID();
   await change(action.section,id,prev=>({...action.id?required(prev):{createdAt:now()},title,description,details,email,status,updatedAt:now()}));
   await audit(id);break;
  }
  case "retryEmail":{
   const record=await read("emailEvents",action.id);
   if(!record?.job||record.status!=="failed"||!("lines" in record.job))throw new HttpError(409,"Only failed deliveries can be retried.");
   const emailSent=await deliver(action.id,record.job as MailJob);await audit(action.id);return Response.json({ok:true,emailSent});
  }
  case "removeLead":{
   const lead=required(await read("leads",action.id));
   const jobs=["-receipt","-notification","-contact","-contact-team"].map(s=>put("emailEvents",action.id+s,null));
   if(typeof lead.trackHash==="string")jobs.push(put("tracking",lead.trackHash,null));
   for(const [id,preview] of Object.entries(lead.previews||{})){
    jobs.push(put("emailEvents",id+"-preview",null),put("previewKeys",String(preview.tokenHash),null));
   }
   await Promise.all(jobs);
   await change("leads",action.id,current=>{
    if(JSON.stringify(current)!==JSON.stringify(lead))throw new HttpError(409,"Lead changed. Review and retry.");
    return null;
   });await audit(action.id);break;
  }
  case "importLeads":{
   const rows=action.rows,emails=new Set((await list("leads")).map(x=>x.data.email));let added=0;
   for(const row of rows){
    if(emails.has(row.email))continue;
    let created=false;
    await change("leads",digest("import:"+row.email),previous=>{
     created=!previous;
     return previous||{...row,reference:"AW-M-"+randomUUID().slice(0,10).toUpperCase(),status:statuses[0],source:"import",createdAt:now(),updatedAt:now()};
    });
    emails.add(row.email);if(created)added++;
   }
   await audit("bulk-import");return Response.json({ok:true,added,skipped:rows.length-added});
  }
  }
  return Response.json({ok:true},{headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
