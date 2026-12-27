import {request} from "node:https";
import {cookies} from "next/headers";
import {unseal} from "./website-data";
import {HttpError} from "./security";

export const sessionCookie="aw_admin";
export type Session={uid:string;session:string;expires:number;web?:boolean};
export async function activeSession(){
 const raw=(await cookies()).get(sessionCookie)?.value;
 if(!raw)return null;
 try{
  const value=unseal<Session>("aw/session",raw);
  return value.session&&value.expires>Date.now()?value:null;
 }catch{return null;}
}

// Firebase's REST API takes a signed-in user's ID token as an auth parameter.
// Keep these URLs out of Next's fetch cache, diagnostics and application errors.
export async function userDatabase(url:URL,method:string,headers:Headers,body?:string,loginToken?:string){
 let token=loginToken;
 if(!token){
  const current=await activeSession();
  if(current?.web)token=current.session;
 }
 if(!token)throw new HttpError(503,"Websites database access is awaiting configuration.");
 url.searchParams.set("auth",token);
 const failure=new HttpError(503,"Websites database access is unavailable. Check permissions on the Websites branch.");
 return new Promise<Response>((resolve,reject)=>{
  const req=request(url,{method,headers:Object.fromEntries(headers),signal:AbortSignal.timeout(10000)},res=>{
   const status=res.statusCode||500;
   if(status!==200&&status!==412){res.resume();reject(failure);return;}
   const parts:Buffer[]=[];
   let bytes=0;
   res.on("error",()=>reject(failure));
   res.on("data",(chunk:Buffer)=>{
    bytes+=chunk.length;
    if(bytes>16*1024*1024){res.destroy();reject(failure);return;}
    parts.push(chunk);
   });
   res.on("end",()=>resolve(new Response(Buffer.concat(parts).toString(),{status,headers:res.headers.etag?{etag:res.headers.etag}:{}})));
  });
  req.on("error",()=>reject(failure));
  req.end(body);
 });
}
