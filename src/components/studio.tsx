"use client";
import {moveLight} from "./lens";
import {useRef,useState} from "react";
import Link from "next/link";
import {ShoppingBag,Menu,ArrowDown,ArrowRight,ArrowUpRight,ArrowLeft,MousePointer2,Monitor,Smartphone,Type,RotateCcw} from "lucide-react";
import {industries} from "@/lib/content";
import {Frame} from "./demos";

const scenes = ["alps","dunes","moss"] as const;
const sceneTitles = ["Alpine blue","Desert sunset","Moss valley"];
const styles = ["Editorial","Modern","Classic"];

function WindowTrio(){
 const [center,setCenter]=useState(1);
 const start=useRef<{x:number;y:number}|null>(null);
 function swipe(x:number,y:number){
  const from=start.current;start.current=null;
  if(!from||Math.abs(x-from.x)<38||Math.abs(y-from.y)>Math.abs(x-from.x))return;
  setCenter(i=>(i+(x<from.x?1:2))%3);
 }
 return <div className="windows" role="group" aria-label="Fictional site previews"
  onTouchStart={e=>{const t=e.touches[0];start.current={x:t.clientX,y:t.clientY};}}
  onTouchEnd={e=>swipe(e.changedTouches[0].clientX,e.changedTouches[0].clientY)}>

  {[1,3,2].map((i,pos)=>{
   const item=industries[i];
   return <Link key={i} href={"/demos/"+item.slug} aria-label={"Open "+item.brand+" demo"} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setCenter(pos);}}
    className={"window window-"+i+" slot-"+((pos-center+4)%3)}>
    <div className="mini-site" aria-hidden="true">
     <div className="mini-nav"><b>{["","Folio","Serein","FORMA"][i]}</b><span>{["","Coffee","Treatments","Collection"][i]}</span><span>About</span>{i===3?<ShoppingBag/>:<Menu/>}</div>
     <div className="mini-copy"><small>{["","SPECIALTY COFFEE","HAIR ATELIER","THE HOME COLLECTION"][i]}</small>
     <strong>{["","Slow mornings.","Soft by nature.","Objects for living."][i]}</strong>
     <span>{["","View menu","Book a visit","Shop collection"][i]}<ArrowUpRight/></span></div>
     
    </div>
   </Link>;
  })}
 </div>;
}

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
     <div className="studio-kicker"><i/> Web design &amp; development</div>
     <div className="studio-head">
       <h1 key={type}><span>Your business deserves</span>{" "}<span>a <em>better website.</em></span></h1>
       <span className="cursor-tag design-tag" aria-hidden="true"><MousePointer2/><b>Design</b></span>
       <span className="cursor-tag dev-tag" aria-hidden="true"><MousePointer2/><b>Development</b></span>
     </div>
     <p>We design and build custom websites. See a homepage concept for your business before you spend a penny.</p>
     <div className="actions">
       <Link href="/free-demo" onPointerMove={moveLight} className="button white-button lens">Request free demo <ArrowUpRight size={18}/></Link>
       <Link href="#showcase" className="button see-work">Explore our work <ArrowDown size={17}/></Link>
     </div>
   </div>
   <WindowTrio/>
   <div className="canvas-base">
    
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
 const [name,setName]=useState("");
 const [direction,setDirection]=useState(0);
 const item=industries[index];
 const chosen=["Original","Classic","Bold"][direction];
 function transfer(){
   const design="Inspired by "+item.brand+" · "+chosen+" typography";
   sessionStorage.setItem("aw-transfer",JSON.stringify({industry:item.title,design,...(name.trim()?{business:name.trim()}:{})}));
 }
 return <section id="showcase" className="wrap section showroom">
   <div className="section-heading">
    <div><span className="eyebrow">Design playground</span><h2>Make it <em>yours.</em></h2></div>
    <div className="sample-arrows row">
      <span>0{index+1} / 05</span>
      <button aria-label="Previous concept" onClick={()=>setIndex((index+industries.length-1)%industries.length)}><ArrowLeft/></button>
      <button aria-label="Next concept" onClick={()=>setIndex((index+1)%industries.length)}><ArrowRight/></button>
    </div>
   </div>
   <div className="lab"><aside>
   <label>Business name<input placeholder={item.brand} value={name} maxLength={40} autoComplete="off" onChange={e=>setName(e.target.value)}/></label>
   <b>Industry</b><div className="sample-tabs" role="group" aria-label="Website concept">
     {industries.map(({title,slug},i)=><button aria-pressed={i===index} key={slug} onClick={()=>setIndex(i)}>{title}</button>)}
   </div>
   <b>Typography</b><div className="directions">{["Original","Classic","Bold"].map((t,i)=><button key={t} aria-pressed={direction===i} onClick={()=>setDirection(i)}><span>Aa</span>{t}</button>)}</div>
    <Link className="button primary" onClick={transfer} href="/free-demo">Use this direction <ArrowUpRight size={16}/></Link>
    <p>Start a free demo request with these choices. You can edit everything before sending.</p>
   </aside><div className="lab-display">
   <div className={"show-stage photo-"+index+" face-"+direction} key={index}>
    <div className="switch"><button aria-label="Desktop preview" aria-pressed={!phone} onClick={()=>setPhone(false)}><Monitor size={18}/></button>
    <button aria-label="Phone preview" aria-pressed={phone} onClick={()=>setPhone(true)}><Smartphone size={18}/></button></div>
    <Link href={"/demos/"+item.slug} className={"sample-frame"+(phone?" vertical":"")} aria-label={"Try "+item.brand}><Frame item={{...item,brand:name.trim()||item.brand}} mobile={phone}/></Link>
   </div>
   <div className="row spread sample-caption" aria-live="polite"><div><h3>{name.trim()||item.brand}</h3><p>{item.title} · Sample design</p></div><Link href={"/demos/"+item.slug} className="button outline">View live demo <ArrowUpRight size={17}/></Link></div>
 </div></div>
 </section>;
}
