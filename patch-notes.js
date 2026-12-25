import {$,PATCH_KEY,esc,load} from "./site-common.mjs";

const day=new Intl.DateTimeFormat("ko-KR",{timeZone:"UTC",year:"numeric",month:"long",day:"numeric"});
const section=s=>(s.title?'<h3>'+esc(s.title)+'</h3>':"")+'<ul>'+s.items.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
const note=n=>'<article class="patch" id="'+esc(n.id)+'"><header><h2>'+esc(n.title)+'</h2>'+(n.date?'<time datetime="'+esc(n.date)+'">'+day.format(new Date(n.date))+'</time>':"")+'</header>'+n.sections.map(section).join("")+'</article>';
try{
  const {notes}=await load("patch-notes");
  $("#patch-list").innerHTML=notes.map(note).join("");
  $("#patch-status").hidden=notes.length>0;
  $("#patch-status").textContent="아직 번역한 패치노트가 없어요.";
  if(notes.length)try{localStorage.setItem(PATCH_KEY,JSON.stringify(notes[0].id))}catch{}
}catch{$("#patch-status").textContent="패치노트를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요."}
