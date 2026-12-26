import type {PointerEvent} from "react";

export function moveLight({currentTarget:el,clientX,clientY,pointerType}:PointerEvent<HTMLElement>){
 if(pointerType!=="mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const rect=el.getBoundingClientRect();
 el.style.setProperty("--glint-x", (clientX-rect.left)+"px");
 el.style.setProperty("--glint-y", (clientY-rect.top)+"px");
}
