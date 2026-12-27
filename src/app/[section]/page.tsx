import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {Plus,ArrowUpRight} from "lucide-react";
import {CTA,PageHero} from "@/components/ui";
import {ProductDirectory} from "@/components/product-directory";
import {DemoViewer,Frame,Photo} from "@/components/demos";
import {Chat} from "@/components/chat";
import {ContactForm,ProjectForm,TrackForm} from "@/components/forms";
import {configured} from "@/lib/store";
import {WebsiteSearch} from "@/components/search";
import {faqs,industries,projects,services,site} from "@/lib/content";
const info:Record<string,[string,string,string]> = {
 services:["Services","What can we build for you?","From a first website to a custom online store, explore what goes into each build."],
 work:["Our work","Built at Auronix.","Our in-house projects span commerce, search and video. Explore a project or try one of our interactive website concepts."],
 industries:["Industries","A website shaped around your business.","Explore five industries and the website features that matter to each."],
 demos:["Live demos","Explore our live demos.","Try five fictional business websites or explore the real products and tools built by Auronix."],
 "free-demo":["Free homepage concept","See a design for your business.","Tell us what your business needs. We’ll review your request for a personalised homepage concept."],
 planner:["Website planner","Plan your next website.","Build a structured website plan you can edit, download or turn into a demo request."],
 brief:["Project brief","Edit your project brief.","Review your requirements before sharing them with our team."],
 pricing:["Pricing & scope","A custom quotation for your project.","Pricing depends on the scope, functionality and ongoing services agreed with you."],
 about:["About","Design with business in mind.","Auronix Websites is the web design and development division of Auronix Commerce LLC."],
 contact:["Contact","Tell us what you’re working on.","Ask about a project, an existing website or an Auronix Websites service."],
 aio:["Auronix Intelligence","Plan with AIO.","Ask about website structure, features, requirements or the free concept."],
 search:["Search","Find what you need.","Search services, projects, demos and common questions."],
 track:["Request tracking","Check your request status.","Open your private tracking link or enter the token from your confirmation."],
 privacy:["Privacy","Privacy notice.","How Auronix Websites handles project inquiries and related information."],
 terms:["Terms","Website and service terms.","What to expect when requesting a free concept or commissioning a paid project."],
};
export const dynamicParams=false;
export function generateStaticParams(){return Object.keys(info).map(section=>({section}));}
export async function generateMetadata({params}:{params:Promise<{section:string}>}):Promise<Metadata>{const {section}=await params;return {title:info[section]?.[0],alternates:{canonical:"/"+section},robots:section==="track"?{index:false,follow:false}:undefined};}
export default async function PublicSection({params}:{params:Promise<{section:string}>}){
 const {section}=await params;const data=info[section];if(!data)notFound();
 const emailOnly=!configured()||(process.env.TRACK_TOKEN_SECRET?.length??0)<32;
 const hero=<PageHero eyebrow={data[0]} title={data[1]} description={section==="free-demo"&&emailOnly?"Tell us about your business, then send your brief by email for a free homepage concept. No commitment required.":data[2]}/>;
 if(section==="aio")return <><h1 className="sr-only">Auronix Intelligence</h1><Chat/></>;
 if(section==="search")return <>{hero}<WebsiteSearch/></>;
 if(section==="free-demo"||section==="planner"||section==="brief")return <>{hero}<ProjectForm emailOnly={section==="free-demo"&&emailOnly} mode={section==="free-demo"?"intake":section}/></>;
 if(section==="contact")return <>{hero}<div className="wrap contact-email"><a className="text-link" href={"mailto:"+site.email}>{site.email} <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></a></div>{configured()?<ContactForm/>:<div className="wrap contact-email"><a className="button primary" href={"mailto:"+site.email+"?subject=Website%20inquiry"}>Write an email <ArrowUpRight size={17}/></a></div>}</>;
 if(section==="track")return <>{hero}<TrackForm/></>;
 if(section==="services")return <>{hero}<section className="wrap section columns"><Photo index={5}/><div className="service-list">{services.map(s=><Link key={s.slug} href={"/services/"+s.slug}><div><h3>{s.title}</h3><p>{s.description}</p></div><ArrowUpRight size={18}/></Link>)}</div></section><CTA/></>;
 if(section==="work")return <><PageHero eyebrow={data[0]} title={data[1]} description={data[2]}><Link className="button primary" href="/demos">Try the demos <ArrowUpRight size={17}/></Link></PageHero><section className="wrap section work-grid">{projects.map((p,i)=><Link className="work-card" key={p.slug} href={"/work/"+p.slug}><div className={"work-art artwork-"+i}><span>{p.category}</span><strong>{p.title}</strong></div><div className="row spread"><div><h3>{p.title}</h3><p>Internal project</p></div><ArrowUpRight size={18}/></div></Link>)}</section><CTA/></>;
 if(section==="industries")return <>{hero}<section className="wrap section work-grid">{industries.map(i=><Link className="work-card" key={i.slug} href={"/industries/"+i.slug}><Photo index={i.index}/><div className="row spread"><div><h3>{i.title}</h3><p>{i.description}</p></div><ArrowUpRight size={18}/></div></Link>)}</section><CTA/></>;
 if(section==="demos")return <>{hero}<ProductDirectory demos/><section id="industry-demos" className="wrap section"><span className="eyebrow">Interactive concepts</span><h2>Five fictional businesses.</h2><p>Try a booking, browse a menu or build a shopping bag. No real orders or reservations are sent.</p><div className="work-grid">{industries.map(i=><article className="demo-card" key={i.slug}><Link href={"/demos/"+i.slug} aria-label={"Open "+i.brand}><Frame item={i}/></Link><h3>{i.brand}</h3><p>{i.title} · Fictional demo</p><Link className="text-link" href={"/demos/"+i.slug}>View live demo <ArrowUpRight size={18}/></Link></article>)}</div></section><CTA/></>;
 if(section==="pricing")return <>{hero}<section className="wrap section work-grid">{[["Free homepage concept","Review a homepage design before deciding whether to proceed."],["Paid development","An agreed quotation outlines features, milestones, payment terms and revision allowances."],["Hosting & domains","We agree ownership, hosting, renewals and handover before development."],["Maintenance","Ongoing support and additional functionality are scoped and quoted separately."]].map(([t,p])=><article className="surface" key={t}><h2>{t}</h2><p>{p}</p></article>)}</section><section className="wrap section narrow">{faqs.map(([q,a])=><details key={q}><summary>{q}<span><Plus size={19}/></span></summary><p>{a}</p></details>)}</section><CTA/></>;
 if(section==="about")return <>{hero}<section className="wrap section columns"><Photo index={5}/><div><h2>Clear design and straightforward delivery.</h2><p>We help small and medium-sized businesses present their services, products and work on the web, with an agreed scope and a clear way to give feedback.</p><a className="text-link" href="https://auronixcommerce.com">Visit Auronix Commerce <ArrowUpRight size={18}/></a></div></section><CTA/></>;
 return <>{hero}<article className="wrap section narrow legal">{section==="privacy"?<><h2>Project and contact information</h2><p>We use the details you submit to respond to your inquiry, prepare your design concept, and manage any work you commission.</p><h2>AIO and saved drafts</h2><p>Chat messages are processed through the configured Auronix Intelligence service. Saved drafts and conversation history are stored in your browser. Avoid entering sensitive information in chat.</p><h2>Tracking and access</h2><p>Private tracking and preview links provide access to their respective records. Keep these links private.</p><h2>Data requests</h2><p>Contact {site.email} to ask about access, correction or deletion. This draft notice requires review before commercial publication.</p></>:<><h2>Homepage concept</h2><p>A demo request asks for an individual homepage concept. Requesting a concept does not commit you to a paid project.</p><h2>Commercial projects</h2><p>Development, dates, payment, revisions, hosting, maintenance and ownership are subject to the agreed quotation.</p><h2>Demos and AI</h2><p>Demo sites use fictional businesses. AIO can help with planning and may be inaccurate. Contact {site.email} for confirmed scope and policies.</p><p>These draft terms require review before commercial publication.</p></>}</article></>;
}
