import { readFile, writeFile } from "node:fs/promises";
import { rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";
const regions=["kanto","johto","hoenn","sinnoh","unova","kalos"];
const endpoint="https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/";
const paris=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Paris"});
const today=paris.format(new Date());
const dex=JSON.parse(await readFile(new URL("../data/pokedex.json",import.meta.url),"utf8"));
const byId=new Map(dex.list.map(p=>[p.id,p]));
const archivePath=new URL("../data/daily-raids.json",import.meta.url);
const old=JSON.parse(await readFile(archivePath,"utf8"));
const response=await fetch(endpoint+today+".json",{cache:"no-store",signal:AbortSignal.timeout(15000),redirect:"error"});
if(!response.ok)throw Error("Daily raid source HTTP "+response.status);
const source=await response.json(),row=source?.raids?.days?.[today];
if(source?.v!==1||source.day!==today||!row||typeof row!=="object"||Array.isArray(row))throw Error("Daily raid response missing or has an incompatible schema for "+today);
const current={};
for(const region of regions){const id=row[region];if(!Number.isSafeInteger(id)||id<=0||!byId.has(id))throw Error("Invalid "+region+" raid Pokémon ID: "+id);current[region]=id;}
const days={...old.days,[today]:current};
const ordered=Object.keys(days).sort().reverse();
const archive={schemaVersion:1,updatedAt:new Date().toISOString(),source:"validated-dayfile",latestDate:ordered[0],days:Object.fromEntries(ordered.map(date=>[date,days[date]]))};
if(old.latestDate===archive.latestDate&&JSON.stringify(old.days[today])===JSON.stringify(current)){console.log("Daily raid archive already current: "+today);process.exit(0);}
const temp=new URL("daily-raids."+randomUUID()+".tmp",archivePath);
try{await writeFile(temp,JSON.stringify(archive,null,2)+"\n",{flag:"wx"});await rename(temp,archivePath);}finally{try{await (await import("node:fs/promises")).rm(temp,{force:true})}catch{}}
console.log("Updated daily raid archive: "+today+" / "+regions.map(r=>r+"="+current[r]).join(" "));
