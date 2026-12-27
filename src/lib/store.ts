import {applicationDefault,cert,getApps,initializeApp} from "firebase-admin/app";
import {userDatabase} from "./user-database";
import {getAuth} from "firebase-admin/auth";
import {digest,HttpError,keyedToken} from "./security";
import {adminAllowed,profilePath,recordPath,seal,unseal,type Group} from "./website-data";
import type {MailJob} from "./mail";

export type Data={createdAt?:number;updatedAt?:number;status?:string;email?:string;title?:string;reference?:string;
 notes?:{text:string;createdAt:number;actor:string}[];previews?:Record<string,Data>;feedback?:Record<string,Data>;
 job?:MailJob|Pick<MailJob,"to"|"subject">;count?:number;leadId?:string;expiresAt?:number;[key:string]:unknown};
export type Entry={id:string;data:Data};
export function configured(){
 return !!(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_DATABASE_URL &&
  /^[a-f0-9]{64}$/.test(process.env.WEBSITES_DATA_KEY||"") &&
  (process.env.FIREBASE_USE_ADC==="true" || (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY)));
}
function app(){
 if(!configured())throw new HttpError(503,"Database setup is required.");
 const existing=getApps().find(item=>item.name==="auronix-websites");
 if(existing)return existing;
 const projectId=process.env.FIREBASE_PROJECT_ID!;
 const credential=process.env.FIREBASE_USE_ADC==="true"?applicationDefault():cert({projectId,clientEmail:process.env.FIREBASE_CLIENT_EMAIL!,privateKey:process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g,"\n")});
 return initializeApp({credential,projectId},"auronix-websites");
}
export const auth=()=>getAuth(app());
export async function verifyIdentity(token:string){
 if(configured())return auth().verifyIdToken(token,true);
 const projectId=process.env.FIREBASE_PROJECT_ID,key=process.env.FIREBASE_WEB_API_KEY;
 if(!projectId||!key)throw new HttpError(503,"Firebase sign-in is awaiting configuration.");
 const verifier=getApps().find(x=>x.name==="web-auth")||initializeApp({projectId},"web-auth");
 const decoded=await getAuth(verifier).verifyIdToken(token);
 const check=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+encodeURIComponent(key),{
  method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({idToken:token}),
  cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
 });
 const user=check.ok?(await check.json()).users?.[0]:null;
 if(!user||user.localId!==decoded.uid||user.disabled||Number(user.validSince)>decoded.auth_time)throw new HttpError(401,"Sign in again.");
 return decoded;
}
export const now=()=>Date.now();
export const trackToken=(id:string)=>keyedToken("track",id,process.env.TRACK_TOKEN_SECRET??"");
let access:{token:string;until:number}|undefined;
// Short-lived OAuth credentials and conditional REST writes work in serverless runtimes.
async function request(path:string,method:"GET"|"PUT"|"DELETE"="GET",body?:string,etag?:string,loginToken?:string){
 if(!process.env.FIREBASE_DATABASE_URL)throw new HttpError(503,"Database setup is required.");
 const base=new URL(process.env.FIREBASE_DATABASE_URL||"");
 if(!/^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)\/$/.test(base.href))throw new Error("Invalid Firebase URL");
 if(method!=="GET"&&!path.startsWith("auronixWebsites/"))throw new Error("Scope violation");
 const headers=new Headers({"content-type":"application/json"});
 if(etag)headers.set("if-match",etag);
 if(method==="GET")headers.set("X-Firebase-ETag","true");
 if(!configured())return userDatabase(new URL(path+".json",base),method,headers,body,loginToken);
 if(!access||access.until<Date.now()+60000){
  const token=await app().options.credential!.getAccessToken();
  access={token:token.access_token,until:Date.now()+token.expires_in*1000};
 }
 headers.set("authorization","Bearer "+access.token);
 const result=await fetch(new URL(path+".json",base),{method,headers,body,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
 if(!result.ok&&!(etag&&result.status===412))throw new HttpError(503,"The Websites database is temporarily unavailable.");
 return result;
}
export async function commerceAdmin(uid:string,loginToken?:string){
 const [role,status,banned,until,deleted]=await Promise.all((["role","status","banned","bannedUntil","deletedAt"] as const).map(async f=>(await request(profilePath(uid,f),"GET",undefined,undefined,loginToken)).json()));
 return adminAllowed(role,status,banned,until,deleted);
}
export async function read(group:Group,id:string){
 const path=recordPath(group,id);
 const raw=await (await request(path)).json();
 return raw===null?null:unseal<Data>(path,raw);
}
export async function list(group:Group):Promise<Entry[]>{
 const path=recordPath(group);
 const raw=await (await request(path)).json() as Record<string,string>|null;
 return Object.entries(raw??{}).map(([id,value])=>({id,data:unseal<Data>(recordPath(group,id),value)}));
}
export async function change(group:Group,id:string,edit:(old:Data|null)=>Data|null){
 const path=recordPath(group,id);
 for(let attempt=0;attempt<7;attempt++){
  const res=await request(path),etag=res.headers.get("etag");
  if(!etag)throw new Error("Missing Firebase version");
  const old=await res.json();
  const data=edit(old===null?null:unseal<Data>(path,old));
  const write=await request(path,"PUT",JSON.stringify(data?seal(path,data):null),etag);
  await write.body?.cancel();
  if(write.status!==412)return data;
 }
 throw new HttpError(409,"This record changed. Please retry.");
}
export async function put(group:Group,id:string,data:Data|null){
 const path=recordPath(group,id);
 const response=await request(path,data?"PUT":"DELETE",data?JSON.stringify(seal(path,data)):undefined);
 await response.body?.cancel();
}
export function sourceIp(req:Request){
 const key=process.env.VERCEL==="1"?"x-real-ip":process.env.TRUSTED_PROXY_IP_HEADER;
 return key?(req.headers.get(key)?.split(",")[0]?.trim().slice(0,90)||"unknown"):"unattributed";
}
export async function rate(req:Request,scope:string,limit:number,seconds=600,factor=""){
 if(!configured())throw new HttpError(503,"Online submissions are awaiting database access. Please email business@auronixcommerce.com.");
 const bucket=Math.floor(Date.now()/(seconds*1000));
 const key=digest(scope+":"+sourceIp(req)+":"+factor);
 await change("rateLimits",key,prev=>{
  const count=prev?.bucket===bucket?Number(prev.count):0;
  if(count>=limit)throw new HttpError(429,"Too many attempts. Please try again later.");
  return {bucket,count:count+1,expiresAt:(bucket+2)*seconds*1000};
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
