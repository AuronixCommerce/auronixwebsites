import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {Reveal} from "./site";

const metrics=[["5,000+","Projects completed"],["96%","On-time delivery worldwide"],["4.9/5","Average customer rating"],["99%","Customer satisfaction"]];
export function FamilyNumbers({home=false}:{home?:boolean}){
 return <section className="family-results"><Reveal className="wrap">
 <div className="family-bar"><span className="eyebrow">Auronix Websites in numbers</span>{home&&<Link className="text-link" href="/our-family">Our family <ArrowUpRight size={18}/></Link>}</div>
 <dl>{metrics.map(([value,name])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
 </Reveal></section>
}