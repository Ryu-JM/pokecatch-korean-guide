import assert from 'node:assert/strict';
import alternatives from '../data/underground-daily-alternatives.json' with {type:'json'};
import rules from '../data/underground-party-options.json' with {type:'json'};
import frozen from '../data/underground-daily-batches-0.6.232.json' with {type:'json'};
import review from '../data/underground-review.json' with {type:'json'};
import reserves from '../data/underground-reserves.json' with {type:'json'}';
import {createPartyPlanner,choiceId,lineup} from '../engine/utils/undergroundAlternatives.mjs';
import {reviewedSchedule} from '../engine/utils/undergroundProjection.mjs';

const planner=createPartyPlanner(alternatives,rules);
assert.equal(planner.compatible,true,'alternative and party rules must share the same certified roster');
assert.equal(alternatives.build,rules.build,'alternative build');
assert.equal(alternatives.rosterHash,rules.rosterHash,'alternative roster hash');
assert.equal(reserves.build,rules.build,'reserve reference build');
assert.equal(reserves.rosterHash,rules.rosterHash,'reserve reference roster hash');
assert.equal(reserves.plans.length,4,'reserve reference should include four missing-legendary scenarios');
assert.equal(reserves.slots.length,22,'reserve reference should include all single-slot substitutions');
for(const [i,plan] of reserves.plans.entries()){
  assert.equal(plan.ids.length,10,'reserve scenario '+i+' should include ten teams');
  const units=plan.ids.flatMap(ids=>ids.map(code=>rules.members[code]?.unit));
  assert.equal(units.length,30,'reserve scenario '+i+' should include thirty members');
  assert.ok(units.every(Boolean),'reserve scenario '+i+' should use known members');
  assert.equal(new Set(units).size,30,'reserve scenario '+i+' should keep teams disjoint');
  for(const ids of plan.ids){
    assert.equal(ids.length,3,'reserve scenario '+i+' party size');
    assert.ok(ids.filter(code=>rules.members[code]?.mega).length<=1,'reserve scenario '+i+' Mega cap');
  }
}
for(const slot of reserves.slots){
  const team=reserves.teams[slot.team];
  for(const choice of slot.choices){
    const ids=team.ids.map((id,i)=>i===slot.position?choice.id:id);
    assert.equal(new Set(ids.map(code=>rules.members[code]?.unit)).size,3,'single-slot reserve should keep a valid trio');
  }
}

const reviewed=reviewedSchedule(frozen,review);
assert.equal(reviewed.build,rules.build,'reviewed daily schedule should align with replacement data');
assert.equal(reviewed.profiles.allRobust.teams.length,10,'reviewed schedule should preserve all ten robust teams');
assert.equal(reviewed.profiles.fourWaves.teams.length,10,'reviewed schedule should preserve all ten fast teams');
assert.ok(reviewed.profiles.allRobust.teams.every(t=>t.holdout?.runs>0),'reviewed teams should expose measured holdout results');

const baseTeams=frozen.profiles.allRobust.teams;
const teamIds=Object.keys(alternatives.teams);
assert.equal(teamIds.length,10,'daily replacement data should cover ten teams');
assert.deepEqual(teamIds.slice().sort(),baseTeams.map(t=>t.id).slice().sort(),'replacement data should match the frozen dispatch roster');
const baseUnits=teamIds.flatMap(id=>alternatives.teams[id].ids.map(code=>alternatives.members[code].unit));
assert.equal(baseUnits.length,30,'the daily plan should contain thirty members');
assert.equal(new Set(baseUnits).size,30,'the ten original teams must be disjoint');

let choiceCount=0;
for(const id of teamIds){
  const team=alternatives.teams[id];
  const dailyTeam=baseTeams.find(t=>t.id===id);
  assert.deepEqual(team.ids,dailyTeam.ids,id+' frozen lineup');
  assert.equal(planner.stats(id,team.ids)?.eq,team.eq,id+' baseline measured value');
  for(const choice of team.choices){
    const ids=lineup(team,choice);
    assert.equal(new Set(ids.map(Math.abs)).size,3,id+' alternative should have three distinct species');
    assert.ok(ids.every(code=>alternatives.members[code]),id+' alternative should use a known member');
    assert.ok(ids.filter(code=>rules.members[code]?.mega).length<=1,id+' alternative should obey the Mega limit');
    assert.ok(planner.accepts(id,choiceId(choice),{}),id+' alternative should be legal with the other nine base teams');
    assert.ok(planner.stats(id,ids),id+' alternative should retain its measured result');
    choiceCount++;
  }
  for(const pos of rules.slots[id]){
    const options=planner.alternatives(id,pos,{});
    assert.ok(options.length>0,id+' slot '+pos+' should have replaceable alternatives');
    for(const option of options.slice(0,5))assert.ok(planner.accepts(id,option.token,{}),id+' replacement option should be legal');
  }
}
assert.ok(choiceCount>1000,'the measured replacement pool should be substantial');

const saved={};
for(const id of teamIds){
  const pos=rules.slots[id][0];
  const option=planner.alternatives(id,pos,saved)[0];
  if(option)saved[id]=option.token;
}
const restored=planner.restore(saved,[teamIds]);
assert.deepEqual(restored,saved,'valid daily alternatives should survive reload');
const chosenUnits=teamIds.flatMap(id=>planner.current(id,restored).map(code=>rules.members[code].unit));
assert.equal(new Set(chosenUnits).size,30,'selected alternatives must keep all thirty daily members unique');
assert.ok(!planner.accepts('A','0:-245|1:-245',{}),'duplicate forms should be rejected');
console.log('Underground alternatives smoke passed: reviewed schedule, ten teams, measured substitutions, and thirty-member daily uniqueness.');
