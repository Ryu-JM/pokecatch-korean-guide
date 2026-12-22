import fs from "node:fs";
import path from "node:path";
const ignored=new Set([".git","node_modules",".vercel"]);
const files=[];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.isDirectory()){if(!ignored.has(entry.name))walk(path.join(dir,entry.name));}else if(entry.name.endsWith(".html"))files.push(path.join(dir,entry.name));}}
walk(".");
const han=/[\u3400-\u4DBF\u4E00-\u9FFF]/;
const findings=[];
for(const file of files){
  const source=fs.readFileSync(file,"utf8")
    .replace(/<!--[\s\S]*?-->/g,"")
    .replace(/<script\b[\s\S]*?<\/script>/gi,"")
    .replace(/<style\b[\s\S]*?<\/style>/gi,"")
    .replace(/<[^>]*>/g," ");
  const lines=source.split(/\r?\n/);
  lines.forEach((line,index)=>{if(han.test(line))findings.push({file,line:index+1,text:line.trim().slice(0,180)});});
}
if(findings.length){console.error("Possible untranslated CJK text in visible HTML copy:");for(const row of findings)console.error(row.file+":"+row.line+" "+row.text);process.exitCode=1;}
else console.log("language smoke passed: no CJK ideographs in visible text of "+files.length+" HTML pages.");
