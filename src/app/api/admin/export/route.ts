import {requireAdmin} from "@/lib/auth";
import {csvCell,errorResponse,privateHeaders} from "@/lib/security";
import {list} from "@/lib/store";
export async function GET(){
 try{
  await requireAdmin(true);
  const keys=["reference","business","name","email","status","source","description","followUp"];
  const docs=(await list("leads")).sort((a,b)=>Number(b.data.createdAt)-Number(a.data.createdAt)).slice(0,5000);
  const rows=docs.map(d=>keys.map(k=>csvCell(d.data[k])).join(","));
  return new Response([keys.join(","),...rows].join("\r\n"),{headers:{...privateHeaders,"content-type":"text/csv; charset=utf-8","content-disposition":'attachment; filename="auronix-leads.csv"'}});
 }catch(e){return errorResponse(e);}
}
