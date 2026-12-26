import {ArrowUpRight} from "lucide-react";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {PageHero} from "@/components/ui";
import {DemoViewer} from "@/components/demos";
import {PreviewFeedback} from "@/components/feedback";
import {industries} from "@/lib/content";
import {findPreview} from "@/lib/preview";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Private homepage preview",robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function Preview({params}:{params:Promise<{token:string}>}){
 const {token}=await params;const preview=await findPreview(token).catch(()=>null);if(!preview)notFound();
 const item=industries.find(i=>i.slug===preview.data.industry);if(!item)notFound();
 const link=typeof preview.data.url==="string"&&preview.data.url.startsWith("https://")?preview.data.url:"";
 return <><PageHero eyebrow="PRIVATE HOMEPAGE CONCEPT" title={String(preview.data.title)} description={String(preview.data.summary||"Review your homepage direction and tell us what you would like to change.")}>{link&&<a className="button primary" href={link} target="_blank" rel="noopener noreferrer">Open attached concept <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></a>}</PageHero><section className="wrap section"><DemoViewer item={{...item,brand:String(preview.data.title),description:String(preview.data.summary||item.description)}}/></section><PreviewFeedback token={token}/></>;
}
