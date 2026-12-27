"use client";
import {useId,useRef,useState} from "react";
import {BriefcaseBusiness,Check,ChevronDown,Coffee,Ellipsis,Scissors,ShoppingBag,Utensils,X} from "lucide-react";
import {industries} from "@/lib/content";
const choices=[...industries.map(i=>i.title),"Other"];
const icons=[Utensils,Coffee,Scissors,ShoppingBag,BriefcaseBusiness,Ellipsis];

export function IndustryPicker({value,required,onChange}:{value:string;required:boolean;onChange:(s:string)=>void}){
 const id=useId(), modal=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false);
 function focus(i:number){
  const buttons=modal.current?.querySelectorAll<HTMLButtonElement>("[data-option]");
  if(buttons?.length)buttons[(i+buttons.length)%buttons.length].focus();
 }
 function show(){
  modal.current?.showModal();
  setOpen(true);
  focus(Math.max(0,choices.indexOf(value)));
 }
 return <div className="aw-industry">
  <label htmlFor={id}>Industry{required?" *":""}</label>
  <button type="button" id={id} ref={trigger} className="aw-choice" aria-label={"Industry, "+(value||"Select an industry")} aria-haspopup="dialog" aria-expanded={open} aria-controls={id+"-menu"} onClick={show} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();show()}}}>
    {value||"Select an industry"}<ChevronDown size={18}/>
  </button>
  <dialog id={id+"-menu"} ref={modal} className="aw-options" aria-labelledby={id+"-title"} onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true})}} onClick={e=>{if(e.target===e.currentTarget)modal.current?.close()}}>
   <div>
    <div className="aw-options-head"><strong id={id+"-title"}>Select an industry</strong><button type="button" aria-label="Close industry choices" onClick={()=>modal.current?.close()}><X size={20}/></button></div>
    {choices.map((choice,i)=>{
      const Icon=icons[i]||Ellipsis;
      return <button key={choice} type="button" data-option="" aria-pressed={value===choice}
       onClick={()=>{onChange(choice);modal.current?.close()}}
       onKeyDown={e=>{
         let next=({ArrowUp:i-1,ArrowDown:i+1,Home:0,End:choices.length-1} as Record<string,number>)[e.key];
         if(e.key.length===1&&/^[a-z]$/i.test(e.key)&&!e.metaKey&&!e.ctrlKey&&!e.altKey)next=choices.findIndex(s=>s.toLowerCase().startsWith(e.key.toLowerCase()));
         if(typeof next==="number"&&(next>=0||e.key==="ArrowUp")){e.preventDefault();focus(next)}
       }}>
        <Icon size={19}/><span>{choice}</span>{value===choice&&<Check size={20}/>}
      </button>
    })}
   </div>
  </dialog>
 </div>
}