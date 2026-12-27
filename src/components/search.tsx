"use client";
import {useEffect,useId,useRef,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowRight,ArrowUpRight,BookOpen,BriefcaseBusiness,ClipboardList,PanelsTopLeft,ReceiptText,PlayCircle,Mail,Compass,FolderOpen,LayoutTemplate,MessageSquare,Monitor,Search,Sparkles,X} from "lucide-react";
import {faqs,industries,nav,projects,services} from "@/lib/content";

const pages=[
 ["Our family","/our-family","Auronix companies, products and studios"],
 ["Request free demo","/free-demo","Personalised homepage concept"],
 ["Website planner","/planner","Plan a new site"],
 ["Pricing & scope","/pricing","Cost, hosting and quotes"],
 ["Track a request","/track","Check progress"],
 ["Contact our team","/contact","Get in touch by email"],
 ["Ask AIO","/aio","Auronix Intelligence chat"],
 ["Project brief","/brief","Edit your requirements"],
 ["Logo & brand assets","/brand","Download SVG and PNG"],
 ["Privacy notice","/privacy","Data and privacy"],
 ["Terms","/terms","Service terms"],
 ["Home","/","Auronix Websites"],
 ...nav
] as const;
const shortcuts:Record<string,typeof Compass>={"/free-demo":PanelsTopLeft,"/planner":ClipboardList,"/pricing":ReceiptText,"/contact":Mail,"/demos":PlayCircle,"/aio":Sparkles};
const icons={Page:Compass,Service:LayoutTemplate,Industry:BriefcaseBusiness,Demo:Monitor,Project:FolderOpen,FAQ:BookOpen};
type Entry={title:string;url:string;text:string;kind:keyof typeof icons};
const directory:Entry[]=[
 ...pages.map(([title,url,text])=>({title,url,text:text||"",kind:"Page" as const})),
 ...services.map(s=>({title:s.title,url:"/services/"+s.slug,text:s.description+" "+s.features.join(" "),kind:"Service" as const})),
 ...industries.flatMap(i=>[
  {title:i.title,url:"/industries/"+i.slug,text:i.description,kind:"Industry" as const},
  {title:i.brand,url:"/demos/"+i.slug,text:i.title+" demo "+i.description,kind:"Demo" as const}
 ]),
 ...projects.map(p=>({title:p.title,url:"/work/"+p.slug,text:p.description,kind:"Project" as const})),
 ...faqs.map(([title,text],i)=>({title,text,url:"/#question-"+i,kind:"FAQ" as const}))
];
const simplify=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[-&]/g,"").trim();
function matches(query:string){
 const q=simplify(query);
 if(!q)return [directory[0],directory.find(p=>p.url==="/demos")!,directory[1],directory[2],directory[4]];
 const terms=q.split(/\s+/);
 return directory.flatMap(item=>{
  const title=simplify(item.title), body=simplify(item.kind+" "+item.text+" "+item.url);
  if(!terms.every(t=>title.includes(t)||body.includes(t)))return [];
  const score=title===q?100:title.startsWith(q)?50:terms.filter(t=>title.includes(t)).length*5;
  return [{item,score}];
 }).sort((a,b)=>b.score-a.score).map(r=>r.item);
}
export function WebsiteSearch({close}:{close?:()=>void}){
 const router=useRouter(),id=useId();
 const input=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState(""),[active,setActive]=useState(-1);
 const items=matches(query),overlay=!!close;
 useEffect(()=>{
  if(!overlay)return;
  input.current?.focus({preventScroll:true});
  const screen=window.visualViewport;
  const panel=input.current?.closest<HTMLElement>(".finder");
  if(!screen||!panel)return;
  const resize=()=>panel.style.setProperty("--available",Math.max(110,screen.height+screen.offsetTop-panel.getBoundingClientRect().bottom-24)+"px");
  resize();screen.addEventListener("resize",resize);screen.addEventListener("scroll",resize);
  return ()=>{screen.removeEventListener("resize",resize);screen.removeEventListener("scroll",resize);};
 },[overlay]);
 useEffect(()=>{if(active>=0)document.getElementById(id+active)?.scrollIntoView({block:"nearest",behavior:"instant"});},[id,active]);
 function update(value:string){setQuery(value);setActive(-1);}
 function select(url:string){
  if(url.startsWith("/#question-")){
   const target=document.getElementById(url.split("#")[1]);
   if(target instanceof HTMLDetailsElement)target.open=true;
  }
  close?.();
 }
 function navigate(url:string){select(url);router.push(url);}
 const present=!!query.trim();
 return <div className={close?"finder":"finder inline-finder"}>
  <form role="search" className="find-bar" onSubmit={e=>{e.preventDefault();if(items.length)navigate(items[Math.max(0,active)].url);}}>
   <Search size={22} strokeWidth={1.9}/>
   <input ref={input} type="search" autoFocus={overlay} maxLength={180} autoComplete="off" placeholder="Search Auronix Websites" aria-label="Search the website" role="combobox" aria-autocomplete="list" aria-expanded={!!items.length} aria-controls={id} aria-activedescendant={active>=0?id+active:undefined}
    value={query} onChange={e=>update(e.target.value)} onKeyDown={e=>{
     if(e.nativeEvent.isComposing)return;
     if(items.length&&(e.key==="ArrowDown"||e.key==="ArrowUp")){
      e.preventDefault();setActive(n=>e.key==="ArrowDown"?(n+1)%items.length:n<=0?items.length-1:n-1);
     }
    }}/>
   {query&&<button type="button" className="find-clear" onClick={()=>{update("");input.current?.focus();}}>Clear</button>}
   {close&&<button type="button" aria-label="Close search" className="finder-close" onClick={close}><X size={19}/></button>}
  </form>
  <div className="find-results nav-sheet">
   <div className="find-label" role="status">{present?items.length+" result"+(items.length===1?"":"s"):"Quick links"}</div>
   <div key={query} id={id} role="listbox" aria-label="Search results" className="find-list">
    {items.map(({title,url,kind,text},i)=>{
     const Icon=shortcuts[url]||icons[kind];
     return <Link id={id+i} key={url} role="option" tabIndex={-1} aria-selected={active===i} href={url} onClick={()=>select(url)} className="find-row">
      <Icon size={18}/><span>{title}{kind==="FAQ"&&<small>{text}</small>}</span>
      {present&&<small>{kind}</small>}<ArrowUpRight size={17}/>
     </Link>;
    })}
   </div>
   {!items.length&&<div className="no-match"><MessageSquare size={25}/><strong>No matches found</strong><p>Try “Shopify”, “pricing” or “café”.</p></div>}
   <Link className="ask-instead" href={present?"/aio?prompt="+encodeURIComponent(query.trim()):"/aio"} onClick={()=>close?.()}><Sparkles size={17}/> {present?"Ask AIO about this":"Ask AIO for help"}<ArrowRight size={16}/></Link>
  </div>
 </div>;
}
