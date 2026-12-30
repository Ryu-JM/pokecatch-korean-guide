import assert from "node:assert/strict";
import { requestContext, capacity, orderedTeam, validateDay, inventory } from "../engine/utils/boxTeam/request.mjs";
import { available } from "../engine/utils/winModes.mjs";

const box = {
  format: "pc-box-1",
  autoSwitch: false,
  shinyDex: [],
  linkTo: "sinnoh",
  underground: { extra: 0, slots: 1, best: 1 },
  mons: [6, 25, 94, 130, 149, 248].map((id, i) => ({
    id, level: 100, rank: 0, shiny: false, source: "box", away: true,
    up: {}, h: "", ban: []
  }))
};
const target = {
  slots: 1, maxTrips: 8, starts: [1],
  themes: [available.underground[0].id]
};
const input = {
  revision: 1, box, mode: "underground", target,
  context: { simulation: true, night: false }, night: false
};
const stock = inventory(1, box);
assert.equal(stock.members.length, 6, "inventory preserves every owned member");
assert.equal(stock.underground.maxTrips, 8, "underground capacity derives from slot upgrade");
const scope = requestContext(input);
assert.equal(scope.status, "ready", "simulation request has complete context");
assert.equal(scope.autoSwitch, true, "underground forces automatic switching");
assert.equal(capacity(scope).possible, true, "inventory can form a legal underground team");
const order = stock.members.slice(0, 3).map(m => m.key);
const team = orderedTeam(scope, { order, theme: target.themes[0], fromFloor: 1 });
assert.equal(team.status, "ready", "owned members form a legal three-member team");
assert.equal(team.condition.autoSwitch, true, "dispatch condition forces auto-switch");
const partial = validateDay(scope, [{ order, theme: target.themes[0], fromFloor: 1, wave: 0, slot: 0 }]);
assert.equal(partial.status, "partial", "one dispatch is not misreported as a complete day");
assert.equal(partial.missingTrips, 7, "daily plan reports remaining dispatches");
assert.equal(requestContext({ ...input, night: undefined, context: { simulation: true, night: "false" } }).status, "invalid",
  "invalid night context is rejected");
const unknownBox={...box,linkTo:null};
const unknownStock=inventory(2,unknownBox);
const unknownScope=requestContext({...input,revision:2,box:unknownBox},unknownStock);
assert.equal(unknownScope.status,"ready","missing region link must not block an underground plan");
assert.equal(unknownScope.eligibility.every(x=>x.reason===""),true,"unknown region metadata does not silently exclude members");
assert.equal(capacity(unknownScope).possible,true,"unknown region metadata still permits team planning");
// 친구 포켓몬: 지하통로에서만, 팀마다 한 마리
const lent=[448,445].map(id=>({id,level:100,rank:5,shiny:true,loot:.15})),friendScope=requestContext({...input,friends:lent});
const [one,two]=friendScope.stock.members.slice(6).map(m=>m.key),plan=order=>orderedTeam(friendScope,{order,theme:target.themes[0],fromFloor:1});
assert.deepEqual([one,two],["1:6","1:7"],"friends' Pokémon follow the owned Box");
assert.equal(plan([one,...order.slice(0,2)]).status,"ready","one borrowed Pokémon fits a team");
assert.equal(plan([one,two,order[0]]).reason,"FRIEND_LIMIT","a team borrows at most one Pokémon");
const offScope=requestContext({...input,friends:[{...lent[0],off:true}]});
assert.equal(orderedTeam(offScope,{order:[one,...order.slice(0,2)],theme:target.themes[0],fromFloor:1}).status,"unavailable","an excluded friend is never sent");
const {lootModel,withFriend}=await import("../engine/utils/undergroundBoxLoot.mjs"),loot=lootModel(),stats={counts:{120:1},n:1},plainLoot=loot(50,stats),boosted=withFriend(loot,.15)(50,stats);
assert.ok(Math.abs(boosted.shards-plainLoot.shards*1.15)<1e-9&&boosted.geodeEq===plainLoot.geodeEq,"friendship raises shards but not geodes");
// 이미 보낸 포켓몬과 횟수만 알아도 남은 원정을 짤 수 있다.
const {initialState}=await import("../engine/utils/undergroundBoxDay.mjs"),resumed=initialState(scope,target.themes,{revision:1,now:0,trips:[],used:[order[0]],sent:3});
assert.deepEqual([[...resumed.used],resumed.spent],[[order[0]],3]);
assert.throws(()=>initialState(scope,target.themes,{revision:1,now:0,trips:[],used:["1:99"],sent:0}),/INVALID_PREFIX/);
assert.throws(()=>initialState(scope,target.themes,{revision:1,now:0,trips:[],used:[],sent:9}),/INVALID_PREFIX/);
console.log("Box request smoke passed: inventory, context gates, unknown-region fallback, legal teams and daily dispatch validation.");
