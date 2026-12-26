"use client";
import Script from "next/script";
import {useEffect,useRef,useState} from "react";

type Turnstile={render:(el:HTMLElement,opts:{sitekey:string;callback:(token:string)=>void;"expired-callback":()=>void;"error-callback":()=>void})=>string;remove:(id:string)=>void};
export function Proof({onToken,attempt=0}:{onToken:(v:string)=>void;attempt?:number}){
 const key=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
 const el=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
   const api=(window as Window&{turnstile?:Turnstile}).turnstile;
   if(!key||!ready||!el.current||!api)return;
   onToken("");
   const id=api.render(el.current,{sitekey:key,callback:onToken,"expired-callback":()=>onToken(""),"error-callback":()=>onToken("")});
   return ()=>api.remove(id);
 },[attempt,key,ready,onToken]);
 if(!key)return null;
 return <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={()=>setReady(true)}/><div aria-label="Security check" ref={el}/></>;
}
