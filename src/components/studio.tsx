"use client";
import {useRef,useState} from "react";
import Link from "next/link";
import {ArrowDown,ArrowRight,ArrowUpRight,ArrowLeft,MousePointer2,Monitor,Smartphone,Type,RotateCcw} from "lucide-react";
import {industries} from "@/lib/content";
import {Frame} from "./demos";

const scenes = ["alps","dunes","moss"] as const;
const sceneTitles = ["Alpine blue","Desert sunset","Moss valley"];
const styles = ["Editorial","Modern","Classic"];

export function StudioHero(){
 const [scene,setScene]=useState(0);
 const [type,setType]=useState(0);
 const hero=useRef<HTMLElement>(null);
 function move(x:number,y:number){
   const el=hero.current;
   if(!el||matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches)return;
   el.style.setProperty("--mx",x+"px");
   el.style.setProperty("--my",y+"px");
 }
 return <section ref={hero} className={"studio scene-"+scene+" type-"+type}
  onPointerMove={event=>{const box=event.currentTarget.getBoundingClientRect();move(((event.clientX-box.left)/box.width-.5)*32,((event.clientY-box.top)/box.height-.5)*24);}}
  onPointerLeave={()=>move(0,0)}>
   <div className="scenery" aria-hidden="true">{scenes.map((name,i)=><img
     key={name} alt="" fetchPriority={i===0?"high":"low"} src={"/branding/"+name+".webp"} className={scene===i?"visible":""}/>)}</div>
   <div className="studio-intro">
     <div className="studio-kicker"><i/> Web design &amp; development studio</div>
     <div className="studio-head">
       <h1 key={type}><span>Your business deserves</span>{" "}<span>a <em>better website.</em></span></h1>
       <span className="cursor-tag design-tag" aria-hidden="true"><MousePointer2/><b>Design</b></span>
       <span className="cursor-tag dev-tag" aria-hidden="true"><MousePointer2/><b>Development</b></span>
     </div>
     <p>We design and build custom websites for businesses. See your homepage concept for free before you commit.</p>
     <div className="actions">
       <Link href="/free-demo" className="button white-button">Request free demo <ArrowUpRight size={18}/></Link>
       <Link href="#showcase" className="button see-work">Explore our work <ArrowDown size={17}/></Link>
     </div>
   </div>
   <div className="canvas-base">
    <a href="#showcase" className="scroll-cue"><ArrowDown size={16}/> Scroll to explore</a>
    <div className="design-dock" role="group" aria-label="Customize this homepage">
     <span>Try a style</span>
     {scenes.map((name,i)=><button key={name} onClick={()=>setScene(i)} aria-label={sceneTitles[i]} aria-pressed={scene===i} title={sceneTitles[i]}><img src={"/branding/"+name+".webp"} alt=""/></button>)}
     <button className="type-button" title="Change typography" aria-label="Change typography" onClick={()=>setType((type+1)%styles.length)}><Type size={21}/></button>
     <button aria-label="Reset design" title="Reset design" onClick={()=>{setType(0);setScene(0);}}><RotateCcw size={17}/></button>
     <span aria-live="polite" className="sr-only">{sceneTitles[scene]}, {styles[type]} type</span>
    </div>
   </div>
 </section>;
}

export function Showcase(){
 const [index,setIndex]=useState(0);
 const [phone,setPhone]=useState(false);
 const item=industries[index];
 return <section id="showcase" className="wrap section showroom">
   <div className="section-heading">
    <div><span className="eyebrow">Interactive concepts</span><h2>Take a site for <em>a spin.</em></h2></div>
    <div className="sample-arrows row">
      <span>0{index+1} / 05</span>
      <button aria-label="Previous concept" onClick={()=>setIndex((index+industries.length-1)%industries.length)}><ArrowLeft/></button>
      <button aria-label="Next concept" onClick={()=>setIndex((index+1)%industries.length)}><ArrowRight/></button>
    </div>
   </div>
   <div className="sample-tabs" role="group" aria-label="Website concept">
     {industries.map(({title,slug},i)=><button aria-pressed={i===index} key={slug} onClick={()=>setIndex(i)}>{title}</button>)}
   </div>
   <div className={"show-stage photo-"+index} key={index}>
    <div className="switch"><button aria-label="Desktop preview" aria-pressed={!phone} onClick={()=>setPhone(false)}><Monitor size={18}/></button>
    <button aria-label="Phone preview" aria-pressed={phone} onClick={()=>setPhone(true)}><Smartphone size={18}/></button></div>
    <Link href={"/demos/"+item.slug} className={"sample-frame"+(phone?" vertical":"")} aria-label={"Try "+item.brand}><Frame item={item} mobile={phone}/></Link>
   </div>
   <div className="row spread sample-caption" aria-live="polite"><div><h3>{item.brand}</h3><p>{item.title} · Fictional concept</p></div><Link href={"/demos/"+item.slug} className="button primary">View live demo <ArrowUpRight size={17}/></Link></div>
 </section>;
}
