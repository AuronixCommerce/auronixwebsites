import {createHash,createHmac,randomBytes,timingSafeEqual} from "node:crypto";
export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {super(message); this.status=status;}
}
export const digest = (value:string) => createHash("sha256").update(value).digest("hex");
export const freshToken = () => randomBytes(32).toString("base64url");
export const isToken = (value:string) => /^[A-Za-z0-9_-]{43}$/.test(value);
export function keyedToken(scope:string, id:string, secret:string) {
  if(secret.length < 32) throw new HttpError(503,"Secure access is awaiting configuration.");
  return createHmac("sha256",secret).update(scope+":"+id).digest("base64url");
}
export function safeEqual(a:string,b:string) {
  const left=Buffer.from(a),right=Buffer.from(b);
  return left.length===right.length && timingSafeEqual(left,right);
}
// Both public names serve this project. A visitor must still post to the
// exact host that served the page, even when switching between these names.
const websitesOrigins = new Set([
  "https://websites.auronixcommerce.com",
  "https://auronixwebsites.vercel.app",
]);
export function originCheck(req:Request) {
  const configured = process.env.APP_URL;
  const received = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");
  if(!received || (fetchSite && fetchSite!=="same-origin" && fetchSite!=="none")) throw new HttpError(403,"Request origin is not allowed.");
  if(configured) {
    const canonical = new URL(configured).origin;
    if(process.env.VERCEL_ENV==="production" && websitesOrigins.has(canonical)){
      const host=req.headers.get("host") || new URL(req.url).host;
      if(websitesOrigins.has(received) && received==="https://"+host)return;
    } else if(received===canonical)return;
    throw new HttpError(403,"Request origin is not allowed.");
  }
  const url=new URL(req.url);
  const host=req.headers.get("host")||url.host;
  const protocol=process.env.VERCEL==="1"?"https:":url.protocol;
  if(received!==protocol+"//"+host)throw new HttpError(403,"Request origin is not allowed.");
}
export async function readJson(req:Request, max=32768):Promise<unknown> {
  if(!req.headers.get("content-type")?.startsWith("application/json")) throw new HttpError(415,"Expected a JSON request.");
  const reader=req.body?.getReader();
  if(!reader) throw new HttpError(400,"Missing request body.");
  let bytes=0; const decoder=new TextDecoder(); let value="";
  while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>max){await reader.cancel();throw new HttpError(413,"Request is too large.");} value+=decoder.decode(chunk.value,{stream:true});}
  try{return JSON.parse(value+decoder.decode());}catch{throw new HttpError(400,"Invalid JSON.");}
}
export const privateHeaders = {"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"};
export const csvCell = (v:unknown) => {
  const s=String(v??""); const cell=/^[\s]*[=+\-@\t\r\n]/.test(s)?"'"+s:s;
  return '"'+cell.replace(/"/g,'""')+'"';
};
export function errorResponse(error:unknown) {
  if(error instanceof HttpError)return Response.json({error:error.message},{status:error.status,headers:privateHeaders});
  if(error instanceof Error && error.name==="ZodError") return Response.json({error:"Review the submitted fields and try again."},{status:400,headers:privateHeaders});
  return Response.json({error:"The service could not complete this request. Please retry."},{status:503,headers:privateHeaders});
}
