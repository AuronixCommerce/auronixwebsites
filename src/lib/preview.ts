import {read} from "./store";
import {digest,isToken} from "./security";
export async function findPreview(token:string){
 if(!isToken(token))return null;
 const hash=digest(token),index=await read("previewKeys",hash);
 if(!index?.leadId||typeof index.previewId!=="string")return null;
 const lead=await read("leads",index.leadId);
 const data=lead?.previews?.[index.previewId];
 if(data?.status!=="Active"||data.tokenHash!==hash||!data.expiresAt||data.expiresAt<=Date.now())return null;
 return {id:index.previewId,data,leadId:index.leadId};
}
