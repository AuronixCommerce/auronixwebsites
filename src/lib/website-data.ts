import {createCipheriv,createDecipheriv,randomBytes} from "node:crypto";
export const groups=["aw_documents","aw_document_settings","aw_document_versions","leads","customers","projects","invoices","quotations","auditLogs","settings","industries","services","portfolio","faqs","emailEvents","rateLimits","tracking","previewKeys","counters"] as const;
export type Group=typeof groups[number];
export function recordPath(group:string,id?:string,stage=process.env.VERCEL_ENV){
 if(!groups.some(g=>g===group)|| (id!==undefined&&!/^[a-zA-Z0-9_-]{1,128}$/.test(id)))throw new Error("Invalid Websites record path");
 return "auronixWebsites/"+(stage==="production"?"production":stage==="preview"?"preview":"development")+"/"+group+(id===undefined?"":"/"+id);
}
export function profilePath(uid:string,field:"role"|"status"|"banned"|"bannedUntil"|"deletedAt"){
 if(!/^[\w-]{1,128}$/.test(uid)||!["role","status","banned","bannedUntil","deletedAt"].includes(field))throw new Error("Invalid user profile");
 return "users/"+uid+"/"+field;
}
export function adminAllowed(role:unknown,status:unknown,banned:unknown=false,until:unknown=null,deleted:unknown=null){
 if(deleted || (banned && !(Number(until)>0 && Number(until)<=Date.now())))return false;
 return role==="admin" && (status==null || status==="active" || status==="approved" || status==="enabled");
}
// Bind each encrypted value to its location. The key only exists in Websites.
export function seal(path:string,value:unknown,secret=process.env.WEBSITES_DATA_KEY){
 if(!secret||!/^[a-f0-9]{64}$/.test(secret))throw new Error("Missing Websites data key");
 const nonce=randomBytes(12);
 const cipher=createCipheriv("aes-256-gcm",Buffer.from(secret,"hex"),nonce);
 cipher.setAAD(Buffer.from(path));
 const body=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);
 return Buffer.concat([nonce,cipher.getAuthTag(),body]).toString("base64url");
}
export function unseal<T>(path:string,value:string,secret=process.env.WEBSITES_DATA_KEY):T{
 if(!secret||typeof value!=="string")throw new Error("Invalid Websites data");
 const bytes=Buffer.from(value,"base64url");
 const cipher=createDecipheriv("aes-256-gcm",Buffer.from(secret,"hex"),bytes.subarray(0,12));
 cipher.setAAD(Buffer.from(path));
 cipher.setAuthTag(bytes.subarray(12,28));
 return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString("utf8")) as T;
}
