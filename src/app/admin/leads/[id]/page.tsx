import {notFound,redirect} from "next/navigation";
import {AdminChrome,AdminTools} from "@/components/admin";
import {currentAdmin} from "@/lib/auth";
import {row} from "@/lib/admin-read";
import {idSchema} from "@/lib/admin-model";
import {read} from "@/lib/store";
export default async function LeadPage({params}:{params:Promise<{id:string}>}){
 const actor=await currentAdmin();if(!actor)redirect("/admin/login");const {id}=await params;if(!idSchema.safeParse(id).success)notFound();
 const data=await read("leads",id);
 if(!data)notFound();
 const lead={...row({id,data},"leads"),notes:(data.notes||[]).slice(0,50).map(x=>({text:x.text,date:new Date(x.createdAt).toISOString().slice(0,10)}))};
 return <AdminChrome role={actor.role}><h1>{lead.title}</h1><AdminTools section="leads" rows={[]} lead={lead} canWrite={actor.role==="admin"}/></AdminChrome>;
}
