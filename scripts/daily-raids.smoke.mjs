import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const archive=JSON.parse(await readFile(new URL("../data/daily-raids.json",import.meta.url),"utf8"));
const dex=JSON.parse(await readFile(new URL("../data/pokedex.json",import.meta.url),"utf8"));
const ids=new Set(dex.list.map(p=>p.id)),regions=["kanto","johto","hoenn","sinnoh","unova","kalos"];
assert.equal(archive.schemaVersion,1);
assert.ok(archive.days&&typeof archive.days==="object"&&!Array.isArray(archive.days));
const dates=Object.keys(archive.days).sort().reverse();
assert.ok(dates.length>0);
assert.equal(archive.latestDate,dates[0]);
for(const date of dates){assert.match(date,/^\d{4}-\d{2}-\d{2}$/);const row=archive.days[date];for(const region of regions){assert.ok(Number.isSafeInteger(row[region])&&ids.has(row[region]),date+" "+region+" invalid raid ID")}}
console.log("daily raid archive smoke passed: "+dates.length+" days through "+archive.latestDate);
