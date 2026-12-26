import {randomUUID} from "node:crypto";
import {adminAction,totals} from "@/lib/admin-model";
import {requireAdmin} from "@/lib/auth";
import {industries,site,statuses} from "@/lib/content";
import {digest,errorResponse,freshToken,HttpError,originCheck,privateHeaders,readJson} from "@/lib/security";
import {db,now} from "@/lib/store";
import {deliver,type MailJob} from "@/lib/mail";
export async function POST(req:Request){
 try{
  originCheck(req);const actor=await requireAdmin(true);const action=adminAction.parse(await readJson(req,90000));const store=db();
  const audit=(id:string,actionName=action.action)=>store.collection("auditLogs").add({target:id,action:actionName,actor:actor.uid,createdAt:now()});
  switch(action.action){
  case "saveLead":{
    const ref=store.collection("leads").doc(action.id);
    const requestRef=store.collection("demoRequests").doc(action.id);
    const log=store.collection("auditLogs").doc();
    const note=ref.collection("notes").doc();
    await store.runTransaction(async tx=>{
      const [lead,request]=await Promise.all([tx.get(ref),tx.get(requestRef)]);
      if(!lead.exists)throw new HttpError(404,"Lead not found.");
      tx.update(ref,{status:action.status,followUp:action.followUp,assigned:action.assigned,updatedAt:now()});
      if(request.exists)tx.update(requestRef,{status:action.status,updatedAt:now()});
      if(action.note)tx.create(note,{text:action.note,actor:actor.uid,createdAt:now()});
      tx.create(log,{target:action.id,action:action.action,actor:actor.uid,createdAt:now()});
    });break;
  }
  case "createPreview":{
    if(!industries.some(i=>i.slug===action.industry))throw new HttpError(400,"Choose an available preview template.");
    if(action.url){const u=new URL(action.url);if(u.protocol!=="https:"||u.username||u.password)throw new HttpError(400,"Use an HTTPS design link.");}
    const id=randomUUID(), token=freshToken(), lead=store.collection("leads").doc(action.leadId);
    const ref=store.collection("previews").doc(id), requestRef=store.collection("demoRequests").doc(action.leadId);
    const recipient=await store.runTransaction(async tx=>{
      const [doc,request]=await Promise.all([tx.get(lead),tx.get(requestRef)]);
      if(!doc.exists)throw new HttpError(404,"Lead not found.");
      tx.create(ref,{leadId:action.leadId,title:action.title,industry:action.industry,summary:action.summary,url:action.url,tokenHash:digest(token),expiresAt:new Date(Date.now()+action.days*86400000),status:"Active",createdAt:now(),updatedAt:now()});
      tx.update(lead,{status:"Demo ready",updatedAt:now()});
      if(request.exists)tx.update(requestRef,{status:"Demo ready",updatedAt:now()});
      return doc.data()?.email;
    });
    await audit(id);
    const url=new URL("/preview/"+token,process.env.APP_URL||site.domain).href;
    const emailSent=action.notify&&typeof recipient==="string"?await deliver(id+"-preview",{to:recipient,subject:"Your Auronix Websites concept is ready",lines:["Your private homepage concept is ready to review.","The link expires after "+action.days+" days."],url,label:"Review your homepage concept"}).catch(()=>false):false;
    return Response.json({ok:true,url,emailSent},{headers:privateHeaders});
  }
  case "revokePreview":await store.collection("previews").doc(action.id).update({status:"Revoked",updatedAt:now()});await audit(action.id);break;
  case "createDocument":{
    const ref=store.collection(action.kind).doc();
    await ref.create({...action.data,reference:(action.kind==="invoices"?"AW-I-":"AW-Q-")+ref.id.slice(0,10).toUpperCase(),...totals(action.data),status:action.kind==="invoices"?"Outstanding":"Draft",createdAt:now(),updatedAt:now()});
    await audit(ref.id);
    return Response.json({ok:true,documentUrl:"/api/admin/document/"+action.kind+"/"+ref.id},{headers:privateHeaders});
  }
  case "recordPayment":{
    const ref=store.collection("invoices").doc(action.id),log=store.collection("auditLogs").doc();
    await store.runTransaction(async tx=>{const doc=await tx.get(ref);if(!doc.exists)throw new HttpError(404,"Invoice not found.");if(doc.data()?.status==="Paid")throw new HttpError(409,"Payment is already recorded.");tx.update(ref,{status:"Paid",paymentEvidence:action.evidence,paidAt:now(),paidBy:actor.uid,updatedAt:now()});tx.create(log,{target:action.id,action:action.action,actor:actor.uid,createdAt:now()});});break;
  }
  case "saveRecord":{
    const ref=action.id?store.collection(action.section).doc(action.id):store.collection(action.section).doc();
    const {title,description,details,email,status}=action;
    if(action.id)await ref.update({title,description,details,email,status,updatedAt:now()});
    else await ref.create({title,description,details,email,status,createdAt:now(),updatedAt:now()});
    await audit(ref.id);break;
  }
  case "retryEmail":{
    const record=(await store.collection("emailEvents").doc(action.id).get()).data();
    if(!record?.job||record.status!=="failed")throw new HttpError(409,"Only failed deliveries can be retried.");
    const emailSent=await deliver(action.id,record.job as MailJob);await audit(action.id);return Response.json({ok:true,emailSent});
  }
  case "removeLead":{
    const ref=store.collection("leads").doc(action.id);
    const previews=await store.collection("previews").where("leadId","==",action.id).limit(100).get();
    const feedback=await store.collection("feedback").where("leadId","==",action.id).limit(100).get();
    if(previews.size===100||feedback.size===100)throw new HttpError(409,"Too many linked records. Use the Firestore retention procedure.");
    const batch=store.batch();batch.delete(store.collection("demoRequests").doc(action.id));
    previews.docs.forEach(d=>batch.delete(d.ref));feedback.docs.forEach(d=>batch.delete(d.ref));
    for(const suffix of ["-receipt","-notification","-contact","-contact-team"])batch.delete(store.collection("emailEvents").doc(action.id+suffix));
    for(const p of previews.docs)batch.delete(store.collection("emailEvents").doc(p.id+"-preview"));
    await batch.commit();await store.recursiveDelete(ref);await audit(action.id);break;
  }
  case "importLeads":{
    const rows=action.rows;let added=0;
    for(const row of rows){
      const existing=await store.collection("leads").where("email","==",row.email).limit(1).get();
      if(!existing.empty)continue;
      const id=digest("import:"+row.email);const ref=store.collection("leads").doc(id);
      const created=await store.runTransaction(async tx=>{if((await tx.get(ref)).exists)return false;tx.create(ref,{...row,reference:"AW-M-"+id.slice(0,10).toUpperCase(),status:statuses[0],source:"import",createdAt:now(),updatedAt:now()});return true;});
      if(created)added++;
    }
    await audit("bulk-import");return Response.json({ok:true,added,skipped:rows.length-added});
  }
  }
  return Response.json({ok:true},{headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
