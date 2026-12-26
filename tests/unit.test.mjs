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

