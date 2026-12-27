import {feedbackSchema} from "@/lib/schema";
import {findPreview} from "@/lib/preview";
import {randomUUID} from "node:crypto";
import {change,now,rate} from "@/lib/store";
import {errorResponse,HttpError,originCheck,privateHeaders,readJson} from "@/lib/security";
export async function POST(req:Request){
 try{
  originCheck(req);const input=feedbackSchema.parse(await readJson(req,6000));
  await rate(req,"preview-feedback",25,900);
  const preview=await findPreview(input.token);
  if(!preview)throw new HttpError(404,"Preview expired or unavailable.");
  const id=randomUUID();
  await change("leads",preview.leadId,lead=>{
    const current=lead?.previews?.[preview.id];
    if(!lead||current?.status!=="Active"||!current.expiresAt||current.expiresAt<=now())throw new HttpError(404,"Preview expired or unavailable.");
    const status=input.action==="approve"?"Approved":input.action==="changes"?"Feedback requested":lead.status;
    const feedback={previewId:preview.id,leadId:preview.leadId,title:"Customer "+input.action,status:"Received",message:input.message,action:input.action,createdAt:now()};
    return {...lead,status,updatedAt:now(),feedback:{...lead.feedback,[id]:feedback}};
  });
  return Response.json({received:true},{status:201,headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
