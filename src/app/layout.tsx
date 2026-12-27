import type {Metadata} from "next";
import {Shell} from "@/components/site";
import {site} from "@/lib/content";
import "./globals.css";
import "./studio.css";
import "./identity.css";
import "./aio.css";
import "./overlays.css";
import "./night.css";
import "./family.css";
export const metadata:Metadata={metadataBase:new URL(site.domain),title:{default:"Auronix Websites — Websites that mean business",template:"%s | Auronix Websites"},description:"Business web design and development from Auronix Commerce LLC. Request a free personalised homepage concept.",openGraph:{title:site.name,description:site.tagline,images:["/opengraph-image"]},icons:{icon:"/branding/icon.svg",apple:"/branding/icon.png"}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:`try{const t=localStorage.getItem("aw-theme");document.documentElement.classList.toggle("dark",t?t==="dark":matchMedia("(prefers-color-scheme:dark)").matches)}catch{}`}}/></head><body><Shell>{children}</Shell></body></html>;}

