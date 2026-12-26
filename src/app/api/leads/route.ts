import {leadSchema} from "@/lib/schema";
import {db,now,rate,spamCheck,trackToken} from "@/lib/store";
import {digest,errorResponse,HttpError,originCheck,privateHeaders,readJson} from "@/lib/security";
import {deliver} from "@/lib/mail";
import {site,statuses} from "@/lib/content";
export const runtime="nodejs";
export async function POST(req:Request) {
 try{
   originCheck(req);
   const {requestId,trap: _,proof,confirmed: __,...lead}=leadSchema.parse(await readJson(req));
   const id=digest("lead:"+requestId+":"+lead.email);
   const token=trackToken(id);
   await rate(req,"lead",8,900,lead.email);
   await spamCheck(proof,req);
   const leadRef=db().collection("leads").doc(id),requestRef=db().collection("demoRequests").doc(id);
   const year=new Date().getUTCFullYear();
   const counter=db().collection("settings").doc("counter-"+year);
   const reference=await db().runTransaction(async tx=>{
     const existing=await tx.get(leadRef);
     if(existing.exists){if(existing.data()?.email!==lead.email)throw new HttpError(409,"Request already exists.");return String(existing.data()?.reference);}
     const count=(await tx.get(counter)).data()?.count??0;
     const refCode="AW-"+year+"-"+String(count+1).padStart(4,"0");
     tx.set(counter,{count:count+1},{merge:true});
     tx.create(leadRef,{...lead,reference:refCode,status:statuses[0],trackHash:digest(token),createdAt:now(),updatedAt:now()});
     tx.create(requestRef,{leadId:id,reference:refCode,status:statuses[0],createdAt:now()});
     return refCode;
   });
   const trackingUrl=new URL("/track",process.env.APP_URL||site.domain);trackingUrl.hash="token="+token;
   const emailSent=await deliver(id+"-receipt",{to:lead.email,subject:"Auronix Websites request "+reference,lines:["We received your homepage concept request.",reference+" · "+lead.business,lead.description,"Keep this private link to track your request."],url:trackingUrl.href,label:"Track your request"}).catch(()=>false);
   const notify=process.env.LEAD_NOTIFICATION_EMAIL;
   if(notify)await deliver(id+"-notification",{to:notify,subject:"New demo request "+reference,lines:["A new demo request is available in the admin dashboard.",reference+" · "+lead.business]}).catch(()=>false);
   return Response.json({reference,token,emailSent},{status:201,headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
