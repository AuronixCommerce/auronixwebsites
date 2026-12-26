import {cookies} from "next/headers";
import {auth} from "./store";
import {HttpError} from "./security";
export const sessionCookie="aw_admin";
export async function currentAdmin(write=false) {
 const token=(await cookies()).get(sessionCookie)?.value;
 if(!token)return null;
 try{
   const decoded=await auth().verifySessionCookie(token,true);
   const role=decoded.awRole;
   if(role!=="admin"&&(role!=="editor"||write))return null;
   return {uid:decoded.uid,email:decoded.email||"",role:role as "admin"|"editor"};
 }catch{return null;}
}
export async function requireAdmin(write=false) {
 const actor=await currentAdmin(write);
 if(!actor)throw new HttpError(403,"Administrator access is required.");
 return actor;
}
