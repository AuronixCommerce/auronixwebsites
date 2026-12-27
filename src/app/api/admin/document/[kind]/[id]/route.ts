import {getConfig,pdfResponse} from "@/lib/documents/server";
import {legacy} from "@/lib/documents/legacy";
import {makePDF} from "@/lib/documents/pdf";
import {requireAdmin} from "@/lib/auth";
import {idSchema} from "@/lib/admin-model";
import {read} from "@/lib/store";
import {errorResponse,HttpError} from "@/lib/security";
export async function GET(_:Request,{params}:{params:Promise<{kind:string;id:string}>}){
 try{
  await requireAdmin();const {kind,id}=await params;
  if(!["quotations","invoices"].includes(kind)||!idSchema.safeParse(id).success)throw new HttpError(404,"Document not found.");
  const record=await read(kind==="invoices"?"invoices":"quotations",id);if(!record)throw new HttpError(404,"Document not found.");
  const config=await getConfig(),reference=String(record.reference);
  const file=await makePDF(legacy(record,kind,config),config,{status:String(record.status),reference,version:1});
  return pdfResponse(file,reference,true);
 }catch(e){return errorResponse(e)}
}
