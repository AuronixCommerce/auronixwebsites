import {ArrowUpRight} from "lucide-react";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {AdminChrome,AdminTools} from "@/components/admin";
import {currentAdmin} from "@/lib/auth";
import {overview,row} from "@/lib/admin-read";
import {idSchema,sectionKey,sections} from "@/lib/admin-model";
import {configured,db} from "@/lib/store";
export default async function SectionPage({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<{after?:string;status?:string}>}){
 const actor=await currentAdmin();if(!actor)redirect("/admin/login");
 const {section}=await params;if(!sectionKey(section))notFound();
 const {after,status}=await searchParams;
 if(section==="analytics"){
  const data=await overview().catch(()=>null);
  return <AdminChrome role={actor.role}><h1>Analytics</h1>{data?<><div className="metrics">{data.metrics.map(([label,value])=><div className="surface" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><h2>Acquisition</h2><ul className="feature-list">{data.sources.map(([s,n])=><li key={s}>{s} · {n}</li>)}</ul><h2>Recorded revenue by currency</h2><ul className="feature-list">{data.revenue.map(([c,n])=><li key={c}>{c} {(n/100).toFixed(2)}</li>)}</ul></>:<p>Analytics is awaiting a working Firestore connection.</p>}</AdminChrome>;
 }
 if(section==="aio")return <AdminChrome role={actor.role}><h1>AIO configuration</h1><dl className="review"><div><dt>Transport</dt><dd>{process.env.AIO_TRANSPORT||"developer"}</dd></div><div><dt>Developer key</dt><dd>{process.env.AIO_API_KEY?"Configured":"Configuration required"}</dd></div><div><dt>Public website SSE gateway</dt><dd>{process.env.AIO_PUBLIC_SSE_ENABLED==="true"?"Enabled":"Disabled"}</dd></div><div><dt>Persistent abuse limits</dt><dd>{configured()?"Configured":"Configuration required"}</dd></div></dl><Link className="button outline" href="/aio">Open AIO</Link></AdminChrome>;
 const collection=db().collection(sections[section].collection);
 let query=collection.orderBy(section==="emails"?"updatedAt":"createdAt","desc");
 if(after&&idSchema.safeParse(after).success){const cursor=await collection.doc(after).get().catch(()=>null);if(cursor?.exists)query=query.startAfter(cursor);}
 const result=await query.limit(26).get().catch(()=>null);
 const docs=result?.docs.slice(0,25)||[];
 return <AdminChrome role={actor.role}><h1>{sections[section].label}</h1>{!result?<p className="notice">Records are unavailable. Check your Firestore configuration.</p>:<AdminTools section={section} rows={docs.map(d=>row(d,section))} canWrite={actor.role==="admin"}/>}
 <div className="actions">{after&&<Link href={"/admin/"+section}>First page</Link>}{result&&result.size>25&&<Link href={"/admin/"+section+"?after="+docs.at(-1)?.id}>Next page <ArrowUpRight className="link-icon" aria-hidden="true" size={16}/></Link>}</div></AdminChrome>;
}
