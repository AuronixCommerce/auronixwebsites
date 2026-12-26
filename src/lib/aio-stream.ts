// Forward only the answer and verified HTTPS references, never transport metadata.
export function answerStream(){
 const decoder=new TextDecoder(), encoder=new TextEncoder();
 let pending="", bytes=0, finished=false;
 return new TransformStream<Uint8Array,Uint8Array>({
  transform(chunk,controller){
   bytes+=chunk.length;
   if(bytes>1024*1024)throw new Error("Oversize AIO response");
   pending=(pending+decoder.decode(chunk,{stream:true})).replace(/\r\n/g,"\n");
   const frames=pending.split("\n\n");
   pending=frames.pop()||"";
   const send=(data:unknown)=>controller.enqueue(encoder.encode("data: "+JSON.stringify(data)+"\n\n"));
   for(const frame of frames){
    if(finished)break;
    const data=frame.split("\n").filter(line=>line.startsWith("data:")).map(line=>line.slice(5).trimStart()).join("\n");
    if(!data)continue;
    const e=JSON.parse(data);
    if(e.type==="token"&&typeof e.token==="string"&&e.token)send({type:"token",token:e.token});
    if(e.type==="source"&&typeof e.source?.title==="string"&&typeof e.source.url==="string"&&/^https:\/\//.test(e.source.url)){
      send({type:"source",source:{title:e.source.title.slice(0,180),url:e.source.url.slice(0,2048)}});
    }
    if(e.type==="message_complete"){
     finished=true;
     send({type:e.type,finalText:typeof e.finalText==="string"?e.finalText:undefined});
    }
    if(e.type==="error"){finished=true;send({type:"error"});}
   }
  }
 });
}

// Per-instance backstop when the optional shared store is absent. The public
// upstream independently applies its own shared request limits.
const hits=new Map<string,{until:number;count:number}>();
export function takeSlot(key:string,now=Date.now()){
 let slot=hits.get(key);
 if(!slot||slot.until<=now){
   if(hits.size>=4096){
     for(const [k,v] of hits)if(v.until<=now)hits.delete(k);
     if(hits.size>=4096)return false;
   }
   slot={until:now+900000,count:0};
   hits.set(key,slot);
 }
 return ++slot.count<=20;
}
