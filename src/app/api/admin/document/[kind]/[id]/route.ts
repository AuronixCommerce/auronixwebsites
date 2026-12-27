import {PDFDocument,StandardFonts,rgb} from "pdf-lib";
import {requireAdmin} from "@/lib/auth";
import {docSchema,idSchema,totals} from "@/lib/admin-model";
import {read} from "@/lib/store";
import {errorResponse,HttpError,privateHeaders} from "@/lib/security";
export async function GET(_:Request,{params}:{params:Promise<{kind:string;id:string}>}){
 try{
  await requireAdmin();const {kind,id}=await params;
  if(!["quotations","invoices"].includes(kind)||!idSchema.safeParse(id).success)throw new HttpError(404,"Document not found.");
  const record=await read(kind==="invoices"?"invoices":"quotations",id);if(!record)throw new HttpError(404,"Document not found.");
  const data=docSchema.parse(record),sum=totals(data);const pdf=await PDFDocument.create();
  const regular=await pdf.embedFont(StandardFonts.Helvetica),strong=await pdf.embedFont(StandardFonts.HelveticaBold);
  const clean=(s:string)=>s.normalize("NFKD").replace(/[^\x20-\x7e\n]/g,"?");
  let page=pdf.addPage([595,842]),y=780;
  const line=(raw:string,size=11,bold=false)=>{
    const font=bold?strong:regular;
    const words=clean(raw).replace(/\n/g," ").split(/\s+/);
    let buffer="";
    const flush=()=>{if(y<58){page=pdf.addPage([595,842]);y=780;}page.drawText(buffer||" ",{x:48,y,size,font,color:rgb(.07,.1,.15)});y-=size+8;};
    for(const word of words){const safe=word.match(/.{1,55}/g)||[""];for(const part of safe){const next=buffer?buffer+" "+part:part;if(font.widthOfTextAtSize(next,size)>495&&buffer){flush();buffer=part;}else buffer=next;}}
    flush();
  };
  const fmt=(amount:number)=>data.currency+" "+(amount/100).toFixed(2);
  line("AURONIX WEBSITES",23,true);line("A division of Auronix Commerce LLC",11);y-=15;
  line((kind==="invoices"?"Invoice ":"Quotation ")+String(record.reference),17,true);
  line(data.title,14,true);line("Prepared for "+data.customer);if(data.email)line(data.email);
  if(data.dueDate)line("Due / valid until: "+data.dueDate);line("Status: "+String(record.status));y-=12;
  for(const item of data.items)line(item.label+" | "+item.quantity+" x "+fmt(item.unitMinor)+" | "+fmt(item.quantity*item.unitMinor));
  y-=10;line("Subtotal: "+fmt(sum.subtotal));line("Discount: "+fmt(data.discountMinor));line("Tax: "+fmt(sum.tax));line("Total: "+fmt(sum.total),15,true);
  for(const [label,value] of [["Scope",data.scope],["Payment terms",data.terms],["Revisions",data.revisions]])if(value){y-=9;line(label,12,true);line(value);}
  line("business@auronixcommerce.com");
  return new Response(Buffer.from(await pdf.save()),{headers:{...privateHeaders,"content-type":"application/pdf","content-disposition":'attachment; filename="'+String(record.reference).replace(/[^\w-]/g,"")+'.pdf"'}});
 }catch(e){return errorResponse(e);}
}
