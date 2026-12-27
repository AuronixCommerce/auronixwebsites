"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowDown, ArrowUpRight, Code2, Sparkles, MessagesSquare, Film, Search, Store, Library, Globe2, FileText, CalendarDays, Boxes, Handshake, BookOpen, Activity, Command, Palette, ClipboardList, LifeBuoy, LayoutGrid, History, Route, BriefcaseBusiness, ShoppingBag, ShieldCheck} from "lucide-react";
const commerce="https://www.auronixcommerce.com";
type Item=[string,string,string,typeof Code2];
const categories:{title:string;items:Item[]}[]=[
 {title:"AI & search",items:[
  ["AIO for Developers","Explore the API, documentation and developer tools.",commerce+"/aio/developers",Code2],
  ["AIO Chat","Open the full Auronix Intelligence conversation workspace.",commerce+"/aio/chat",MessagesSquare],
  ["Snuzeiiii","Run a web search and explore the sources.","https://snuzeiiii.auronixcommerce.com",Search],
  ["AIO 3","Explore the model and its access options.",commerce+"/aio/3",Sparkles],
  ["Auronix Intelligence","Meet the assistant and discover what it can do.",commerce+"/aio",Command],
 ]},
 {title:"Developers",items:[
  ["API playground","Try a text request in the developer playground.",commerce+"/aio/developers#live-playground",Command],
  ["Developer console","Sign in to apply for access or manage API keys.",commerce+"/aio/developers/console",Code2],
  ["API reference","Inspect request formats and examples.",commerce+"/aio/developers#api-reference",BookOpen],
  ["Models and pricing","Compare the available API plans.",commerce+"/aio/developers#models",Boxes],
  ["Model cards","Read technical specifications.",commerce+"/aio/developers#technical-specs",ClipboardList],
  ["API changelog","See what’s changed for developers.",commerce+"/aio/developers/changelog",History],
  ["Developer terms","Review API access and payment terms.",commerce+"/aio/developers/terms",FileText],
 ]},
 {title:"Web & studio",items:[
  ["Auronix Websites","Explore web design and development services.","/services",Globe2],
  ["Clipmoss Studio","Watch the short-form video showreel.","https://clipmoss.auronixcommerce.com",Film],
  ["Website planner","Choose pages, features and a design direction.","/planner",LayoutGrid],
  ["AIO for websites","Plan a homepage with the website assistant.","/aio",Sparkles],
  ["Project brief","Edit your requirements and download a copy.","/brief",ClipboardList],
  ["Our work","Browse the internal project portfolio.","/work",BriefcaseBusiness],
  ["Brand assets","Download Auronix Websites logos and marks.","/brand",Palette],
  ["Industries","Explore designs for five business types.","/industries",Store],
  ["Request a concept","Prepare a free homepage demo request.","/free-demo",FileText],
  ["Track your request","Check progress with your private tracking link.","/track",Route]
 ]},
 {title:"Commerce",items:[
  ["Auronix Commerce","Visit the parent company.",commerce,Boxes],
  ["AuronixDirect","Find our Amazon US storefront.",commerce+"/amazon-store",ShoppingBag],
  ["Kesar Lane","Explore our retail storefront project.","/work/kesar-lane",Store],
  ["Seller access","Open the seller sign-in and application area.",commerce+"/seller",BriefcaseBusiness],
  ["Supplier applications","Start a wholesale partnership.",commerce+"/supplier",Handshake],
  ["Partner portal","Open the partner workspace.",commerce+"/partner-portal",BriefcaseBusiness],
  ["Supplier tracking","Check an existing supplier application.",commerce+"/supplier/track",Route],
  ["Partnership calls","Choose a time to discuss working together.",commerce+"/partnership-call",CalendarDays],
  ["Marketplace operations","Explore our approach to marketplace selling.",commerce+"/marketplace-expertise",Globe2]
 ]},
 {title:"Resources",items:[
  ["AIO One","Visit the farewell page for the first model.",commerce+"/aio/one/goodbye",BookOpen],
  ["What’s new","Follow product releases and improvements.",commerce+"/whats-new",History],
  ["Guide library","Find practical guides from Auronix.",commerce+"/guides",Library],
  ["Service status","Check the current availability of Auronix services.",commerce+"/status",Activity],
  ["Help center","Browse troubleshooting and support topics.",commerce+"/help",LifeBuoy],
  ["Support chat","Start a support conversation.",commerce+"/support/chat",MessagesSquare],
  ["Company verification","Review Auronix Commerce registration details.",commerce+"/company-verification",ShieldCheck],
  ["News and insights","Read the latest articles from Auronix.",commerce+"/blog",BookOpen],
  ["Careers","Explore career opportunities at Auronix.",commerce+"/careers",BriefcaseBusiness]
 ]}
];
const featured=[categories[0].items[0],categories[0].items[1],categories[0].items[2],categories[2].items[1],categories[2].items[2],categories[3].items[1]];
export function ProductDirectory({demos=false}:{demos?:boolean}){
 const [filter,setFilter]=useState("Featured");
 const items=filter==="Featured"?featured:filter==="All"?categories.flatMap(c=>c.items):categories.find(c=>c.title===filter)!.items;
 return <section className="wrap ax-products" aria-label="Auronix directory">
  <div className="ax-dir-heading"><div><span className="eyebrow">Live Auronix products</span><h2>Explore Auronix.</h2></div>
   {demos?<a href="#industry-demos" className="text-link">Skip to the five demos <ArrowDown size={18}/></a>:<Link href="/demos#industry-demos" className="text-link">Try the five demos <ArrowUpRight size={18}/></Link>}
  </div>
  <div className="ax-categories" role="group" aria-label="Filter Auronix products">
   {["Featured",...categories.map(c=>c.title),"All"].map(option=><button type="button" key={option} aria-pressed={option===filter} onClick={()=>setFilter(option)}>{option}</button>)}
  </div>
  <div className="ax-items" key={filter}>
   {items.map(([title,description,url,Icon])=><Link className="ax-item" key={url} href={url} prefetch={false}><span><Icon size={20} aria-hidden="true"/></span><div><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={17} aria-hidden="true"/></Link>)}
  </div>
  <p className="sr-only" role="status">{items.length} links shown</p>
 </section>
}