import {z} from "zod";
import {NextResponse} from "next/server";
import {takeSlot} from "@/lib/aio-stream";
import {auth,commerceAdmin,rate,sourceIp,configured,verifyIdentity} from "@/lib/store";
import {errorResponse,HttpError,originCheck,readJson,privateHeaders} from "@/lib/security";
import {sessionCookie,pendingCookie,challenge,challengeValue,sessionValue} from "@/lib/auth";
const input=z.union([
 z.object({email:z.string().trim().email().max(254),password:z.string().min(1).max(256)}).strict(),
 z.object({code:z.string().regex(/^\d{6}$/)}).strict()
]);
const options={httpOnly:true,sameSite:"strict" as const,secure:process.env.NODE_ENV==="production",path:"/"};
async function commerce(path:"session/status"|"mfa/request"|"mfa/verify",token:string,code?:string){
 const get=path==="session/status";
 const res=await fetch("https://www.auronixcommerce.com/api/admin/"+path,{
  method:get?"GET":"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000),
  headers:{authorization:"Bearer "+token,"content-type":"application/json"},
  body:get?undefined:JSON.stringify({device:"Auronix Websites",code})
 });
 if(res.status===429)throw new HttpError(429,"Too many attempts. Please try again later.");
 if(!res.ok)throw new HttpError(403,code?"Invalid or expired security code.":"Commerce could not confirm administrator access.");
 const data=await res.json();
 if(data.success!==true)throw new HttpError(403,"Verification failed.");
 return data;
}
export async function POST(req:Request){
 try{
  originCheck(req);
  const data=input.parse(await readJson(req,2048));
  const key=process.env.FIREBASE_WEB_API_KEY;
  if(!key||!process.env.FIREBASE_DATABASE_URL||!process.env.WEBSITES_DATA_KEY)throw new HttpError(503,"Admin authentication is awaiting configuration.");
  const web=!configured();
  if(web){
   if(!takeSlot("login:"+sourceIp(req)))throw new HttpError(429,"Too many attempts. Please try again later.");
  }else await rate(req,"login",12,900);
  let idToken:string,expectedUid="";
  if("code" in data){
   const pending=await challenge();
   idToken=pending.idToken;expectedUid=pending.uid;
  }else{
   const upstream=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+encodeURIComponent(key),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...data,returnSecureToken:true}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
   if(!upstream.ok)throw new HttpError(401,"Sign-in failed. Check your Commerce administrator credentials.");
   idToken=(await upstream.json()).idToken;
   if(!idToken)throw new HttpError(403,"Firebase could not complete this sign-in.");
  }
  const decoded=await verifyIdentity(idToken);
  if((expectedUid&&expectedUid!==decoded.uid)||!await commerceAdmin(decoded.uid,idToken))throw new HttpError(403,"This account has no administrator access.");
  if("code" in data){
   await commerce("mfa/verify",idToken,data.code);
  }else{
   const status=await commerce("session/status",idToken);
   if(status.configured===true){
    const mfa=await commerce("mfa/request",idToken);
    if(mfa.required!==true)throw new HttpError(403,"Unable to start security verification.");
    const response=NextResponse.json({verify:true},{headers:privateHeaders});
    response.cookies.set(pendingCookie,challengeValue({uid:decoded.uid,idToken,expires:Date.now()+600000}),{...options,maxAge:600});
    return response;
   }
   if(status.configured!==false||status.valid!==true)throw new HttpError(403,"Unable to confirm security settings.");
  }
  const expiresIn=web?Math.min(55*60000,decoded.exp*1000-Date.now()-30000):4*60*60*1000;
  if(expiresIn<60000)throw new HttpError(401,"Please sign in again.");
  const session=web?idToken:await auth().createSessionCookie(idToken,{expiresIn});
  const response=NextResponse.json({ok:true},{headers:privateHeaders});
  response.cookies.delete(pendingCookie);
  response.cookies.set(sessionCookie,sessionValue({web,uid:decoded.uid,session,expires:Date.now()+expiresIn}),{...options,maxAge:Math.floor(expiresIn/1000)});
  return response;
 }catch(e){return errorResponse(e);}
}
export async function DELETE(req:Request){
 try{
  originCheck(req);
  const response=NextResponse.json({ok:true},{headers:privateHeaders});
  response.cookies.delete(sessionCookie);response.cookies.delete(pendingCookie);return response;
 }catch(e){return errorResponse(e);}
}
