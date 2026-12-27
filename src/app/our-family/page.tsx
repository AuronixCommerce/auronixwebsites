import type {Metadata} from "next";
import {FamilyShowcase} from "@/components/family";

import {CTA} from "@/components/ui";

export const metadata:Metadata={title:"Our family",description:"Meet the studios, brands and digital products behind Auronix Commerce LLC.",alternates:{canonical:"/our-family"}};
const family:[string,string,string,string,string][]=[
 ["Auronix Commerce","Our parent company","Our Florida-based parent company buys products wholesale and sells them online through AuronixDirect.","https://auronixcommerce.com","commerce"],
 ["Auronix Websites","Web design","We turn your business goals into a personalised homepage concept, then build the site around the direction you approve.","/work","alps"],
 ["Clipmoss Studio","Video production","Send product footage and get short vertical edits for Reels, TikTok and YouTube Shorts.","https://clipmoss.auronixcommerce.com","photo-1"],
 ["Snuzeiiii","Search","Search the web, explore related questions and follow the sources behind AI-assisted answers.","https://snuzeiiii.auronixcommerce.com","moss"],
 ["Auronix Intelligence","AI assistant","Ask AIO about website features, plan your pages or turn an early idea into a project brief.","/aio","dunes"],
 ["Kesar Lane","Retail","Browse practical tools and everyday accessories for the car and home in our online shop.","/work/kesar-lane","kesar"]
];
export default function Family(){return <><FamilyShowcase brands={family}/><CTA/></>}