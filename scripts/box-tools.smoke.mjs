import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import {pairKey,partyIssue,moveOptions,editMoves} from "../engine/utils/boxTeam/party.mjs";
import {parseBox,boxMembers,pickBox} from "../engine/utils/box.mjs";
const members=[6,25,94,130,149,248].map((id,i)=>({id,level:100,rank:0,shiny:false,key:"box:"+i,ban:[]}));
assert.equal(partyIssue("zone",members),null,"legal ordinary party");
assert.equal(partyIssue("elite",members),null,"legal elite party");
assert.equal(partyIssue("zone",[...members.slice(0,5),{...members[0],key:"box:6"}]),"DUPLICATE_FAMILY","ordinary party family restriction");
assert.equal(partyIssue("elite",[...members.slice(0,5),{...members[0],key:"box:6"}]),"DUPLICATE_FAMILY","elite party species restriction");
const colours=[{id:6,shiny:true},{id:6,shiny:false}],pairs=(mode,team)=>new Set(team.map(m=>pairKey(mode,m))).size;
assert.deepEqual(["zone","elite","tower"].map(mode=>pairs(mode,colours)),[2,1,1],"shiny and normal pair up only in ordinary encounters");
assert.equal(pairs("zone",[{id:386,shiny:true},{id:386,shiny:false}]),1,"one-of-a-kind species never pair up");
const legends=[643,646,250,6,25,94].map((id,i)=>({id,level:100,rank:0,shiny:false,key:"legend:"+i,ban:[]}));
assert.equal(partyIssue("elite",legends),"LEGEND_LIMIT","elite legendary limit");
const megas=[70031,70061,94,130,149,248].map((id,i)=>({id,level:100,rank:0,shiny:false,key:"mega:"+i,ban:[]}));
assert.equal(partyIssue("zone",megas),"MEGA_LIMIT","single Mega slot");
const member={id:1,level:100,ban:[]},moves=moveOptions(member);
assert.ok(moves.length>1,"move list includes learned moves");
const damaging=moves.filter(key=>{const move=(globalThis.__unused);return key!=="growl"});
const changed=editMoves(member,{disable:[damaging[0]]});
assert.ok(changed&&changed.ban.includes(damaging[0]),"move can be disabled");
const restored=editMoves(changed,{restore:[damaging[0]]});
assert.ok(restored&&!restored.ban.includes(damaging[0]),"disabled move can be restored");
assert.equal(editMoves(member,{disable:moves}),null,"cannot disable every learned move");
const boxFixture={format:"pc-box-1",autoSwitch:true,shinyDex:[],mons:[{id:6,level:100,rank:0,shiny:false,source:"box",away:false,up:{},h:"",ban:[]}]};
assert.equal(parseBox(JSON.stringify({...boxFixture,linkTo:"legacy-region-token"})).linkTo,null,"unknown region-link metadata should not block a valid Box");
assert.equal(parseBox(JSON.stringify(boxFixture)).linkTo,null,"missing region-link metadata should be optional");
assert.equal(parseBox(JSON.stringify({...boxFixture,linkTo:"sinnoh"})).linkTo,"sinnoh","recognized region-link metadata should be preserved");
const newer=parseBox(JSON.stringify({...boxFixture,mons:[{...boxFixture.mons[0],id:99999999},boxFixture.mons[0]],factoryIndices:[0,1]}));
assert.deepEqual([newer.mons.map(m=>m.id),newer.factoryIndices],[[6],[0]],"a species missing from the engine data is skipped, not fatal");
const unownBox={...boxFixture,mons:[{...boxFixture.mons[0],id:201}]};
const letterCoverage=boxMembers({...unownBox,shinyDex:[20101]})[0].shinyBonus;
const baseCoverage=boxMembers({...unownBox,shinyDex:[201]})[0].shinyBonus;
assert.equal(letterCoverage,baseCoverage,"any shiny Unown letter should count toward the single Unown dex entry");
assert.equal((await import("../engine/data/box-rules.json", { with: { type: "json" } })).default.forms[20101],201,"Unown letter forms should normalize to the single dex entry");
const exported=pickBox({mons:[
  {id:6,level:100,rank:0,shiny:false,lent:false},
  {id:25,level:100,rank:0,shiny:false,lent:true}
],dex:{},link:{to:"kanto"}});
assert.deepEqual(exported.mons.map(m=>m.id),[6],"lent expedition copies must not be exported as owned Box members");
const factoryExport=pickBox({mons:[
  {uid:"borrowed",id:25,level:50,rank:0,shiny:false,lent:true},
  {uid:"factory",id:6,level:100,rank:0,shiny:false,lent:false},
  {uid:"normal",id:94,level:80,rank:0,shiny:false,lent:false}
],candy:{run:{mons:[{src:"factory"}]}},dex:{}});
assert.deepEqual(factoryExport.factoryIndices,[0],"factory offsets must reference filtered owned Box indices");
const deepest=under=>pickBox({mons:[],dex:{},under:{extra:0,slots:[],...under}}).underground.best;
assert.deepEqual([{best:180},{top:180,best:0},{top:60,best:80},{}].map(deepest),[180,180,80,0],"start floors open from the older or the current record, whichever is deeper");

const browserBoxSource = await readFile(new URL("../tools/box.js", import.meta.url), "utf8");
assert.match(browserBoxSource, /function add\(m,source\)\{if\(!m\|\|m\.lent\)return;/,
  "browser Box import must also exclude borrowed expedition copies");
assert.match(browserBoxSource, /factoryIndices\.push\(index\)/,
  "browser Box import must remap factory offsets after excluding borrowed copies");
assert.match(browserBoxSource, /best:Math\.max\(under\.top\?\?0,under\.best\?\?0\)/,
  "browser Box import must read the deepest floor from both record fields");
const bookmarkCode = JSON.parse(browserBoxSource.match(/^const bookmark=(".*");$/m)[1]);
assert.ok(bookmarkCode.length < 800, "the bookmark must stay short enough to paste on a phone");
assert.doesNotMatch(bookmarkCode, /[%#\n]/, "these characters change meaning inside a bookmark address");
assert.doesNotMatch(bookmarkCode, /createElement|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/, "the bookmark must load nothing and never send the Box to a server");
assert.match(bookmarkCode, /box\.html\\x23box=/, "the Box must travel in the URL fragment, which browsers do not send");
console.log("Box team smoke passed: party rules, move toggles and optional region-link metadata.");
const {BONUS_MAX,BONUS_STEPS,shinyBonusOf}=await import("../engine/utils/shinyBonus.mjs"),winTargets=JSON.parse(await readFile(new URL("../engine/data/win-targets.json",import.meta.url),"utf8")),pools=JSON.parse(await readFile(new URL("../engine/data/box-rules.json",import.meta.url),"utf8")).pools;
assert.deepEqual([BONUS_MAX,BONUS_STEPS],[winTargets.dexMax,winTargets.dexSteps],"shiny bonus constants match the battle data");
const halfKanto=shinyBonusOf({shinyDex:pools.kanto.slice(0,Math.ceil(pools.kanto.length/2))});
assert.deepEqual([halfKanto(6),halfKanto(70061),halfKanto(248)],[10,10,0],"the shiny bonus follows each region's shiny dex");
