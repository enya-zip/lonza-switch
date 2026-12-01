import assert from "node:assert/strict";
import {setup,validateAction,applyAction,viewFor,isGameOver} from "../src/logic.js";
const player="test-player";
function act(s,a){const v=validateAction(s,player,a);assert.equal(v.ok,true,v.error);return applyAction(s,player,a);}
for(let kind=0;kind<6;kind++){
 let s=setup([player]);s=act(s,{type:"start",seed:310+kind,practice:kind});s=act(s,{type:"begin"});
 assert.equal(s.question.kind,kind);assert.equal(s.remainingMs,20000);
 const original=JSON.stringify(s);
 assert.equal(validateAction(s,"spectator",{type:"choose",index:0,qid:s.question.id}).ok,false);
 assert.equal(validateAction(s,player,{type:"clock",remainingMs:999999}).ok,false);
 assert.equal(validateAction(s,player,{type:"choose",index:99,qid:s.question.id}).ok,false);
 assert.equal(JSON.stringify(s),original);
 assert.equal("answer" in viewFor(s,player).question,false);
 const paused=act(s,{type:"pause"});assert.equal(paused.phase,"paused");
 const resumed=act(paused,{type:"resume"});assert.equal(resumed.phase,"playing");
 s=applyAction(resumed,null,{type:"clock",remainingMs:0});assert.equal(s.phase,"over");assert.equal(isGameOver(s).over,true);
 assert.equal(validateAction(s,player,{type:"begin"}).ok,false);
}
for(const kind of [0,1,3]){
 let s=act(act(setup([player]),{type:"start",seed:111,practice:kind}),{type:"begin"});
 for(let n=0;n<5;n++){const stale=s.question.id;const answer=s.question.answer;s=act(s,{type:"choose",index:answer,qid:stale});if(n<4)assert.equal(validateAction(s,player,{type:"choose",index:answer,qid:stale}).ok,false);}
 assert.equal(s.scores[0],100);assert.equal(s.phase,"over");
}
let s=act(act(setup([player]),{type:"start",seed:33,practice:4}),{type:"begin"});
for(let k=0;k<4;k++)for(let n=0;n<s.question.wanted[k];n++){const wanted=s.question.wanted.slice();s=act(s,{type:"pack",index:k,qid:s.question.id});if(s.scores[0])break;}
assert.equal(s.scores[0],20);
s=act(act(setup([player]),{type:"start",seed:33,practice:5}),{type:"begin"});
for(let n=0;n<3;n++){const index=s.question.cards.findIndex(c=>c.step===n);s=act(s,{type:"order",index,qid:s.question.id});}
assert.equal(s.scores[0],20);
for(let seed=1;seed<=100;seed++){
 let x=act(setup([player]),{type:"start",seed});
 assert.equal(new Set(x.deck).size,3);assert.deepEqual(x,act(setup([player]),{type:"start",seed}));
}
console.log("PASS: six games, bounds, spectator isolation, hidden answers, scoring, time expiry, pause, stale input, deterministic rounds.");
