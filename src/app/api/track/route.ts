import {z} from "zod";
import {db,rate} from "@/lib/store";
import {digest,errorResponse,HttpError,isToken,originCheck,privateHeaders,readJson} from "@/lib/security";
export async function POST(req:Request){
 try{
  originCheck(req);const {token}=z.object({token:z.string().max(100)}).parse(await readJson(req,2048));
  if(!isToken(token))throw new HttpError(404,"Tracking link is invalid or expired.");
  await rate(req,"tracking",25,900);
  const record=(await db().collection("leads").where("trackHash","==",digest(token)).limit(1).get()).docs[0]?.data();
  if(!record)throw new HttpError(404,"Tracking link is invalid or expired.");
  return Response.json({reference:record.reference,status:record.status,business:record.business},{headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
