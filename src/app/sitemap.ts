import type {MetadataRoute} from "next";
import {industries,projects,services,site} from "@/lib/content";
export default function sitemap():MetadataRoute.Sitemap{return ["/","/brand","/our-family","/services","/work","/industries","/demos","/free-demo","/planner","/brief","/pricing","/about","/contact","/aio","/search","/privacy","/terms",...services.map(s=>"/services/"+s.slug),...projects.map(p=>"/work/"+p.slug),...industries.flatMap(i=>["/industries/"+i.slug,"/demos/"+i.slug])].map(path=>({url:site.domain+path}));}
