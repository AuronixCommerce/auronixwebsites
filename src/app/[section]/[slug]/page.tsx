import {ArrowUpRight} from "lucide-react";
import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {CTA,PageHero} from "@/components/ui";
import {DemoViewer,Frame,Photo} from "@/components/demos";
import {industries,projects,services} from "@/lib/content";
export const dynamicParams=false;
export function generateStaticParams(){return [...services.map(i=>({section:"services",slug:i.slug})),...projects.map(i=>({section:"work",slug:i.slug})),...industries.flatMap(i=>[{section:"industries",slug:i.slug},{section:"demos",slug:i.slug}])];}
export async function generateMetadata({params}:{params:Promise<{section:string;slug:string}>}):Promise<Metadata>{const {section,slug}=await params;const list=section==="services"?services:section==="work"?projects:industries;return {title:list.find(i=>i.slug===slug)?.title,alternates:{canonical:"/"+section+"/"+slug}};}
export default async function Detail({params}:{params:Promise<{section:string;slug:string}>}){
 const {section,slug}=await params;
 if(section==="services"){const s=services.find(x=>x.slug===slug);if(!s)notFound();return <><PageHero eyebrow="SERVICE" title={s.title} description={s.description}><Link className="button primary" href="/free-demo">Request free demo <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></Link><Link className="button outline" href="/planner">Plan your project</Link></PageHero><section className="wrap section columns"><Photo index={5}/><div><h2>What we can build</h2><ul className="feature-list">{s.features.map(f=><li key={f}>{f}</li>)}</ul><p>We confirm exact deliverables in a project quotation.</p></div></section><CTA/></>;}
 if(section==="work"){const i=projects.findIndex(x=>x.slug===slug);const p=projects[i];if(!p)notFound();return <><PageHero eyebrow={"INTERNAL PROJECT / "+p.category} title={p.title} description={p.description}>{p.url&&<a className="button primary" href={p.url} target="_blank" rel="noreferrer">Visit project <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></a>}</PageHero><section className="wrap section"><div className={"work-art artwork-"+i}><span>{p.category}</span><strong>{p.title}</strong></div></section><CTA/></>;}
 const item=industries.find(x=>x.slug===slug);if(!item||!["industries","demos"].includes(section))notFound();
 if(section==="demos")return <><PageHero eyebrow="FICTIONAL LIVE DEMO" title={item.brand} description={item.description+" · Interface demonstration."}/><section className="wrap section"><DemoViewer item={item}/></section><CTA/></>;
 return <><PageHero eyebrow="INDUSTRY SOLUTIONS" title={"Websites for "+item.title.toLowerCase()} description={"Give customers a clear picture of what you offer and an easy way to take the next step."}><Link className="button primary" href={"/demos/"+item.slug}>View live demo <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></Link><Link className="button outline" href="/free-demo">Request your concept</Link></PageHero><section className="wrap section columns"><Frame item={item}/><div><h2>{item.brand}</h2><p>{item.description}. This fictional site shows how your content and inquiry process could work online.</p><ul className="feature-list">{item.products.map(p=><li key={p}>{p}</li>)}</ul></div></section><CTA/></>;
}
