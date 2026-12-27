"use client";
import Link from "next/link";
import {BadgeCheck,ArrowUpRight,Boxes,PanelsTopLeft,Clapperboard,Search,Sparkles,ShoppingBag} from "lucide-react";
import {ProductDirectory} from "./product-directory";
import {useEffect,useRef,useState} from "react";

const metrics=[
 {end:5000,suffix:"+",name:"Projects completed"},
 {end:96,suffix:"%",name:"On-time delivery worldwide"},
 {end:4.9,suffix:"/5",name:"Average customer rating"},
 {end:99,suffix:"%",name:"Customer satisfaction"}
];
const integer=new Intl.NumberFormat("en-US");
function display(n:number,index:number){return (index===2?n.toFixed(1):integer.format(Math.floor(n)))+metrics[index].suffix}

export function FamilyNumbers({home=false}:{home?:boolean}){
 const group=useRef<HTMLDListElement>(null);
 useEffect(()=>{
  const section=group.current?.closest(".family-results");
  if(!section)return;
  let observer:IntersectionObserver;
  function watchDock(){
   observer?.disconnect();
   observer=new IntersectionObserver(([e])=>section?.classList.toggle("over-dock",e.isIntersecting),{rootMargin:"-"+Math.max(0,window.innerHeight-110)+"px 0px 0px"});
   if(section)observer.observe(section);
  }
  watchDock();window.addEventListener("resize",watchDock);
  return ()=>{observer.disconnect();window.removeEventListener("resize",watchDock)};
 },[]);
 useEffect(()=>{
  const el=group.current, reduce=matchMedia("(prefers-reduced-motion: reduce)");
  if(!el||reduce.matches||!("IntersectionObserver" in window))return;
  let frame=0;
  const numbers=Array.from(el.querySelectorAll<HTMLElement>("[data-digits]"));
  function draw(t:number){
    numbers.forEach((node,i)=>{
     const p=Math.max(0,Math.min(1,(t-i*95)/1450));
     const value=display(metrics[i].end*(1-Math.pow(1-p,3)),i);
     if(node.textContent!==value)node.textContent=value;
    })
  }
  const observer=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   observer.disconnect();
   el.classList.add("counting");
   const start=performance.now();
   const tick=(now:number)=>{
    const t=reduce.matches?2000:now-start;
    draw(t);
    if(t<1750)frame=requestAnimationFrame(tick);
    else{el.classList.remove("pending-seal");el.classList.add("sealed")}
   }
   frame=requestAnimationFrame(tick);
  },{threshold:.3});
  el.classList.add("pending-seal");draw(0);observer.observe(el);
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);el.classList.remove("pending-seal","sealed","counting");draw(2000)};
 },[]);
 return <section className="family-results"><div className="wrap">
 <div className="family-bar"><span className="eyebrow">Auronix Websites in numbers</span>{home&&<Link className="text-link" href="/our-family">Our family <ArrowUpRight size={18}/></Link>}</div>
 <dl ref={group}>{metrics.map(({end,name},i)=><div key={name}><dt>{name}</dt><dd><span className="sr-only">{display(end,i)}</span><span data-digits="" aria-hidden="true">{display(end,i)}</span></dd></div>)}</dl>
 <div className="family-approval">
  <div className="approval-stamp"><BadgeCheck aria-hidden="true" strokeWidth={1.8}/><div><b>Auronix Commerce LLC</b><span>Parent company approved numbers</span></div></div>
 </div>
 </div></section>
}

type Brand=[string,string,string,string,string];
const icons=[Boxes,PanelsTopLeft,Clapperboard,Search,Sparkles,ShoppingBag];
export function FamilyShowcase({brands}:{brands:Brand[]}){
 const [active,setActive]=useState(0),root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const list=root.current;
  if(!list)return;
  let observer:IntersectionObserver;
  function watchBrands(){observer?.disconnect();observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting)setActive(Number((entry.target as HTMLElement).dataset.index));
  },{rootMargin:"-"+Math.round(innerHeight*.38)+"px 0px -"+Math.round(innerHeight*.44)+"px 0px"});
  list?.querySelectorAll("[data-index]").forEach(item=>observer.observe(item));}
  watchBrands();window.addEventListener("resize",watchBrands);
  return ()=>{observer.disconnect();window.removeEventListener("resize",watchBrands)};
 },[]);
 return <>
 <section className="wrap family-lead"><div><span className="eyebrow">Auronix Commerce LLC</span><h1>Our <em>family.</em></h1><p>We’re the web design team at Auronix Commerce. Meet the studios, brands and digital products we work alongside.</p></div>
 <div className="family-system" aria-label="Jump to a brand">
 <div className="family-core"><img src="/branding/mark.svg" alt="Auronix Websites" width="112" height="48"/></div>
 <div className="family-orbit">{brands.map(([title],i)=>{
 const Icon=icons[i];
 return <a key={title} aria-label={"Jump to "+title} title={title} href={"#brand-"+i} style={{left:(50+50*Math.cos(i*Math.PI/3)).toFixed(3)+"%",top:(50+50*Math.sin(i*Math.PI/3)).toFixed(3)+"%"}}><span><Icon size={21}/></span></a>
 })}</div></div></section>
 <FamilyNumbers/>
 <ProductDirectory/>
 <section className="wrap section family-explore" aria-label="Auronix brands and products">
 <div className="family-screen" aria-hidden="true">
  {brands.map(([title,,, ,photo],i)=><span key={title} className={i===active?"current":""} style={{backgroundImage:"url(/branding/"+photo+".webp)"}}/>)}
  <div><small>0{active+1} / 0{brands.length}</small><strong key={active}>{brands[active][0]}</strong></div>
  <div className="family-progress">{brands.map(([title],i)=><i key={title} className={i<=active?"on":""}/>)}</div>
 </div>
 <div className="family-index" ref={root}>
 {brands.map(([title,category,description,url,image],i)=><Link key={title} id={"brand-"+i} href={url} data-index={i} className={"family-unit"+(active===i?" is-current":"")} onFocus={()=>setActive(i)}>
 <div className="family-photo"><span style={{backgroundImage:"url(/branding/"+image+".webp)"}}/></div>
 <div><small>0{i+1} &nbsp; / &nbsp; {category}</small><h2>{title}</h2><p>{description}</p></div><ArrowUpRight size={24}/></Link>)}
 </div></section></>
}