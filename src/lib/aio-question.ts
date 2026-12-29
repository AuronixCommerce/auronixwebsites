type Turn = {role:"user"|"assistant";content:string};

// The public chat endpoint accepts user/assistant messages only. Keep agency
// facts in its context field and keep the visitor's actual task last.
export function planningQuestion(messages:readonly Turn[]){
 const question=messages.at(-1)?.content || "";
 const earlier=messages.slice(0,-1).filter(turn=>turn.role==="user");
 const context=earlier.length
   ? [earlier[0],...(earlier.length>1?[earlier[earlier.length-1]]:[])]
       .map(turn=>JSON.stringify(turn.content.slice(0,320).replace(/\p{Cc}/gu," "))).join("\n")
   : "";
 return [
   "Help the visitor plan their own website. Write copy for the visitor's business. The agency is the service provider only. A new explicit request takes precedence over earlier topics.",
   "For agency questions use the supplied facts. The free demo is a personalised homepage concept. Never invent prices, deadlines, promises or actions. You cannot submit forms. Only include business@auronixcommerce.com when human help is relevant. No emoji.",
   ...(context?["Earlier visitor messages for context only. Resolve follow-ups like ‘that business’ using these messages:",context]:[]),
   "Current visitor request:",question,
 ].join("\n");
}
