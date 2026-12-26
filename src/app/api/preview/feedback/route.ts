import {feedbackSchema} from "@/lib/schema";
import {findPreview} from "@/lib/preview";
import {db,now,rate} from "@/lib/store";
import {errorResponse,HttpError,originCheck,privateHeaders,readJson} from "@/lib/security";
export async function POST(req:Request){
 try{
  originCheck(req);const input=feedbackSchema.parse(await readJson(req,6000));
  await rate(req,"preview-feedback",25,900);
  const preview=await findPreview(input.token);
  if(!preview)throw new HttpError(404,"Preview expired or unavailable.");
  const store=db(),previewRef=store.collection("previews").doc(preview.id),lead=store.collection("leads").doc(preview.data.leadId),request=store.collection("demoRequests").doc(preview.data.leadId),feedback=store.collection("feedback").doc();
  await store.runTransaction(async tx=>{
    const [current,record,requested]=await Promise.all([tx.get(previewRef),tx.get(lead),tx.get(request)]);
    const data=current.data();if(data?.status!=="Active"||!data.expiresAt?.toMillis||data.expiresAt.toMillis()<=Date.now()||!record.exists)throw new HttpError(404,"Preview expired or unavailable.");
    const status=input.action==="approve"?"Approved":input.action==="changes"?"Feedback requested":null;
    tx.create(feedback,{previewId:preview.id,leadId:lead.id,title:"Customer "+input.action,status:"Received",message:input.message,action:input.action,createdAt:now()});
    if(status){tx.update(lead,{status,updatedAt:now()});if(requested.exists)tx.update(request,{status,updatedAt:now()});}
  });
  return Response.json({received:true},{status:201,headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
