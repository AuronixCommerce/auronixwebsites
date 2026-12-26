import Link from "next/link";
import {ArrowUpRight,ArrowRight} from "lucide-react";
export function PageHero({eyebrow,title,description,children}:{eyebrow:string;title:string;description:string;children?:React.ReactNode}){return <section className="wrap page-hero"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p>{children&&<div className="actions">{children}</div>}</section>;}
export function CTA(){return <section className="conversion"><div className="wrap conversion-grid"><div><span className="eyebrow">YOUR HOMEPAGE CONCEPT</span><h2>See your new website<br/>before paying a penny.</h2><p>See a personalised homepage design before deciding whether to commission the complete website.</p></div><div className="actions"><Link href="/free-demo" className="button primary">Request free demo <ArrowUpRight size={18}/></Link><Link href="/aio" className="button light-outline">Talk to AIO <ArrowRight size={18}/></Link></div></div></section>;}

