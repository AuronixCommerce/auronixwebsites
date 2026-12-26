"use client";
import {ArrowUp,ArrowUpRight,Copy,Menu,Plus,RotateCcw,Sparkles,Square,Trash2,X} from "lucide-react";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {createContext,useContext,useEffect,useRef,useState} from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import {Proof} from "./proof";

type Turn={role:"user"|"assistant";content:string;sources?:{title:string;url:string}[]};
type Thread={id:string;title:string;messages:Turn[]};
const fresh=():Thread=>({id:crypto.randomUUID(),title:"New conversation",messages:[]});
function useChatState(){
 const [threads,setThreads]=useState<Thread[]>([]),[id,setId]=useState(""),[ready,setReady]=useState(false);
 const [working,setWorking]=useState(""),[error,setError]=useState("");
 const request=useRef<AbortController|null>(null);
 useEffect(()=>{
  try{const stored=JSON.parse(localStorage.getItem("aw-conversations")||"[]") as Thread[];if(Array.isArray(stored)&&stored.length){setThreads(stored);setId(stored[0].id);}else{const t=fresh();setThreads([t]);setId(t.id);}}catch{const t=fresh();setThreads([t]);setId(t.id);}
  setReady(true);
 },[]);
 useEffect(()=>{if(ready)try{localStorage.setItem("aw-conversations",JSON.stringify(threads.slice(0,40)));}catch{}},[threads,ready]);
 function select(next:string){setError("");setId(next);}
 function newChat(){const t=fresh();setThreads(previous=>[t,...previous].slice(0,40));select(t.id);}
 function remove(key:string){
   if(working===key)request.current?.abort();
   const remaining=threads.filter(t=>t.id!==key);
   if(!remaining.length){const next=fresh();setThreads([next]);select(next.id);}
   else{setThreads(remaining);if(id===key)select(remaining[0].id);}
 }
 function rename(key:string,title:string){setThreads(v=>v.map(t=>t.id===key?{...t,title:title.trim().slice(0,80)||"New conversation"}:t));}
 async function ask(input:string,proof:string,retry=false){
   const thread=threads.find(t=>t.id===id);
   if(!thread||request.current||!input.trim())return;
   const base=retry?thread.messages.slice(0,thread.messages.map(t=>t.role).lastIndexOf("user")+1):[...thread.messages,{role:"user" as const,content:input.trim().slice(0,3800)}];
   const ctrl=new AbortController();request.current=ctrl;setWorking(id);setError("");
   const replace=(turns:Turn[])=>setThreads(v=>v.map(t=>t.id===id?{...t,title:t.title==="New conversation"?input.trim().slice(0,56):t.title,messages:turns.slice(-40)}:t));
   replace(base);
   let partial="";
   const sources:{title:string;url:string}[]=[];
   const render=()=>replace([...base,{role:"assistant",content:partial,sources:[...sources]}]);
   try{
    const res=await fetch("/api/aio",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({conversationId:id,messages:base.slice(-17).map(({role,content})=>({role,content})),proof}),signal:ctrl.signal});
    if(!res.ok){const data=await res.json();throw new Error(data.error||"AIO could not answer.");}
    if(res.headers.get("content-type")?.includes("text/event-stream")&&res.body){
      const reader=res.body.getReader(),dec=new TextDecoder();let pending="",completed=false;
      while(true){
       const chunk=await reader.read();if(chunk.done)break;pending+=dec.decode(chunk.value,{stream:true}).replace(/\r\n/g,"\n");
       let at:number;
       while((at=pending.indexOf("\n\n"))>=0){
        const frame=pending.slice(0,at);pending=pending.slice(at+2);
        for(const line of frame.split("\n"))if(line.startsWith("data:")){
          const payload=line.slice(5).trim();if(!payload||payload==="[DONE]")continue;
          let event;try{event=JSON.parse(payload);}catch{continue;}
          if(event.type==="token"&&typeof event.token==="string"){partial+=event.token;render();}
          if(event.type==="source"&&typeof event.source?.title==="string"){
             const url=event.source.url;
             if(typeof url==="string"&&/^https:\/\//.test(url)&&!sources.some(x=>x.url===url)){sources.push({title:event.source.title,url});render();}
          }
          if(event.type==="message_complete"){completed=true;if(typeof event.finalText==="string")partial=event.finalText;render();}
          if(event.type==="error")throw new Error("AIO stopped before it could finish.");
        }
       }
      }
      if(!completed||!partial.trim())throw new Error("The response was interrupted. You can retry.");
    }else{
      const result=await res.json() as {content:string};
      if(!result.content)throw new Error("AIO returned an empty response.");
      partial=result.content;render();
    }
   }catch(e){if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"AIO could not answer.");}
   finally{request.current=null;setWorking("");}
 }
 return {threads,id,select,newChat,remove,rename,ask,error,working,stop:()=>request.current?.abort()};
}
const Context=createContext<ReturnType<typeof useChatState>|null>(null);
export function ChatProvider({children}:{children:React.ReactNode}){return <Context.Provider value={useChatState()}>{children}</Context.Provider>;}
const prompts=["Help me plan a website for my business","What is included in the free homepage concept?","What pages should my business website have?","Help me prepare a project brief"];
const contextual:Record<string,string[]>={"/pricing":["How does a custom quotation work?","What about hosting and revisions?"],"/services":["Which service fits a website redesign?","How can I plan an e-commerce website?"],"/free-demo":["What should I prepare for my free concept?","How do I write my website requirements?"]};
export function Chat({compact=false,close}:{compact?:boolean;close?:()=>void}){
 const chat=useContext(Context)!;
 const path=usePathname();
 const router=useRouter();
 const [draft,setDraft]=useState(""),[search,setSearch]=useState(""),[history,setHistory]=useState(false),[proof,setProof]=useState(""),[attempt,setAttempt]=useState(0),[copy,setCopy]=useState<number|null>(null);
 const composer=useRef<HTMLTextAreaElement>(null),scroll=useRef<HTMLDivElement>(null),follow=useRef(true);
 const thread=chat.threads.find(t=>t.id===chat.id);
 const lastUser=thread?.messages.filter(m=>m.role==="user").at(-1)?.content;
 const inProgress=chat.working===chat.id;
 const requiresProof=!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
 const ready=!!thread&&!chat.working&&(!requiresProof||!!proof);
 useEffect(()=>{if(!compact){const p=new URLSearchParams(location.search).get("prompt");if(p)setDraft(p.slice(0,3800));}},[compact]);
 useEffect(()=>{if(scroll.current&&follow.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[thread?.messages,inProgress]);
 useEffect(()=>{follow.current=true;if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[chat.id]);
 async function send(value:string,retry=false){if(!ready||!value.trim())return;setDraft("");follow.current=true;await chat.ask(value,proof,retry);setAttempt(v=>v+1);}
 function saveBrief(text:string){
   const fenced=text.match(/```(?:json)?\s*({[\s\S]*?})\s*```/i)?.[1];
   try{
      const candidate=JSON.parse(fenced||text);
      const entries=Object.entries(candidate).filter(([key,val])=>["business","industry","website","audience","objectives","pages","features","design","branding","content","budget","timeline","requirements","description"].includes(key)&&typeof val==="string");
      if(!entries.length)return;
      sessionStorage.setItem("aw-aio-brief",JSON.stringify(Object.fromEntries(entries)));
      close?.();router.push("/brief");
   }catch{setDraft("Create a structured project brief from our conversation. Return only a JSON object.");composer.current?.focus();}
 }
 return <div className={compact?"chat-panel":"wrap chat-shell"} role={compact?"dialog":undefined} aria-label={compact?"AIO assistant":undefined} onKeyDown={e=>{if(e.key==="Escape"&&compact)close?.();if((e.ctrlKey||e.metaKey)&&e.key==="/"){e.preventDefault();composer.current?.focus();}}}>
 {!compact&&<aside className={"chat-sidebar "+(history?"open":"")} aria-label="Conversation history">
 <button className="button primary" onClick={chat.newChat}><Plus size={17}/> New chat</button>
 <label>Search chats<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
 <div className="thread-list">{chat.threads.filter(t=>t.title.toLowerCase().includes(search.toLowerCase())).map(t=><div key={t.id} className={t.id===chat.id?"selected":""}><button onClick={()=>{chat.select(t.id);setHistory(false);}}>{t.title}</button><button aria-label={"Rename "+t.title} onClick={()=>{const value=window.prompt("Conversation name",t.title);if(value!==null)chat.rename(t.id,value);}}>✎</button><button aria-label={"Delete "+t.title} onClick={()=>{if(window.confirm("Delete this conversation from this browser?"))chat.remove(t.id);}}><Trash2 size={15}/></button></div>)}</div>
 <small>History stays in this browser.</small></aside>}
 <div className="chat-main"><header className="chat-head"><div className="row"><Sparkles size={18}/><div><b>Auronix Intelligence</b><small>Website planning</small></div></div><div className="row">{compact?<><Link href="/aio" onClick={close}>Full page <ArrowUpRight size={14}/></Link><button aria-label="Close assistant" onClick={close}><X size={22}/></button></>:<button className="chat-history-toggle" onClick={()=>setHistory(!history)} aria-expanded={history} aria-label="Conversation history"><Menu size={22}/></button>}</div></header>
 <div ref={scroll} className="chat-scroll" onScroll={e=>{const n=e.currentTarget;follow.current=n.scrollHeight-n.scrollTop-n.clientHeight<90;}}>
 {!thread?.messages.length&&<section className="chat-welcome"><h2>Plan a website with AIO.</h2><p>Explore your site structure, features and next steps.</p><div className="chat-suggestions">{(compact&&contextual[path]?contextual[path]:prompts).map(p=><button key={p} onClick={()=>{setDraft(p);composer.current?.focus();}}>{p}<ArrowUpRight size={15}/></button>)}</div></section>}
 {thread?.messages.map((m,i)=><article key={i} className={"message "+m.role}>{m.role==="user"?<p>{m.content}</p>:<><span className="eyebrow">AIO</span><div className="markdown"><Markdown remarkPlugins={[gfm]} skipHtml components={{img:()=>null,a:({href,children})=><a href={href} rel="noopener noreferrer" target="_blank">{children}</a>}}>{m.content}</Markdown></div>
 {!!m.sources?.length&&<ul className="sources">{m.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a></li>)}</ul>}
 <div className="row message-actions"><button onClick={async()=>{try{await navigator.clipboard.writeText(m.content);setCopy(i);}catch{setCopy(null);}}}><Copy size={14}/> {copy===i?"Copied":"Copy"}</button>{i===thread.messages.length-1&&lastUser&&<button disabled={!ready} onClick={()=>void send(lastUser,true)}><RotateCcw size={14}/> Regenerate</button>}<button onClick={()=>saveBrief(m.content)}>Use in brief ↗</button></div></>}</article>)}
 {inProgress&&<p className="thinking" role="status"><i/><i/><i/> AIO is working</p>}
 {chat.error&&<div className="error" role="alert">{chat.error} {lastUser&&<button disabled={!ready} onClick={()=>void send(lastUser,true)}>Retry</button>} <Link href="/contact">Contact our team</Link></div>}
 </div>
 <div className="chat-composer"><Proof onToken={setProof} attempt={attempt}/><form onSubmit={e=>{e.preventDefault();void send(draft);}}><textarea ref={composer} aria-label="Message AIO" rows={2} maxLength={3800} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ask about your website…" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(draft);}}}/>{inProgress?<button type="button" className="button primary" aria-label="Stop generation" onClick={chat.stop}><Square size={16}/></button>:<button className="button primary" aria-label="Send message" disabled={!draft.trim()||!ready}><ArrowUp size={20}/></button>}</form><small>AIO may make mistakes. Keep sensitive information out of chat.</small></div>
 </div></div>;
}
export function AioLauncher(){const path=usePathname(),[open,setOpen]=useState(false);if(path==="/aio"||path.startsWith("/admin")||path.startsWith("/preview")||path==="/track")return null;return <>{open&&<Chat compact close={()=>setOpen(false)}/>}<button className="aio-launcher" onClick={()=>setOpen(!open)} aria-label={open?"Close AIO assistant":"Open AIO assistant"} aria-expanded={open}>{open?<X/>:<Sparkles/>}</button></>;}

