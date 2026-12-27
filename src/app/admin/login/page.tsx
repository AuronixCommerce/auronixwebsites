import {redirect} from "next/navigation";
import {currentAdmin} from "@/lib/auth";
import {AdminLogin} from "@/components/admin";
import {Brand} from "@/components/site";
import {ShieldCheck} from "lucide-react";
export default async function Login(){
 if(await currentAdmin())redirect("/admin");
 return <section className="login-stage"><div><Brand/><div className="access-card">
  <div className="access-mark"><ShieldCheck size={26}/></div><h1>Admin sign in</h1>
  <p>Use your Auronix Commerce administrator email and password.</p>
  <AdminLogin/>
 </div></div></section>;
}
