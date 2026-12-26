import {z} from "zod";
import {NextResponse} from "next/server";
import {auth,rate} from "@/lib/store";
import {errorResponse,HttpError,originCheck,readJson} from "@/lib/security";
import {sessionCookie} from "@/lib/auth";
export async function POST(req:Request){
 try{
   originCheck(req);
   const data=z.object({email:z.string().email().max(254),password:z.string().min(1).max(256)}).parse(await readJson(req,2048));
   const key=process.env.FIREBASE_WEB_API_KEY;
   if(!key)throw new HttpError(503,"Admin authentication is awaiting configuration.");
   await rate(req,"login",12,900);
   const upstream=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+encodeURIComponent(key),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...data,returnSecureToken:true}),signal:AbortSignal.timeout(10000)});
   if(!upstream.ok)throw new HttpError(401,"Sign-in failed.");
   const {idToken}=await upstream.json() as {idToken:string};
   const decoded=await auth().verifyIdToken(idToken,true);
   if(!decoded.email_verified || !["admin","editor"].includes(decoded.awRole))throw new HttpError(403,"This account has no dashboard access.");
   const expiresIn=4*60*60*1000;
   const cookie=await auth().createSessionCookie(idToken,{expiresIn});
   const response=NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});
   response.cookies.set(sessionCookie,cookie,{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",path:"/",maxAge:expiresIn/1000});
   return response;
 }catch(e){return errorResponse(e);}
}
export async function DELETE(req:Request){
 try{originCheck(req);const response=NextResponse.json({ok:true});response.cookies.delete(sessionCookie);return response;}catch(e){return errorResponse(e);}
}
