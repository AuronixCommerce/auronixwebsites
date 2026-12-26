import {contactSchema} from "@/lib/schema";
import {db,now,rate,spamCheck} from "@/lib/store";
import {digest,errorResponse,originCheck,readJson} from "@/lib/security";
import {deliver} from "@/lib/mail";
import {site} from "@/lib/content";
export async function POST(req:Request){
 try{
  originCheck(req);const {proof,trap: _,...data}=contactSchema.parse(await readJson(req));await rate(req,"contact",5,900,data.email);await spamCheck(proof,req);
  const id=digest(data.email+":"+data.message+":"+Math.floor(Date.now()/900000));
  await db().collection("leads").doc(id).set({...data,business:"Contact inquiry",reference:"AW-C-"+id.slice(0,10).toUpperCase(),source:"direct",status:"Request received",createdAt:now()},{merge:true});
  const emailSent=await deliver(id+"-contact",{to:data.email,subject:"Your Auronix Websites inquiry",lines:["Thank you, "+data.name+". We received your inquiry.",data.message]}).catch(()=>false);
  await deliver(id+"-contact-team",{to:process.env.LEAD_NOTIFICATION_EMAIL||site.email,subject:"New Auronix Websites inquiry",lines:["An inquiry is available in the admin dashboard."]}).catch(()=>false);
  return Response.json({received:true,emailSent},{status:201});
 }catch(e){return errorResponse(e);}
}
