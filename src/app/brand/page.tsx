import type {Metadata} from "next";
import {Download} from "lucide-react";
export const metadata:Metadata={title:"Logo & brand assets",alternates:{canonical:"/brand"}};

const variants=[
 ["logo","Primary logo","For white or light backgrounds."],
 ["logo-white","White logo","For dark backgrounds and photography."],
 ["logo-ink","Single colour","For single-ink printing."],
 ["icon","App icon","For small square spaces and avatars."],
 ["mark","AW monogram","For layouts that already name Auronix Websites."],
];

function Files({name,label}:{name:string;label:string}){
 return <div className="file-actions">{(name==="mark"?["svg"]:["svg","png"]).map(ext=>
   <a key={ext} aria-label={"Download "+label+" "+ext.toUpperCase()} className="button outline" href={"/branding/"+name+"."+ext} download={"Auronix-Websites-"+name+"."+ext}>{ext.toUpperCase()} <Download size={16}/></a>)}</div>;
}
export default function BrandPage(){
 return <div className="wrap identity">
   <div className="page-hero"><span className="eyebrow">Auronix Websites</span><h1>Logo &amp; brand assets.</h1><p>Use the SVG for web and print, or choose a PNG for presentations and social posts.</p></div>
   <div className="identity-grid">{variants.map(([name,label,caption])=><article key={name}>
     <div className={"swatch swatch-"+name}><img alt={"Auronix Websites "+label} src={"/branding/"+name+".svg"}/></div>
     <div className="kit-row"><div><h2>{label}</h2><p>{caption}</p></div><Files name={name} label={label}/></div>
   </article>)}</div>
   <h2>Colour palette</h2><div className="colours">{[["Cobalt","#3156D9"],["Ink","#111827"],["Porcelain","#F8F7F4"],["Slate","#64748B"],["Midnight","#10151F"]].map(([name,hex])=><div key={hex}><div style={{background:hex}}/><b>{name}</b> <code>{hex}</code></div>)}</div>
 </div>;
}
