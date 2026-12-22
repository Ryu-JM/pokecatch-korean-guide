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
console.log("Box request smoke passed: inventory, context gates, availability, legal teams and daily dispatch validation.");
