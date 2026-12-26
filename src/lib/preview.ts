import {db} from "./store";
import {digest,isToken} from "./security";
export async function findPreview(token:string){
 if(!isToken(token))return null;
 const record=(await db().collection("previews").where("tokenHash","==",digest(token)).limit(1).get()).docs[0];
 if(!record)return null;
 const data=record.data();
 if(data.status!=="Active"||Number(data.expiresAt?.toMillis?.())<=Date.now()||!data.expiresAt?.toMillis)return null;
 return {id:record.id,data};
}
