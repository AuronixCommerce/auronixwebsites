"use client";
import {moveLight} from "./lens";
import {ArrowUp,ArrowUpRight,ArrowRight,ArrowDown,Check,Copy,History,Maximize2,PanelLeft,PenLine,Plus,RotateCcw,Square,Trash2,X,Mail,FileText,PanelsTopLeft,Layers3,ReceiptText,SquarePen,MessageCircle,Search,Download,Pencil,CornerDownLeft} from "lucide-react";
import {AnimatePresence,motion,useReducedMotion} from "framer-motion";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {createContext,useContext,useId,useEffect,useRef,useState} from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import {Proof} from "./proof";

type Turn={role:"user"|"assistant";content:string;sources?:{title:string;url:string}[]};
type Thread={id:string;title:string;messages:Turn[]};
const fresh=():Thread=>({id:crypto.randomUUID(),title:"New conversation",messages:[]});
function useChatState(){
 const [threads,setThreads]=useState<Thread[]>([]),[id,setId]=useState(""),[ready,setReady]=useState(false);
 const [drafts,setDrafts]=useState<Record<string,string>>({});
 const setDraft=(value:string)=>setDrafts(prev=>({...prev,[id]:value}));
 const [working,setWorking]=useState(""),[error,setError]=useState("");
 const [failedId,setFailedId]=useState("");
 const request=useRef<AbortController|null>(null);
 useEffect(()=>{
  try{const stored=JSON.parse(localStorage.getItem("aw-conversations")||"[]") as Thread[];if(Array.isArray(stored)&&stored.length){
    const active=localStorage.getItem("aw-conversation-id");
    setThreads(stored);setId(stored.find(t=>t.id===active)?.id||stored[0].id);
  }else{const t=fresh();setThreads([t]);setId(t.id);}}catch{const t=fresh();setThreads([t]);setId(t.id);}
  setReady(true);
 },[]);
 useEffect(()=>{if(ready&&!working)try{localStorage.setItem("aw-conversations",JSON.stringify(threads.slice(0,40)));}catch{}},[threads,ready,working]);
 useEffect(()=>{if(ready&&id)try{localStorage.setItem("aw-conversation-id",id);}catch{}},[id,ready]);
 function select(next:string){setError("");setId(next);}
 function newChat(){const t=fresh();setThreads(previous=>[t,...previous].slice(0,40));select(t.id);}
 function remove(key:string){
   if(working===key)request.current?.abort();
   const remaining=threads.filter(t=>t.id!==key);
   if(!remaining.length){const next=fresh();setThreads([next]);select(next.id);}
   else{setThreads(remaining);if(id===key)select(remaining[0].id);}
 }
 function rename(key:string,title:string){setThreads(v=>v.map(t=>t.id===key?{...t,title:title.trim().slice(0,80)||"New conversation"}:t));}
 async function ask(input:string,proof:string,retry=false,revise=false){
   const thread=threads.find(t=>t.id===id);
   if(!thread||request.current||!input.trim())return;
   const prior=thread.messages.map(t=>t.role).lastIndexOf("user");
   const base=retry?thread.messages.slice(0,prior+1):[...(revise&&prior>=0?thread.messages.slice(0,prior):thread.messages),{role:"user" as const,content:input.trim().slice(0,3800)}];
   const ctrl=new AbortController();request.current=ctrl;setWorking(id);setError("");
   const replace=(turns:Turn[])=>setThreads(v=>v.map(t=>t.id===id?{...t,title:t.title==="New conversation"?input.trim().slice(0,56):t.title,messages:turns.slice(-40)}:t));
   replace(base);
   let partial="";
   const sources:{title:string;url:string}[]=[];
   let frame=0;
   const publish=()=>{frame=0;if(partial)replace([...base,{role:"assistant",content:partial,sources:[...sources]}]);};
   const render=()=>{if(!frame)frame=requestAnimationFrame(publish);};
   try{
    const res=await fetch("/api/aio",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({conversationId:id,messages:base.slice(-10).map(({role,content})=>({role,content:content.slice(0,3800)})),proof}),signal:ctrl.signal});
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
   }catch(e){
     setFailedId(id);
     setError(ctrl.signal.aborted?"Reply stopped.":e instanceof Error?e.message:"AIO could not answer.");
   }finally{
     cancelAnimationFrame(frame);
     if(partial)publish();
     request.current=null;setWorking("");
   }
 }
 return {threads,id,select,newChat,remove,rename,ask,error:failedId===id?error:"",working,draft:drafts[id]||"",setDraft,ready,stop:()=>request.current?.abort()};
}
const Context=createContext<ReturnType<typeof useChatState>|null>(null);
export function ChatProvider({children}:{children:React.ReactNode}){return <Context.Provider value={useChatState()}>{children}</Context.Provider>;}
const starters=[
 ["Plan my website","Help me plan a website. Ask one question at a time about my business, audience and goals."],
 ["What’s in the free demo?","What is included in the free homepage concept?"],
 ["How does pricing work?","How does pricing work for a custom website and what affects the quote?"]
];
const contextual:Record<string,string[][]>={
 "/pricing":[["Scope my project","What do I need to share for a website quotation?"],["Hosting and domains","How do hosting and domain costs work?"],["Plan revisions","How are revisions agreed?"]],
 "/services":[["Choose a service","Which service fits my website redesign?"],["Set up a store","What should I plan for my first online shop?"],starters[2]],
 "/free-demo":[["Prepare a brief","Help me put together a website brief."],starters[1],["Describe my business","What should I put in my business description?"]]
};
function Iris(){
 return <svg className="iris" aria-hidden="true" viewBox="0 0 48 48" fill="none">
  {Array.from({length:12},(_,i)=><path key={i} d="M24 3C34 3 41 10 41 18C41 24 36 30 29 31" transform={"rotate("+i*30+" 24 24)"} stroke="currentColor" strokeLinecap="round" strokeWidth="2.1"/>)}
 </svg>;
}
function VoiceMark(){
 const gradient=useId().replace(/:/g,"");
 return <svg aria-hidden="true" viewBox="0 0 120 120" className="aio-orbit">
  <defs><linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
   <stop stopColor="#95deff"/><stop offset=".38" stopColor="#477eff"/><stop offset=".73" stopColor="#163cce"/><stop offset="1" stopColor="#78caff"/>
  </linearGradient></defs>
  <g fill="none" stroke={"url(#"+gradient+")"} strokeWidth="1.45">
   {Array.from({length:36},(_,i)=><g key={i} transform={"rotate("+i*5+" 60 60)"}><ellipse cx="60" cy="60" rx={47+6*Math.sin(i*Math.PI/6)} ry={20+9*Math.cos(i*Math.PI/9)}/></g>)}
  </g>
 </svg>;
}
export function Chat({compact=false,close}:{compact?:boolean;close?:()=>void}){
 const chat=useContext(Context)!;
 const path=usePathname();
 const router=useRouter();
 const {draft,setDraft}=chat;
 const [atEnd,setAtEnd]=useState(true);
 const [revision,setRevision]=useState<{id:string;draft:string}|null>(null);
 const revising=revision?.id===chat.id;
 const [editing,setEditing]=useState(""),[newTitle,setNewTitle]=useState(""),[deleting,setDeleting]=useState("");
 const [search,setSearch]=useState(""),[history,setHistory]=useState(false),[proof,setProof]=useState(""),[attempt,setAttempt]=useState(0),[copy,setCopy]=useState<number|null>(null);
 const composer=useRef<HTMLTextAreaElement>(null),scroll=useRef<HTMLDivElement>(null),follow=useRef(true);
 const thread=chat.threads.find(t=>t.id===chat.id);
 const lastIndex=thread?.messages.map(m=>m.role).lastIndexOf("user")??-1;
 const lastUser=thread?.messages[lastIndex]?.content;
 const matches=chat.threads.filter(t=>[t.title,...t.messages.map(m=>m.content)].some(v=>v.toLowerCase().includes(search.trim().toLowerCase())));
 function download(){
   if(!thread)return;
   const content=["# "+thread.title,...thread.messages.map(m=>"## "+(m.role==="user"?"You":"AIO")+"\n\n"+m.content+(m.sources?.length?"\n\n"+m.sources.map(source=>"- "+source.url).join("\n"):""))].join("\n\n");
   const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([content],{type:"text/markdown;charset=utf-8"}));link.download="AIO-conversation.md";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 function cancelRevision(){if(revision&&revising)setDraft(revision.draft);setRevision(null);}
 function revise(){if(!lastUser||revising)return;setRevision({id:chat.id,draft});setDraft(lastUser);composer.current?.focus();}
 const inProgress=!!chat.working&&chat.working===chat.id;
 const hasMessages=!!thread?.messages.length;
 const streaming=inProgress&&thread?.messages.at(-1)?.role==="assistant";
 const root=useRef<HTMLDivElement>(null);
 const initialPrompt=useRef(false);
 const choices=contextual[path]||starters;
 const requiresProof=!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
 const ready=!!thread&&!chat.working&&(!requiresProof||!!proof);
 useEffect(()=>{
  if(chat.ready&&!compact&&!initialPrompt.current){
    initialPrompt.current=true;
    const p=new URLSearchParams(location.search).get("prompt");
    if(p)setDraft(p.slice(0,3800));
  }
 },[chat.ready,compact,setDraft]);
 useEffect(()=>{
  if(!compact)return;
  const held=document.activeElement as HTMLElement|null;
  const mobile=matchMedia("(max-width:600px)").matches;
  const original=document.body.style.overflow;
  if(mobile)document.body.style.overflow="hidden";
  const screen=window.visualViewport;
  const frame=root.current?.closest<HTMLElement>(".aio-float");
  const resize=()=>{
   if(frame&&screen&&mobile){
    frame.style.height=screen.height+"px";
    frame.style.top=screen.offsetTop+"px";
   }
  };
  resize();screen?.addEventListener("resize",resize);screen?.addEventListener("scroll",resize);
  if(!mobile)composer.current?.focus({preventScroll:true});else root.current?.focus({preventScroll:true});
  return ()=>{screen?.removeEventListener("resize",resize);screen?.removeEventListener("scroll",resize);document.body.style.overflow=original;held?.focus({preventScroll:true});};
 },[compact]);
 useEffect(()=>{
  const el=composer.current;if(!el)return;
  el.style.height="auto";el.style.height=Math.min(el.scrollHeight,125)+"px";
 },[draft]);
 useEffect(()=>{if(scroll.current&&follow.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[thread?.messages,inProgress]);
 useEffect(()=>{follow.current=true;if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[chat.id]);
 async function send(value:string,retry=false){if(!ready||!value.trim())return;if(!retry)setDraft("");setCopy(null);follow.current=true;setAtEnd(true);if(revising){setDraft(revision.draft);setRevision(null);}await chat.ask(value,proof,retry,revising);setAttempt(v=>v+1);}
 function saveBrief(text:string){
   const fenced=text.match(/```(?:json)?\s*({[\s\S]*?})\s*```/i)?.[1];
   try{
      const candidate=JSON.parse(fenced||text);
      const entries=Object.entries(candidate).filter(([key,val])=>["business","industry","website","audience","objectives","pages","features","design","branding","content","budget","timeline","requirements","description"].includes(key)&&typeof val==="string");
      if(!entries.length)throw new Error("Unstructured brief");
      sessionStorage.setItem("aw-aio-brief",JSON.stringify(Object.fromEntries(entries)));
      close?.();router.push("/brief");
   }catch{setDraft("Create a structured project brief from our conversation. Return only a JSON object.");composer.current?.focus();}
 }
 function backToChat(){setHistory(false);setEditing("");setDeleting("");composer.current?.focus();}
 useEffect(()=>{if(history)root.current?.querySelector<HTMLInputElement>(".find-chat input")?.focus();},[history]);
 function newThread(){cancelRevision();chat.newChat();backToChat();}
 function keyDown(e:React.KeyboardEvent<HTMLDivElement>){
  if(e.key==="Escape"){if(history)backToChat();else if(revising)cancelRevision();else if(compact)close?.();}
  if((e.ctrlKey||e.metaKey)&&e.key==="/"){e.preventDefault();composer.current?.focus();}
  if(e.key==="Tab"&&compact&&root.current){
   const targets=Array.from((history?root.current.querySelector(".chat-sidebar")||root.current:root.current).querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,textarea")).filter(el=>el.getClientRects().length);
   const first=targets[0],last=targets.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  }
 }
 return <div ref={root} tabIndex={-1} className={(compact?"chat-panel":"wrap chat-shell")+" aio-ui"+(hasMessages?" has-turns":" is-empty")+(inProgress?" generating":"")} role={compact?"dialog":undefined} aria-modal={compact||undefined} aria-label={compact?"AIO assistant":undefined} onKeyDown={keyDown}>
  <aside className={"chat-sidebar "+(history?"open":"")} aria-label="Conversation history">
   <div className="row spread"><strong>Conversations</strong><button className="history-close" onClick={backToChat} aria-label="Close history"><X size={19}/></button></div>
   <button className="button primary" disabled={!chat.ready} onClick={newThread}><Plus size={17}/> New chat</button>
   <label className="find-chat"><Search size={16}/><input aria-label="Search chats" type="search" placeholder="Search chats" value={search} onChange={e=>setSearch(e.target.value)}/></label>
   <div className="thread-list">{matches.map(t=>
    <div key={t.id} className={t.id===chat.id?"selected":""}>
     {editing===t.id?<form onSubmit={e=>{e.preventDefault();chat.rename(t.id,newTitle);setEditing("");}}><input autoFocus aria-label="Conversation name" value={newTitle} maxLength={80} onChange={e=>setNewTitle(e.target.value)}/><button aria-label="Save name"><Check size={16}/></button><button type="button" aria-label="Cancel rename" onClick={()=>setEditing("")}><X size={15}/></button></form>:
      deleting===t.id?<><span>Delete chat?</span><button onClick={()=>{chat.remove(t.id);setDeleting("");}}>Delete</button><button onClick={()=>setDeleting("")}>Cancel</button></>:
      <><button onClick={()=>{cancelRevision();chat.select(t.id);backToChat();}}>{t.title}</button><button aria-label={"Rename "+t.title} onClick={()=>{setNewTitle(t.title);setEditing(t.id);}}><PenLine size={14}/></button><button aria-label={"Delete "+t.title} onClick={()=>setDeleting(t.id)}><Trash2 size={14}/></button></>}
    </div>)}</div>
   {!matches.length&&<p>No chats found.</p>}
   {hasMessages&&<button className="export-chat" onClick={download} disabled={inProgress}><Download size={16}/> Download chat</button>}<small>Saved on this device</small>
  </aside>
  <div className="chat-main">
   <header className="chat-head">
    <div className="aio-heading"><Iris/><div><b>AIO</b><small>Auronix Intelligence</small></div></div>
    <div className="aio-tools">
     {hasMessages&&<button onClick={newThread} title="New chat" aria-label="Start new chat"><SquarePen/></button>}
     <button className="chat-history-toggle" onClick={()=>setHistory(!history)} aria-expanded={history} aria-label="Conversation history" title="Chat history">{compact?<History/>:<PanelLeft/>}</button>
     {compact&&<><Link href="/aio" title="Expand chat" aria-label="Expand chat" onClick={close}><Maximize2/></Link><button aria-label="Close assistant" title="Close" onClick={close}><X/></button></>}
    </div>
   </header>
   <div ref={scroll} className="chat-scroll" onScroll={e=>{const n=e.currentTarget;follow.current=n.scrollHeight-n.scrollTop-n.clientHeight<90;setAtEnd(follow.current);}}>
    {!hasMessages&&<section className="chat-welcome">
     <div className="chat-greeting">{compact?<><VoiceMark/><h2>How can I help?</h2><p>Ask me about your website.</p></>:<><VoiceMark/><h2>What can we <em>build together?</em></h2></>}</div>
     <div className="chat-suggestions">
      {!compact&&<span>Start a conversation</span>}
      {choices.map(([title,q],i)=>{const Icon=[PanelsTopLeft,Layers3,ReceiptText][i];return <button key={title} disabled={!ready} onClick={()=>void send(q)}><Icon size={18}/>{title}{compact?<ArrowUpRight size={16}/>:<ArrowRight size={17}/>}</button>;})}
     </div>
    </section>}
    <div className="chat-log" role="log" aria-label="Chat messages" aria-busy={inProgress} key={chat.id}>
    {thread?.messages.map((m,i)=>{
     const last=i===thread.messages.length-1;
     return <article key={i} className={"message "+m.role+(last&&streaming?" writing":"")}>
      {m.role==="user"?<><p>{m.content}</p>{i===lastIndex&&ready&&!revising&&<button type="button" className="revise-question" onClick={revise}><Pencil size={13}/> Edit question</button>}</>:<>
       <span className="answer-author"><Iris/> AIO</span>
       <div className="markdown"><Markdown remarkPlugins={[gfm]} skipHtml components={{img:()=>null,a:({href,children})=><a href={href} rel="noopener noreferrer" target="_blank">{children}</a>}}>{m.content}</Markdown></div>
       {!!m.sources?.length&&<ul className="sources">{m.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title} <ArrowUpRight size={13}/></a></li>)}</ul>}
       {!(last&&inProgress)&&<div className="row message-actions">
        <button onClick={async()=>{try{await navigator.clipboard.writeText(m.content);setCopy(i);setTimeout(()=>setCopy(null),2000);}catch{setCopy(null);}}}>{copy===i?<Check size={15}/>:<Copy size={15}/>} {copy===i?"Copied":"Copy"}</button>
        {last&&lastUser&&!chat.error&&!revising&&<button disabled={!ready} onClick={()=>void send(lastUser,true)}><RotateCcw size={15}/> Regenerate</button>}
        <button onClick={()=>saveBrief(m.content)}><FileText size={15}/>Use in brief</button>
       </div>}
      </>}
     </article>;
    })}
    </div>
    {inProgress&&!streaming&&<div className="thinking" role="status"><Iris/><span>Thinking</span><i/><i/><i/></div>}
    {chat.error&&<div className="aio-error" role="alert">{chat.error}<div>{lastUser&&!revising&&<button disabled={!ready} onClick={()=>void send(lastUser,true)}><RotateCcw size={14}/>Retry</button>}<Link href="/contact" onClick={close}><Mail size={14}/>Contact our team</Link></div></div>}
   </div>
   <div className="chat-composer">
    {revising&&<div className="edit-notice"><CornerDownLeft size={15}/> Replace last question and answer<button aria-label="Cancel edit" onClick={cancelRevision}><X size={16}/></button></div>}
    {!atEnd&&hasMessages&&<button className="to-live" aria-label="Jump to latest message" onClick={()=>{follow.current=true;if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;}}><ArrowDown size={16}/></button>}
    <Proof onToken={setProof} attempt={attempt}/>
    <form onSubmit={e=>{e.preventDefault();void send(draft);}}>
     <textarea ref={composer} aria-label="Message AIO" rows={1} maxLength={3800} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Message AIO…" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(draft);}}}/>
     {inProgress?<button key="stop" type="button" className="button primary" aria-label="Stop generation" onClick={chat.stop}><Square fill="currentColor" size={15}/></button>:<button key="send" className="button primary" aria-label="Send message" disabled={!draft.trim()||!ready}><ArrowUp size={21}/></button>}
    </form>
    <div className="aio-fine"><span>AI can make mistakes</span><Link onClick={close} href="/contact"><MessageCircle size={13}/>Talk to our team</Link></div>
   </div>
  </div>
 </div>;
}
export function AioLauncher(){
 const path=usePathname(),[open,setOpen]=useState(false);
 const reduced=useReducedMotion();
 const spring=reduced?{duration:0}:{type:"spring" as const,stiffness:360,damping:31,mass:.92};
 useEffect(()=>{setOpen(false);},[path]);
 if(path==="/aio"||path.startsWith("/admin")||path.startsWith("/preview")||path==="/track")return null;
 return <>
  <AnimatePresence>
   {open&&<motion.div key="popup" className="aio-layer" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced?0:.19}}>
    <button className="aio-shade" tabIndex={-1} aria-label="Dismiss AIO" onClick={()=>setOpen(false)}/>
    <motion.div className="aio-float" initial={reduced?false:{scale:.84,y:38,opacity:0,rotate:1.5}} animate={{scale:1,y:0,opacity:1,rotate:0}} exit={reduced?{}:{scale:.77,y:42,opacity:0,transition:{duration:.18}}} transition={spring}>
     <Chat compact close={()=>setOpen(false)}/>
    </motion.div>
   </motion.div>}
  </AnimatePresence>
  <button onPointerMove={moveLight} className="aio-launcher lens" onClick={()=>setOpen(!open)} aria-label={open?"Close AIO assistant":"Open AIO assistant"} aria-expanded={open}>
   {open?<X size={23}/>:<Iris/>}
  </button>
 </>;
}
