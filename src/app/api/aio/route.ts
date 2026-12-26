import {chatSchema} from "@/lib/schema";
import {faqs,services,site} from "@/lib/content";
import {errorResponse,HttpError,originCheck,privateHeaders,readJson} from "@/lib/security";
import {answerStream,takeSlot} from "@/lib/aio-stream";
import {digest} from "@/lib/security";
import {configured,sourceIp,rate,spamCheck} from "@/lib/store";
export const runtime="nodejs";
export const maxDuration=60;
function combinedSignal(signal:AbortSignal){ const controller=new AbortController(); const timeout=AbortSignal.timeout(55000); if(signal.aborted)controller.abort(signal.reason); else signal.addEventListener("abort",()=>controller.abort(signal.reason),{once:true}); timeout.addEventListener("abort",()=>controller.abort(timeout.reason),{once:true}); return controller.signal; }
const knowledge=JSON.stringify({brand:site.name,contact:site.email,services:services.map(s=>s.title),faqs});
const instruction="You are the Auronix Websites planning assistant. Use the business facts below. Never invent prices, discounts, delivery promises, testimonials, policies, sources, integrations or actions performed. For uncertainty, refer to "+site.email+". Suggest the planner, free demo or human review where appropriate. You cannot submit requests. For a structured brief return a JSON object with business, industry, website, audience, objectives, pages, features, design, branding, content, budget and timeline, as strings. Do not request sensitive information. Use clear concise answers without emoji. Business facts: "+knowledge;
export async function POST(req:Request){
 try{
  originCheck(req);
  const {messages,conversationId,proof}=chatSchema.parse(await readJson(req,48000));
  if(messages.at(-1)?.role!=="user")throw new HttpError(400,"Send a question to start.");
  const key=process.env.AIO_API_KEY?.trim();
  const mode=process.env.AIO_TRANSPORT||(key?"developer":"public-sse");
  if(!["developer","public-sse"].includes(mode))throw new HttpError(503,"AIO configuration is incomplete.");
  if(!key&&mode!=="public-sse")throw new HttpError(503,"AIO requires an Auronix developer key before it can answer.");
  if(mode==="public-sse"&&process.env.AIO_PUBLIC_SSE_ENABLED==="false")throw new HttpError(503,"The Auronix streaming connection is awaiting configuration.");
  const sse=mode==="public-sse";
  const fallback=sse?"https://www.auronixcommerce.com/api/aio/chat":"https://www.auronixcommerce.com/api/aio/v1/chat/completions";
  const endpoint=new URL(process.env.AIO_API_URL||fallback);
  const expectedPath=sse?"/api/aio/chat":"/api/aio/v1/chat/completions";
  if(endpoint.protocol!=="https:"||!["www.auronixcommerce.com","auronixcommerce.com"].includes(endpoint.hostname)||endpoint.pathname!==expectedPath||endpoint.port||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw new HttpError(503,"The configured AIO endpoint is unsupported.");
  const client=process.env.VERCEL==="1"?req.headers.get("x-real-ip")||"unknown":sourceIp(req);
  const bucket=digest(client);
  if(configured())await rate(req,"aio",20,900,bucket);
  else if(!takeSlot(bucket))throw new HttpError(429,"Too many messages. Please wait before trying again.");
  await spamCheck(proof,req);
  const model=process.env.AIO_MODEL==="aio-2-fast"?"aio-2-fast":"aio-2";
  const bounded=messages.slice(-10).map(m=>({...m,content:m.content}));
  while(bounded.length>1&&Buffer.byteLength(bounded.map(m=>m.content).join(""),"utf8")>11000)bounded.shift();
  const body=sse?{pathname:"/aio",conversationId,messages:bounded,preferences:{model,tone:"friendly",replyLength:"brief",webSearch:false,saveHistory:false,shareDiagnostics:false,generateTitle:false},context:{pageTitle:site.name,selectedText:knowledge,relevantSection:"Auronix Websites is the web design division of Auronix Commerce LLC. Help with website planning based on our services and FAQs."}}:{model,messages:[{role:"system",content:instruction.slice(0,3950)},...bounded],max_tokens:850,stream:false};
  if(sse){
    const last=bounded[bounded.length-1];
    last.content="For Auronix Websites, the web design division of Auronix Commerce LLC. Use the supplied website facts and answer the question below. No emoji, invented prices, deadlines or promises. You cannot submit forms or take actions. The free offer is a personalised homepage concept. For human help use business@auronixcommerce.com.\n\n"+last.content;
  }
  const headers:Record<string,string>={"user-agent":"Auronix-Websites/1.0","content-type":"application/json",accept:sse?"text/event-stream":"application/json"};
  if(!sse)headers.authorization="Bearer "+key;
  const upstream=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",cache:"no-store",signal:combinedSignal(req.signal)});
  if(upstream.status===429)throw new HttpError(429,"AIO has reached its message limit. Please try again later.");
  if(!upstream.ok)throw new HttpError(502,"Auronix Intelligence is unavailable. Try again or contact our team.");
  if(sse){
    if(!upstream.body||!upstream.headers.get("content-type")?.includes("text/event-stream"))throw new HttpError(502,"The AIO streaming format was unexpected.");
    return new Response(upstream.body.pipeThrough(answerStream()),{headers:{...privateHeaders,"Content-Type":"text/event-stream; charset=utf-8","X-Accel-Buffering":"no"}});
  }
  const result=await upstream.json() as {choices?:{message?:{content?:unknown}}[]};
  const content=result.choices?.[0]?.message?.content;
  if(typeof content!=="string"||!content.trim())throw new HttpError(502,"AIO returned an empty response.");
  return Response.json({content},{headers:privateHeaders});
 }catch(e){return errorResponse(e);}
}
