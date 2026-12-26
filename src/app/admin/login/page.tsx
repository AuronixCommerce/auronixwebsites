import {redirect} from "next/navigation";
import {currentAdmin} from "@/lib/auth";
import {AdminLogin} from "@/components/admin";
import {PageHero} from "@/components/ui";
export default async function Login(){if(await currentAdmin())redirect("/admin");return <><div className="wrap brand spaced"><img src="/branding/logo.svg" alt="Auronix Websites" width="298" height="48"/></div><PageHero eyebrow="AURONIX WEBSITES" title="Admin sign in" description="Sign in with an authorised Auronix Websites account."/><AdminLogin/></>;}
