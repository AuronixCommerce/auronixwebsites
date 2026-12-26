"use client";
import {useState} from "react";
import {ArrowUpRight,Monitor,Smartphone,ShoppingBag,ArrowLeftRight} from "lucide-react";
import type {Industry} from "@/lib/content";

const offers=[
 ["Charred roots, whipped ricotta and hazelnut oil.","Slow-cooked beef, potato purée and red wine jus.","Bittersweet chocolate, sea salt and almond praline."],
 ["Our house blend with notes of cocoa and hazelnut.","A double shot with lightly steamed oat milk.","A rotating single origin brewed by hand."],
 ["A personalised consultation, cut and blow-dry.","Discuss tone, colour history and ongoing care.","A cleansing scalp massage and conditioning ritual."],
 ["Hand-thrown stoneware with a satin glaze.","Washed linen with reinforced handles.","Oiled oak for serving bread or cheese."],
 ["Define your priorities and build an actionable plan.","Map everyday work and find the bottlenecks.","Identify new markets and test opportunities."]
];
const titles=["From our kitchen","At the coffee bar","Treatments","The collection","Our expertise"];
const times=["Dinner · Tuesday–Sunday, 5–10 pm","Open daily · 8 am–4 pm","By appointment · Tuesday–Saturday","Independent home goods","Consultations · By appointment"];
const tags=["Seasonal dining","Specialty coffee","Hair atelier","Objects & interiors","Strategy consulting"];

export function Photo({index,className=""}:{index:number;className?:string}){return <div aria-hidden="true" className={"photo photo-"+index+" "+className}/>;}

export function DemoCanvas({item,interactive=false}:{item:Industry;interactive?:boolean}){
 const [bag,setBag]=useState<string[]>([]),[inquiry,setInquiry]=useState(false),[previewed,setPreviewed]=useState(false);
 const n=item.index,shop=n===3;
 function visit(id:string){requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:"center"}));}
 function act(){if(shop)visit("demo-menu");else{setInquiry(true);setPreviewed(false);visit("demo-inquiry");}}
 return <div className={"demo demo-"+n}>
  <div className="demo-bar"><b>{item.brand}</b><span>{tags[n]}</span>{interactive&&shop&&<button className="row" disabled={!bag.length} onClick={()=>visit("demo-bag")} aria-label="View demo bag"><ShoppingBag size={14}/>{bag.length}</button>}</div>
  <div className="demo-hero"><div>
    <small>{item.description}</small><h2>{item.line}</h2>
    {interactive?<button onClick={act}>{item.action}<ArrowUpRight size={15}/></button>:<span className="demo-fake-button">{item.action}<ArrowUpRight size={13}/></span>}
  </div><Photo index={n}/></div>
  <div className="demo-menu" id={interactive?"demo-menu":undefined}><h3>{titles[n]}</h3>
   {item.products.map((product,i)=><div className="row spread" key={product}>
    <div><b>{product}</b>{interactive&&<p>{offers[n][i]}</p>}</div>
    {interactive&&shop&&<button aria-label={"Add "+product} onClick={()=>setBag(v=>[...v,product])}>Add to bag</button>}
   </div>)}
  </div>
  {interactive&&shop&&bag.length>0&&<section id="demo-bag" className="demo-inquiry"><h3 aria-live="polite">Demo shopping bag ({bag.length})</h3>{bag.map((p,i)=><div className="row spread" key={i}>{p}<button onClick={()=>setBag(v=>v.filter((_,n)=>n!==i))}>Remove</button></div>)}<p>No order or payment is processed.</p></section>}
  {interactive&&inquiry&&<form id="demo-inquiry" className="demo-inquiry" onSubmit={event=>{event.preventDefault();setPreviewed(true);}} onChange={()=>setPreviewed(false)}>
   <h3>{item.action}</h3><p>Fictional demo. Use sample details only.</p>
   <label>Name<input required placeholder="Demo visitor"/></label>
   <label>Email<input type="email" required placeholder="demo@example.com"/></label>
   {n!==1&&<label>Preferred date and time<input type="datetime-local" required/></label>}
   {n===0&&<label>Guests<input type="number" min={1} max={12} defaultValue={2} required/></label>}
   {(n===2||n===4)&&<label>Service<select>{item.products.map(p=><option key={p}>{p}</option>)}</select></label>}
   <label>Message<textarea required={n===1}/></label>
   <button>Preview inquiry</button>{previewed&&<p role="status">Demo only. No inquiry was sent or stored.</p>}
  </form>}
  <div className="demo-foot"><b>{item.brand}</b><span>{times[n]}{interactive&&n===1&&<><br/>6 Folio Lane · hello@folio.example</>}</span></div>
 </div>;
}

export function Frame({item,mobile=false,interactive=false}:{item:Industry;mobile?:boolean;interactive?:boolean}){return <div className={"frame "+(mobile?"phone-frame":"")}><div className="frame-bar" aria-hidden="true"><i/><i/><i/><span>{item.brand}</span></div><DemoCanvas item={item} interactive={interactive}/></div>;}
export function DemoViewer({item}:{item:Industry}){const [mobile,setMobile]=useState(false);return <div className="demo-viewer"><div className="row spread viewer-controls"><div><b>{item.brand}</b><p>Fictional website demonstration</p></div><div className="switch"><button aria-pressed={!mobile} onClick={()=>setMobile(false)}><Monitor size={16}/> Desktop</button><button aria-pressed={mobile} onClick={()=>setMobile(true)}><Smartphone size={16}/> Mobile</button></div></div><Frame item={item} mobile={mobile} interactive/></div>;}

export function Compare({item}:{item:Industry}){
 const [value,setValue]=useState(43);
 return <div className="comparison"><div className="compare-stage">
  <div className="compare-before"><strong>WELCOME TO MAISON VALE RESTAURANT</strong><p>Home | Menu | Contact</p><Photo index={0}/><h3>Our restaurant</h3><p>Call us for more information.</p></div>
  <div className="compare-after" style={{clipPath:"inset(0 0 0 "+value+"%)"}}><DemoCanvas item={item}/></div>
  <div className="compare-line" style={{left:value+"%"}}><span><ArrowLeftRight size={21}/></span></div>
  <span className="compare-left">Before</span><span className="compare-right">After</span>
  <input aria-label="Compare before and after" type="range" min="0" max="100" value={value} onChange={e=>setValue(+e.target.value)}/>
 </div><p>Drag the divider to compare the designs · Fictional restaurant concept</p></div>;
}
