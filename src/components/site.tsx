"use client";
import {moveLight} from "./lens";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowUpRight,ChevronDown,Menu,Moon,Search,Sparkles,Sun,X} from "lucide-react";
import {motion,useReducedMotion} from "framer-motion";
import {industries,nav,services,site} from "@/lib/content";
import {AioLauncher,ChatProvider} from "./chat";
export function Brand(){return <Link href="/" className="brand" aria-label="Auronix Websites home"><img src="/branding/logo.svg" alt="Auronix Websites" width="298" height="48"/></Link>;}
export function Shell({children}:{children:React.ReactNode}){
 const path=usePathname(),privatePage=path.startsWith("/admin")||path.startsWith("/preview");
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
  const sync=()=>{const pref=localStorage.getItem("aw-theme");const isDark=pref?pref==="dark":media.matches;setDark(isDark);document.documentElement.classList.toggle("dark",isDark);};
  sync();media.addEventListener("change",sync);return ()=>media.removeEventListener("change",sync);
 },[]);
 useEffect(()=>{setMenu(false);setDrop("");},[path]);
 useEffect(()=>{const listener=(e:PointerEvent)=>{if(e.target instanceof Node&&!header.current?.contains(e.target)){setMenu(false);setDrop("");}};document.addEventListener("pointerdown",listener);return()=>document.removeEventListener("pointerdown",listener);},[]);
 function toggle(){const next=!dark;setDark(next);localStorage.setItem("aw-theme",next?"dark":"light");document.documentElement.classList.toggle("dark",next);}
 return <><header ref={header} className={"nav-wrap"+(path==="/"?" home-nav":"")+(path==="/"&&!pastTop?" on-sky":"")} onKeyDown={e=>{if(e.key==="Escape"){setMenu(false);setDrop("");}}}>
 <nav className="nav-bar" aria-label="Main navigation"><Brand/><div className="desktop-nav">{nav.map(([title,href])=>href==="/services"||href==="/industries"?<div className="nav-drop" key={href}>
 <button aria-expanded={drop===href} className={path.startsWith(href)?"active":""} onClick={()=>setDrop(drop===href?"":href)}>{title}<ChevronDown size={13}/></button>
 {drop===href&&<div className="pop"><Link href={href}>Explore {title.toLowerCase()} <ArrowUpRight size={14}/></Link>{(href==="/services"?services:industries).map(s=><Link key={s.slug} href={href+"/"+s.slug}>{s.title}</Link>)}</div>}</div>:<Link aria-current={path===href?"page":undefined} href={href} key={href} className={path.startsWith(href)?"active":""}>{title}</Link>)}</div>
 <div className="nav-actions"><Link href="/search" aria-label="Search"><Search size={19}/></Link><button onClick={toggle} aria-label={dark?"Switch to light mode":"Switch to dark mode"}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button><Link className="nav-aio" href="/aio"><Sparkles size={17}/>Ask AIO</Link><Link onPointerMove={moveLight} className="button primary nav-cta lens" href="/free-demo">Free demo <ArrowUpRight size={16}/></Link><button className="menu-toggle" aria-expanded={menu} aria-label={menu?"Close navigation":"Open navigation"} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div></nav>
 {menu&&<nav className="mobile-nav" aria-label="Mobile navigation">{nav.map(([title,href])=><Link key={href} href={href}>{title}<ArrowUpRight size={17}/></Link>)}<Link href="/free-demo">Request free demo <ArrowUpRight size={17}/></Link><Link href="/brand">Brand assets <ArrowUpRight size={17}/></Link><Link href="/aio">Ask AIO <Sparkles size={17}/></Link></nav>}</header>
 {(path!=="/"||pastHero)&&!path.startsWith("/demos/")&&!["/aio","/brand","/free-demo","/track","/brief","/planner","/contact"].includes(path)&&<div className="mobile-cta"><Link onPointerMove={moveLight} className="button primary lens" href="/free-demo">Request free demo <ArrowUpRight size={17}/></Link></div>}</>;
}
function Footer(){return <footer className="footer"><div className="wrap footer-grid"><div><Brand/><p>{site.tagline}</p><a href="https://auronixcommerce.com">A division of Auronix Commerce LLC <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></a></div><div><b>Explore</b>{nav.map(([title,href])=><Link key={href} href={href}>{title}</Link>)}</div><div><b>Get started</b><Link href="/free-demo">Request a free demo</Link><Link href="/planner">Website planner</Link><Link href="/track">Track a request</Link><Link href="/pricing">Pricing & scope</Link></div><div><b>Contact</b><a href={"mailto:"+site.email}>{site.email}</a><Link href="/brand">Logo &amp; brand assets</Link><Link href="/contact">Contact form</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></div><div className="wrap footer-bottom">© {new Date().getUTCFullYear()} {site.parent}.</div></footer>;}
export function Reveal({children,className=""}:{children:React.ReactNode;className?:string}){const reduced=useReducedMotion();return <motion.div className={className} initial={reduced?false:{opacity:.3,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.52,ease:[.2,.75,.2,1]}}>{children}</motion.div>;}

