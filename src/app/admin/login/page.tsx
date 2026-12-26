import {redirect} from "next/navigation";
import {currentAdmin} from "@/lib/auth";
import {AdminLogin} from "@/components/admin";
import {PageHero} from "@/components/ui";
export default async function Login(){if(await currentAdmin())redirect("/admin");return <><PageHero eyebrow="AURONIX WEBSITES" title="Admin sign in" description="Sign in with an authorised Auronix Websites account."/><AdminLogin/></>;}
