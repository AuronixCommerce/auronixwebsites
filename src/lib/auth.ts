import {cookies} from "next/headers";
import {activeSession,type Session} from "./user-database";
import {auth,commerceAdmin,verifyIdentity} from "./store";
import {HttpError} from "./security";
import {seal,unseal} from "./website-data";
export {sessionCookie} from "./user-database";
export const pendingCookie="aw_challenge";


type Challenge={uid:string;idToken:string;expires:number};
export const sessionValue=(session:Session)=>seal("aw/session",session);
export const challengeValue=(challenge:Challenge)=>seal("aw/challenge",challenge);
export async function challenge(){
 const value=(await cookies()).get(pendingCookie)?.value;
 if(value)try{
  const data=unseal<Challenge>("aw/challenge",value);
  if(data.expires>Date.now())return data;
 }catch{}
 throw new HttpError(401,"Verification expired. Please sign in again.");
}
export async function currentAdmin(_write=false) {
 const current=await activeSession();
 if(!current)return null;
 try{
  const {uid,session,web}=current;
  const decoded=web?await verifyIdentity(session):await auth().verifySessionCookie(session,true);
  if(decoded.uid!==uid||!await commerceAdmin(uid,web?session:undefined))return null;
  return {uid,email:decoded.email||"",role:"admin" as const};
 }catch{return null;}
}
export async function requireAdmin(write=false) {
 const actor=await currentAdmin(write);
 if(!actor)throw new HttpError(403,"Administrator access is required.");
 return actor;
}
