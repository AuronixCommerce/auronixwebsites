import assert from "node:assert/strict";
import test from "node:test";
import {csvCell,digest,freshToken,isToken,keyedToken,originCheck,readJson} from "../src/lib/security.ts";
test("tracking tokens use the expected format and scope",()=>{
 const secret="this-is-a-test-key-not-for-production";
 const token=keyedToken("track","record",secret);
 assert.equal(isToken(token),true);
 assert.notEqual(token,keyedToken("preview","record",secret));
 assert.notEqual(digest(token),token);
 assert.notEqual(freshToken(),freshToken());
 assert.throws(()=>keyedToken("track","a","short"));
});
test("CSV export escapes formulas and quotes",()=>{assert.equal(csvCell("=1+1"),'"\'=1+1"');assert.equal(csvCell('a"b'),'"a""b"');});
test("origin check requires exact origin",()=>{assert.doesNotThrow(()=>originCheck(new Request("https://test.example/api",{headers:{origin:"https://test.example"}})));assert.throws(()=>originCheck(new Request("https://test.example/api",{headers:{origin:"https://other.example"}})));});
test("AIO accepts both production names only on their own host",t=>{
 const saved={APP_URL:process.env.APP_URL,VERCEL_ENV:process.env.VERCEL_ENV};
 t.after(()=>{for(const [key,value] of Object.entries(saved)){
   if(value===undefined) delete process.env[key]; else process.env[key]=value;
 }});
 const site="https://websites.auronixcommerce.com", alias="https://auronixwebsites.vercel.app";
 const post=(url,origin=url,siteHeader="same-origin")=>originCheck(new Request(url+"/api/aio",{
   method:"POST",headers:{origin,host:new URL(url).host,"sec-fetch-site":siteHeader}
 }));
 process.env.VERCEL_ENV="production";
 for(const configured of [alias,site]){
   process.env.APP_URL=configured;
   assert.doesNotThrow(()=>post(site));
   assert.doesNotThrow(()=>post(alias));
   assert.throws(()=>post(site,alias),/origin/);
   assert.throws(()=>post(alias,site),/origin/);
   assert.throws(()=>post(site,site,"cross-site"),/origin/);
   assert.throws(()=>post("https://auronixwebsites-other.vercel.app"),/origin/);
   assert.throws(()=>post("https://websites.auronixcommerce.com.example.org"),/origin/);
   assert.throws(()=>post(site,"http://websites.auronixcommerce.com"),/origin/);
 }
 process.env.VERCEL_ENV="preview";
 assert.throws(()=>post(alias),/origin/);
});
test("API parsing enforces byte limits",async()=>{const req=new Request("https://test.example",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text:"abcdef"})});await assert.rejects(readJson(req,5),/too large/);});


import {answerStream,takeSlot} from "../src/lib/aio-stream.ts";
import {planningQuestion} from "../src/lib/aio-question.ts";
test("AIO follow-ups keep visitor context separate from assistant copy and agency facts",()=>{
 const previous={role:"user",content:"Plan my bakery site."};
 const follow={role:"user",content:"Write a headline for that business."};
 const prompt=planningQuestion([previous,{role:"assistant",content:"Earlier AI copy"},follow]);
 assert.ok(prompt.includes(previous.content));
 assert.ok(!prompt.includes("Earlier AI copy"));
 assert.ok(prompt.endsWith(follow.content));
 assert.ok(!planningQuestion([follow]).includes("bakery"));
 const large={role:"user",content:'"'.repeat(3800)};
 assert.ok(planningQuestion([large,large,large]).length<=6000);
});
test("AIO relays split UTF-8 and CRLF events and drops upstream metadata",async()=>{
 const raw=["status","token","message_complete"].map(type=>"data: "+JSON.stringify({type,token:"café",provider:"internal",requestId:"private"})+"\r\n\r\n").join("");
 const bytes=new TextEncoder().encode(raw);
 const input=new ReadableStream({start(c){for(const b of bytes)c.enqueue(Uint8Array.of(b));c.close();}});
 const output=await new Response(input.pipeThrough(answerStream())).text();
 assert.equal(output,'data: {"type":"token","token":"café"}\n\ndata: {"type":"message_complete"}\n\n');
});
test("AIO limits separate visitors independently",()=>{
 for(let i=0;i<20;i++)assert.equal(takeSlot("a",0),true);
 assert.equal(takeSlot("a",1),false);
 assert.equal(takeSlot("b",1),true);
 assert.equal(takeSlot("a",900001),true);
});
import {recordPath,profilePath,adminAllowed,seal,unseal} from "../src/lib/website-data.ts";
test("all business writes are constrained to the Websites branch",()=>{
 assert.equal(recordPath("leads","item-1","production"),"auronixWebsites/production/leads/item-1");
 assert.equal(recordPath("leads","test","preview"),"auronixWebsites/preview/leads/test");
 assert.equal(recordPath("settings",undefined,"local"),"auronixWebsites/development/settings");
 for(const name of ["users","../orders","leads/other","adminSessions"])assert.throws(()=>recordPath(name));
 for(const id of ["","../users","a/b","a.b","#","$id"])assert.throws(()=>recordPath("leads",id));
 assert.equal(profilePath("abc_34","role"),"users/abc_34/role");
 assert.throws(()=>profilePath("owner/role","role"));
 assert.throws(()=>profilePath("owner","email"));
});
test("only current Commerce administrators are admitted",()=>{
 assert.equal(adminAllowed("admin",null),true);
 assert.equal(adminAllowed("admin","active",true,null),false);
 assert.equal(adminAllowed("admin","active",true,Date.now()+50000),false);
 assert.equal(adminAllowed("admin","active",false,null,Date.now()),false);
 assert.equal(adminAllowed("admin","active"),true);
 for(const role of [null,"editor","seller","customer","Admin",false])assert.equal(adminAllowed(role,"active"),false);
 for(const status of ["disabled","blocked","suspended"])assert.equal(adminAllowed("admin",status),false);
});
test("records and challenges are encrypted, scoped and tamper-evident",()=>{
 const key="a".repeat(64),path=recordPath("projects","first","preview");
 const body={email:"test@example.com",title:"New project"};
 const data=seal(path,body,key);
 assert.ok(!data.includes(body.email));
 assert.notEqual(data,seal(path,body,key));
 assert.deepEqual(unseal(path,data,key),body);
 assert.throws(()=>unseal("aw/session",data,key));
 assert.throws(()=>unseal(path,data+"AAAA",key));
});
