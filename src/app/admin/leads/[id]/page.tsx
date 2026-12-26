import {notFound,redirect} from "next/navigation";
import {AdminChrome,AdminTools} from "@/components/admin";
import {currentAdmin} from "@/lib/auth";
import {row} from "@/lib/admin-read";
import {idSchema} from "@/lib/admin-model";
import {db} from "@/lib/store";
export default async function LeadPage({params}:{params:Promise<{id:string}>}){
 const actor=await currentAdmin();if(!actor)redirect("/admin/login");const {id}=await params;if(!idSchema.safeParse(id).success)notFound();
 const ref=db().collection("leads").doc(id);const [d,notes]=await Promise.all([ref.get(),ref.collection("notes").orderBy("createdAt","desc").limit(50).get()]);
 if(!d.exists)notFound();
 const lead={...row(d,"leads"),notes:notes.docs.map(x=>({text:String(x.data().text),date:x.data().createdAt?.toDate?.().toISOString().slice(0,10)||""}))};
 return <AdminChrome role={actor.role}><h1>{lead.title}</h1><AdminTools section="leads" rows={[]} lead={lead} canWrite={actor.role==="admin"}/></AdminChrome>;
}
