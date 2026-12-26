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
test("API parsing enforces byte limits",async()=>{const req=new Request("https://test.example",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text:"abcdef"})});await assert.rejects(readJson(req,5),/too large/);});


import {answerStream,takeSlot} from "../src/lib/aio-stream.ts";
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
