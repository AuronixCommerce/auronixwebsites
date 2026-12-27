import {leadSchema} from "@/lib/schema";
import {change,read,put,now,rate,spamCheck,trackToken} from "@/lib/store";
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
   const existing=await read("leads",id);
   let reference=existing?.reference;
   if(!reference){
     const year=String(new Date().getUTCFullYear());
     const next=await change("counters",year,old=>({count:(old?.count||0)+1}));
     const code="AW-"+year+"-"+String(next?.count).padStart(4,"0");
     const stored=await change("leads",id,prev=>prev??{...lead,reference:code,status:statuses[0],demoRequested:true,trackHash:digest(token),createdAt:now(),updatedAt:now()});
     reference=stored?.reference;
   }
   if(!reference)throw new HttpError(409,"Please retry this request.");
   await put("tracking",digest(token),{leadId:id});
   const trackingUrl=new URL("/track",process.env.APP_URL||site.domain);trackingUrl.hash="token="+token;
   const emailSent=await deliver(id+"-receipt",{to:lead.email,subject:"Auronix Websites request "+reference,lines:["We received your homepage concept request.",reference+" · "+lead.business,lead.description,"Keep this private link to track your request."],url:trackingUrl.href,label:"Track your request"}).catch(()=>false);
   const notify=process.env.LEAD_NOTIFICATION_EMAIL;
   if(notify)await deliver(id+"-notification",{to:notify,subject:"New demo request "+reference,lines:["A new demo request is available in the admin dashboard.",reference+" · "+lead.business]}).catch(()=>false);
   return Response.json({reference,token,emailSent},{status:201,headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
