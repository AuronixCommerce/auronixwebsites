"use client";
import {moveLight} from "./lens";
import {useCallback,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowUpRight,ChevronDown,Moon,Search,Sparkles,Sun,PanelsTopLeft,ShoppingBag,RefreshCw,MousePointer2,Images,Code2,Wrench,Utensils,Coffee,Scissors,BriefcaseBusiness} from "lucide-react";
import {WebsiteSearch} from "./search";
import {AnimatePresence,motion,useReducedMotion} from "framer-motion";
import {industries,nav,services,site} from "@/lib/content";
import {AioLauncher,ChatProvider} from "./chat";
export function Brand(){return <Link href="/" className="brand" aria-label="Auronix Websites home"><img src="/branding/logo.svg" alt="Auronix Websites" width="298" height="48"/></Link>;}
export function Shell({children}:{children:React.ReactNode}){
 const path=usePathname(),privatePage=path==="/document"||path==="/verify"||path.startsWith("/admin")||path.startsWith("/preview");
 return <ChatProvider><a className="skip" href="#main">Skip to content</a>{!privatePage&&<Navigation/>}<main id="main">{children}</main>{!privatePage&&<Footer/>}{!privatePage&&<AioLauncher/>}</ChatProvider>;
}
function Navigation(){
 const path=usePathname(),[menu,setMenu]=useState(false),[drop,setDrop]=useState(""),[dark,setDark]=useState(false);
 const [pastTop,setPastTop]=useState(false),[pastHero,setPastHero]=useState(false);
 useEffect(()=>{
   const update=()=>{
     setPastTop(window.scrollY>22);
     const primary=document.querySelector(".studio .actions");
     setPastHero(primary?primary.getBoundingClientRect().bottom<70:window.scrollY>window.innerHeight);
   };
   update();window.addEventListener("scroll",update,{passive:true});
   return ()=>window.removeEventListener("scroll",update);
 },[path]);
 const header=useRef<HTMLElement>(null);
 useEffect(()=>{
  const media=matchMedia("(prefers-color-scheme: dark)");
  const sync=()=>{let pref=null;try{pref=localStorage.getItem("aw-theme");}catch{}const isDark=pref?pref==="dark":media.matches;setDark(isDark);document.documentElement.classList.toggle("dark",isDark);};
  sync();media.addEventListener("change",sync);return ()=>media.removeEventListener("change",sync);
 },[]);
 const [searching,setSearching]=useState(false);
 const searchButton=useRef<HTMLButtonElement>(null),menuButton=useRef<HTMLButtonElement>(null);
 const reduced=useReducedMotion();
 const expanded=searching||menu||!!drop;
 function dismiss(){setMenu(false);setDrop("");setSearching(false);}
 const closeSearch=useCallback(()=>{setSearching(false);requestAnimationFrame(()=>searchButton.current?.focus({preventScroll:true}));},[]);
 function openSearch(){
  const bar=header.current,button=searchButton.current;
  if(bar&&button){
   const rect=button.getBoundingClientRect();
   bar.style.setProperty("--search-origin",rect.left+rect.width/2-bar.getBoundingClientRect().left+"px");
  }
  setMenu(false);setDrop("");setSearching(true);
 }
 useEffect(()=>{
  if(!expanded)return;
  const content=document.querySelectorAll<HTMLElement>("body > main,body > footer");
  content.forEach(el=>el.inert=true);
  return ()=>content.forEach(el=>el.inert=false);
 },[expanded]);
 useEffect(()=>{
  dismiss();
  const reveal=()=>{
   const target=document.getElementById(window.location.hash.slice(1));
   if(target instanceof HTMLDetailsElement)target.open=true;
  };
  reveal();window.addEventListener("hashchange",reveal);
  return ()=>window.removeEventListener("hashchange",reveal);
 },[path]);
 useEffect(()=>{
  const keyboard=(event:KeyboardEvent)=>{
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"&&!document.querySelector(".aio-layer")){
    event.preventDefault();if(searching)closeSearch();else openSearch();
   }
   if(event.key==="Escape"&&expanded){
    if(searching)closeSearch();
    else{(menu?menuButton.current:header.current?.querySelector<HTMLButtonElement>(".nav-drop button[aria-expanded=true]"))?.focus();dismiss();}
   }
  };
  const outside=(e:Event)=>{if(e.target instanceof Node&&!header.current?.contains(e.target))dismiss();};
  document.addEventListener("keydown",keyboard);
  document.addEventListener("focusin",outside);
  document.addEventListener("pointerdown",outside);
  return ()=>{document.removeEventListener("keydown",keyboard);document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);};
 },[expanded,menu,searching,closeSearch]);
 useEffect(()=>{
  const size=matchMedia("(max-width:940px)");
  const change=()=>{setMenu(false);setDrop("");};
  size.addEventListener("change",change);
  return ()=>size.removeEventListener("change",change);
 },[]);
 function toggle(event:React.MouseEvent<HTMLButtonElement>){
   const next=!dark,box=event.currentTarget.getBoundingClientRect();
   setDark(next);
   try{localStorage.setItem("aw-theme",next?"dark":"light");}catch{}
   const apply=()=>{document.documentElement.classList.toggle("dark",next);};
   const doc=document as Document & {startViewTransition?:(fn:()=>void)=>{ready:Promise<void>}};
   if(reduced||!doc.startViewTransition){apply();return;}
   const x=box.left+box.width/2,y=box.top+box.height/2;
   const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
   doc.startViewTransition(apply).ready.then(()=>{
    document.documentElement.animate({clipPath:[0,radius].map(r=>"circle("+r+"px at "+x+"px "+y+"px)")},
     {duration:560,easing:"cubic-bezier(.2,.72,.2,1)",pseudoElement:"::view-transition-new(root)"});
   }).catch(()=>{});
 }
 const motionProps={initial:reduced?false:{opacity:0,y:-9,scale:.975},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:-7,scale:.985,transition:{duration:reduced?0:.14}},transition:{duration:reduced?0:.32,ease:[.2,.86,.25,1] as const}};
 return <>
 <header ref={header} className={"nav-wrap"+(path==="/"?" home-nav":"")+(path==="/"&&!pastTop?" on-sky":"")+(expanded?" expanded":"")+(searching?" finding":"")}>
  {expanded&&<div className="nav-fog" aria-hidden="true" onClick={dismiss}/>}
  <nav className="nav-bar" aria-label="Main navigation">
   <Brand/>
   <div className="desktop-nav">{nav.map(([title,href])=>href==="/services"||href==="/industries"?<div className="nav-drop" key={href}>
    <button aria-expanded={drop===href} aria-controls={drop===href?"explore-panel":undefined} className={path.startsWith(href)?"active":""} onClick={()=>setDrop(drop===href?"":href)}>{title}<ChevronDown size={14}/></button>
   </div>:<Link aria-current={path===href?"page":undefined} href={href} key={href} className={path.startsWith(href)?"active":""} onClick={dismiss}>{title}</Link>)}</div>
   <div className="nav-actions">
    <button ref={searchButton} aria-label="Search" aria-keyshortcuts="Control+k Meta+k" title="Search (Ctrl or Cmd + K)" onClick={openSearch}><Search size={20}/></button>
    <button className="theme-switch" onClick={toggle} aria-label={dark?"Switch to light mode":"Switch to dark mode"}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
    <Link className="nav-aio" href="/aio"><Sparkles size={17}/>Ask AIO</Link>
    <Link onPointerMove={moveLight} className="button primary nav-cta lens" href="/free-demo">Free demo <ArrowUpRight size={16}/></Link>
    <button ref={menuButton} className="menu-toggle" aria-expanded={menu} aria-label={menu?"Close navigation":"Open navigation"} onClick={()=>setMenu(!menu)}><span/><span/></button>
   </div>
  </nav>
  <AnimatePresence>
   {searching&&<motion.div key="search" className="find-overlay" initial={reduced?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0,pointerEvents:"none"}} transition={{duration:reduced?0:.14}}><WebsiteSearch close={closeSearch}/></motion.div>}
   {drop&&<motion.div {...motionProps} className="nav-sheet explore-panel" id="explore-panel" key={drop}><Explore group={drop} close={dismiss}/></motion.div>}
   {menu&&<motion.nav {...motionProps} key="mobile" className="nav-sheet pocket-nav" aria-label="Mobile navigation">
    <div className="find-label">Explore</div>
    {[...nav,["Our family","/our-family"]].map(([title,href],i)=><Link key={href} href={href} onClick={dismiss} style={{animationDelay:i*38+"ms"}} aria-current={path===href?"page":undefined}>{title}<ArrowUpRight size={20}/></Link>)}
    <div className="pocket-more">{[["Pricing","/pricing"],["Website planner","/planner"],["Contact","/contact"],["Brand assets","/brand"]].map(([title,href])=><Link href={href} key={href} onClick={dismiss}>{title}</Link>)}</div>
    <div className="pocket-actions"><Link className="button primary" href="/free-demo" onClick={dismiss}>Request free demo<ArrowUpRight size={16}/></Link><Link href="/aio" onClick={dismiss}><Sparkles size={17}/>Ask AIO</Link></div>
   </motion.nav>}
  </AnimatePresence>
 </header>
 {(path!=="/"||pastHero)&&!path.startsWith("/demos/")&&!["/aio","/brand","/free-demo","/track","/brief","/planner","/contact"].includes(path)&&<div className="mobile-cta"><Link onPointerMove={moveLight} className="button primary lens" href="/free-demo">Request free demo <ArrowUpRight size={17}/></Link></div>}</>;
}
const serviceMarks=[PanelsTopLeft,ShoppingBag,RefreshCw,MousePointer2,Images,Code2,Sparkles,Wrench];
const industryMarks=[Utensils,Coffee,Scissors,ShoppingBag,BriefcaseBusiness];
function Explore({group,close}:{group:string;close:()=>void}){
 const business=group==="/industries";
 const [selected,setSelected]=useState(0);
 const choice=industries[business?selected:3];
 return <>
  <div className="explore-links">
   <Link href={group} className="explore-title" onClick={close}>{business?"All industries":"All services"}<ArrowUpRight size={17}/></Link>
   <div>{(business?industries:services).map(({slug,title},i)=>{
    const Mark=(business?industryMarks:serviceMarks)[i];
    return <Link key={slug} href={group+"/"+slug} onMouseEnter={()=>setSelected(i)} onFocus={()=>setSelected(i)} onClick={close}><Mark size={18}/>{title}</Link>;
   })}</div>
  </div>
  <Link href={"/demos/"+choice.slug} onClick={close} className="explore-feature">
   <div key={choice.slug} className={"explore-art photo-"+choice.index}/>
   <span>Live demo</span><b>{choice.brand}<ArrowUpRight size={20}/></b>
  </Link>
 </>;
}
function Footer(){return <footer className="footer"><div className="wrap footer-grid"><div><Brand/><p>{site.tagline}</p><a href="https://auronixcommerce.com">A division of Auronix Commerce LLC <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></a></div><div><b>Explore</b><Link href="/our-family">Our family</Link>{nav.map(([title,href])=><Link key={href} href={href}>{title}</Link>)}</div><div><b>Get started</b><Link href="/free-demo">Request a free demo</Link><Link href="/planner">Website planner</Link><Link href="/track">Track a request</Link><Link href="/pricing">Pricing & scope</Link></div><div><b>Contact</b><a href={"mailto:"+site.email}>{site.email}</a><Link href="/brand">Logo &amp; brand assets</Link><Link href="/contact">Contact form</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></div><div className="wrap footer-bottom">© {new Date().getUTCFullYear()} {site.parent}.</div></footer>;}
export function Reveal({children,className=""}:{children:React.ReactNode;className?:string}){const reduced=useReducedMotion();return <motion.div className={className} initial={reduced?false:{opacity:.3,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.52,ease:[.2,.75,.2,1]}}>{children}</motion.div>;}

