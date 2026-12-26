import nodemailer from "nodemailer";
import {db,now} from "./store";
import {site} from "./content";
export type MailJob={to:string;subject:string;lines:string[];url?:string;label?:string};
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export async function deliver(id:string, job:MailJob) {
 const ref=db().collection("emailEvents").doc(id);
 const claimed=await db().runTransaction(async tx=>{
   const prev=(await tx.get(ref)).data();
   if(prev?.status==="sent" || (prev?.status==="sending"&&Number(prev.attemptedAtMs)>Date.now()-90000))return false;
   tx.set(ref,{job,status:"sending",attempts:(prev?.attempts??0)+1,attemptedAtMs:Date.now(),updatedAt:now()},{merge:true});
   return true;
 });
 if(!claimed)return (await ref.get()).data()?.status==="sent";
 try{
   const {SMTP_USER,SMTP_PASSWORD}=process.env;
   if(!SMTP_USER||!SMTP_PASSWORD)throw new Error("configuration_required");
   const port=Number(process.env.SMTP_PORT||465);
   const transport=nodemailer.createTransport({host:process.env.SMTP_HOST||"smtp.hostinger.com",port,secure:port===465,requireTLS:port!==465,auth:{user:SMTP_USER,pass:SMTP_PASSWORD},connectionTimeout:7000,greetingTimeout:7000,socketTimeout:12000});
   const link=job.url&&job.label ? '<p><a href="'+escape(job.url)+'">'+escape(job.label)+'</a></p>':"";
   const info=await transport.sendMail({from:{name:site.name,address:process.env.SMTP_FROM||SMTP_USER},replyTo:site.email,to:job.to,subject:job.subject,text:[...job.lines,job.url||"",site.parent].join("\n\n"),html:'<main style="padding:24px;font:16px Arial;color:#111827"><h1 style="color:#3156D9">Auronix Websites</h1>'+job.lines.map(l=>"<p>"+escape(l)+"</p>").join("")+link+"<p>A division of Auronix Commerce LLC</p></main>"});
   if(!info.accepted.length)throw new Error("recipient_rejected");
   await ref.update({status:"sent",job: {to:job.to,subject:job.subject},sentAt:now(),updatedAt:now()});return true;
 }catch(error){
   await ref.update({status:"failed",reason:error instanceof Error&&error.message==="configuration_required"?"configuration_required":"smtp_failed",updatedAt:now()});return false;
 }
}
