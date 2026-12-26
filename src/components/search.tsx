"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
import {faqs,industries,nav,projects,services} from "@/lib/content";
const index=[{title:"Logo & brand assets",url:"/brand",text:"Download the Auronix Websites logo in SVG and PNG formats."},...nav.map(([title,url])=>({title,url,text:"Website page"})),...services.map(s=>({title:s.title,url:"/services/"+s.slug,text:s.description})),...industries.flatMap(i=>[{title:i.title,url:"/industries/"+i.slug,text:i.description},{title:i.brand+" demo",url:"/demos/"+i.slug,text:i.title}]),...projects.map(p=>({title:p.title,url:"/work/"+p.slug,text:p.description})),...faqs.map(([title,text])=>({title,text,url:"/pricing"})),{title:"Free demo",url:"/free-demo",text:"Request a personalised homepage design concept"}];
export function WebsiteSearch(){const [query,setQuery]=useState("");const items=index.filter(i=>query.toLowerCase().trim().split(/\s+/).every(term=>(i.title+" "+i.text).toLowerCase().includes(term)));return <section className="wrap section search-results"><label>Search the website<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try Shopify, café or free demo"/></label><p role="status">{items.length} results</p><div className="service-list">{items.map((i,n)=><Link key={n} href={i.url}><div><h3>{i.title}</h3><p>{i.text}</p></div><ArrowUpRight size={17}/></Link>)}</div>{!items.length&&<p>Try a different search term or ask AIO.</p>}</section>;}

