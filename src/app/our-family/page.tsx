import type {Metadata} from "next";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {FamilyNumbers} from "@/components/family";
import {Reveal} from "@/components/site";
import {CTA} from "@/components/ui";

export const metadata:Metadata={title:"Our family",description:"Meet the studios, brands and digital products behind Auronix Commerce LLC.",alternates:{canonical:"/our-family"}};
const family=[
 ["Auronix Commerce","Our parent company","Our Florida-based parent company buys products wholesale and sells them online through AuronixDirect.","https://auronixcommerce.com","commerce"],
 ["Auronix Websites","Web design","We turn your business goals into a personalised homepage concept, then build the site around the direction you approve.","/work","alps"],
 ["Clipmoss Studio","Video production","Send product footage and get short vertical edits for Reels, TikTok and YouTube Shorts.","https://clipmoss.auronixcommerce.com","photo-1"],
 ["Snuzeiiii","Search","Search the web, explore related questions and follow the sources behind AI-assisted answers.","https://snuzeiiii.auronixcommerce.com","moss"],
 ["Auronix Intelligence","AI assistant","Ask AIO about website features, plan your pages or turn an early idea into a project brief.","/aio","dunes"],
 ["Kesar Lane","Retail","Browse practical tools and everyday accessories for the car and home in our online shop.","/work/kesar-lane","kesar"]
];
export default function Family(){return <>
 <section className="wrap family-lead"><Reveal><span className="eyebrow">Auronix Commerce LLC</span><h1>Our <em>family.</em></h1></Reveal><p>We’re the web design team at Auronix Commerce. Meet the studios, brands and digital products we work alongside.</p></section>
 <FamilyNumbers/>
 <section className="wrap section" aria-label="Auronix brands and products"><div className="family-index">
 {family.map(([title,category,description,url,image])=><Reveal key={title}><Link href={url} className="family-unit"><div className="family-photo"><span style={{backgroundImage:"url(/branding/"+image+".webp)"}}/></div><div><small>{category}</small><h2>{title}</h2><p>{description}</p></div><ArrowUpRight size={24}/></Link></Reveal>)}
 </div></section><CTA/></>}