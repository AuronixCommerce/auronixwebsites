import {applicationDefault,cert,getApps,initializeApp} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import {FieldValue,getFirestore} from "firebase-admin/firestore";
import {digest,HttpError,keyedToken} from "./security";
export function configured() {
  return !!(process.env.FIREBASE_PROJECT_ID && (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_USE_ADC==="true" || (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY)));
}
function app(){
  if(!configured()) throw new HttpError(503,"Database setup is required before this feature can accept records.");
  const existing=getApps().find(item=>item.name==="auronix-websites");
  if(existing)return existing;
  const projectId=process.env.FIREBASE_PROJECT_ID!;
  if(process.env.FIRESTORE_EMULATOR_HOST && process.env.NODE_ENV!=="production")return initializeApp({projectId},"auronix-websites");
  if(process.env.FIRESTORE_EMULATOR_HOST)throw new HttpError(503,"The demo database emulator is disabled in production.");
  const credential=process.env.FIREBASE_USE_ADC==="true"?applicationDefault():cert({projectId,clientEmail:process.env.FIREBASE_CLIENT_EMAIL!,privateKey:process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g,"\n")});
  return initializeApp({credential,projectId},"auronix-websites");
}
export const db=()=>getFirestore(app());
export const auth=()=>getAuth(app());
export const now=()=>FieldValue.serverTimestamp();
export const trackToken=(id:string)=>keyedToken("track",id,process.env.TRACK_TOKEN_SECRET??"");
export function sourceIp(req:Request) {
  const key = process.env.TRUSTED_PROXY_IP_HEADER;
  return key ? (req.headers.get(key)?.split(",")[0]?.trim().slice(0,90)||"unknown") : "unattributed";
}
export async function rate(req:Request,scope:string,limit:number,seconds=600,factor="") {
  const bucket=Math.floor(Date.now()/(seconds*1000));
  const key=digest(scope+":"+sourceIp(req)+":"+factor+":"+bucket);
  const ref=db().collection("rateLimits").doc(key);
  await db().runTransaction(async tx=>{
    const previous=(await tx.get(ref)).data()?.count??0;
    if(previous>=limit)throw new HttpError(429,"Too many attempts. Please try again later.");
    tx.set(ref,{count:previous+1,expiresAt:new Date((bucket+2)*seconds*1000)});
  });
}
export async function spamCheck(token:string, req:Request) {
  const secret=process.env.TURNSTILE_SECRET_KEY;
  if(!secret){if(process.env.REQUIRE_TURNSTILE==="true")throw new HttpError(503,"Spam protection is awaiting configuration.");return;}
  if(!token)throw new HttpError(400,"Complete the security check.");
  const body=new URLSearchParams({secret,response:token});
  const ip=sourceIp(req);if(ip!=="unattributed"&&ip!=="unknown")body.set("remoteip",ip);
  const r=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body,signal:AbortSignal.timeout(6000)});
  const hostname=new URL(process.env.APP_URL||req.url).hostname;
  const result=await r.json() as {success?:boolean;hostname?:string};
  if(!result.success||result.hostname!==hostname)throw new HttpError(400,"Security check failed. Please retry.");
}
