import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
async function open(room:string){
 const res=await SELF.fetch("https://game.test/ws/"+room,{headers:{Upgrade:"websocket"}});
 expect(res.status).toBe(101);const ws=res.webSocket!;ws.accept();const frames:any[]=[];
 ws.addEventListener("message",e=>{try{frames.push(JSON.parse(String(e.data)))}catch{}});
 const next=async(pred:(f:any)=>boolean)=>{for(let i=0;i<200;i++){const f=frames.find(pred);if(f)return f;await scheduler.wait(10)}throw new Error("frame timeout")};
 return {ws,frames,next,send:(data:unknown)=>ws.send(JSON.stringify(data))};
}
const name=()=>crypto.randomUUID();
describe("Lonza Switch live room",()=>{
 it("starts a private one-player round and hides answer keys",async()=>{
  const a=await open(name());a.send({type:"join",playerId:"alice"});
  const ready=await a.next(f=>f.type==="state"&&f.view?.phase==="ready");
  expect(ready.status).toBe("playing");expect(ready.meta.minPlayers).toBe(1);
  a.send({type:"action",action:{type:"start",seed:9,practice:0}});
  await a.next(f=>f.view?.phase==="briefing");a.send({type:"action",action:{type:"begin"}});
  const playing=await a.next(f=>f.view?.phase==="playing");
  expect(playing.view.question.answer).toBeUndefined();expect(playing.view.remainingMs).toBeGreaterThan(0);
  a.send({type:"action",action:{type:"pause"}});await a.next(f=>f.view?.phase==="paused");a.ws.close();
 });
 it("refuses spectators and spoofed clock actions",async()=>{
  const room=name(),a=await open(room);a.send({type:"join",playerId:"alice"});await a.next(f=>f.view?.phase==="ready");
  const b=await open(room);b.send({type:"join",playerId:"bob"});await b.next(f=>f.type==="state");
  b.send({type:"action",action:{type:"start",seed:1}});
  expect((await b.next(f=>f.type==="error")).error).toContain("spectators");
  a.send({type:"action",action:{type:"clock",remainingMs:999999}});
  expect((await a.next(f=>f.type==="error")).error).toBeTruthy();a.ws.close();b.ws.close();
 });
 it("rejects malformed traffic and keeps rooms separate",async()=>{
  const a=await open(name()),b=await open(name());a.send({type:"join",playerId:"alice"});b.send({type:"join",playerId:"bob"});
  expect((await a.next(f=>f.type==="state")).seats).toEqual(["alice"]);expect((await b.next(f=>f.type==="state")).seats).toEqual(["bob"]);
  a.ws.send("not json");expect((await a.next(f=>f.type==="error")).error).toBe("invalid json");a.ws.close();b.ws.close();
 });
});
