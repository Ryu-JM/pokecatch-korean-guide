// 게임에 새로 올라온 패치노트 중 아직 사이트에 없는 것을 출력한다. 형식: DATA_MODEL.md
// 게임이 한국어 노트를 주면(official) --write로 그대로 넣을 수 있다. 영어뿐이면 원문과 게임의 한국어 용어를 보고 번역해 넣는다.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const HOME='https://pokecatch-online.app/';
const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(url+' '+r.status);return r.text()};

export const versionOf=title=>/v(\d+(?:\.\d+)+)/.exec(title)?.[1];

// 게임의 노트 글(md)을 사이트 형식으로 바꾼다. 스포일러 표시와 제목의 이모지는 뺀다.
const bare=text=>text.replaceAll('||','').trim(),heading=text=>bare(text).replace(/^[^\p{L}\d]+/u,'');
export function toNote({title,date,md}){
  const note={id:versionOf(title),title:heading(title),date,sections:[]};
  for(const line of md.split('\n').map(bare).filter(Boolean)){
    if(line.startsWith('## '))note.sections.push({title:heading(line.slice(3)),items:[]});
    else if(note.sections.length)note.sections.at(-1).items.push(line.replace(/^[•-] /,''));
    else note.intro=note.intro?note.intro+' '+line:line;
  }
  return note;
}

// 언어 파일의 "프랑스어":"번역" 쌍과 포켓몬 이름
const S=String.raw`"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\x60(?:[^\x60\\]|\\.)*\x60`,plain=s=>s.slice(1,-1).replace(/\\(.)/g,'$1');
function language(text){
  const terms=new Map(),names=new Map();
  for(const m of text.matchAll(new RegExp(`(?<=[{,])(?:(${S})|([\\wÀ-ÿ$]+)):(${S})`,'g'))){const key=m[2]||plain(m[1]);if(!terms.has(key))terms.set(key,plain(m[3]))}
  for(const m of text.matchAll(/(\d+):\[("(?:[^"\\]|\\.)*"),/g))if(!names.has(m[1]))names.set(m[1],plain(m[2]));
  return {terms,names};
}
function glossary(en,ko,source){
  const out={},has=word=>new RegExp('(?<![\\p{L}\\d])'+word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\d])','iu').test(source);
  for(const kind of ['names','terms'])for(const [key,word] of en[kind]){
    const korean=ko[kind].get(key);
    if(korean&&/[가-힣]/.test(korean)&&word.length>2&&word.length<=40&&!out[word]&&has(word))out[word]=korean;
  }
  return out;
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const boot=await get(HOME+'boot.js'),file=new URL('../data/patch-notes.json',import.meta.url);
  const at=/NOTES_AT="(https:\/\/pokecatch-online\.app\/[\w/-]+)"/.exec(boot)?.[1];
  const lang=code=>new RegExp(`${code}:\\["(https://pokecatch-online\\.app/bundle/lang-${code}\\.\\w+\\.js)"`).exec(boot)?.[1];
  if(!at)throw Error('게임의 패치노트 주소를 찾지 못했어요.');
  const list=async(code,old='')=>JSON.parse(await get(at+code+old+'.json'));
  const saved=JSON.parse(await readFile(file,'utf8')),last=saved.notes[0].id,find=notes=>notes.findIndex(n=>versionOf(n.title)===last);
  let [en,ko]=await Promise.all([list('en'),list('ko')]);
  if(find(en)<0){en=en.concat(await list('en','-old'));ko=ko.concat(await list('ko','-old'))}
  if(find(en)<0)throw Error('마지막으로 넣은 v'+last+'을 게임에서 찾지 못했어요.');
  const fresh=en.slice(0,find(en)).map(n=>{
    const id=versionOf(n.title),korean=ko.find(k=>versionOf(k.title)===id);
    return {id,date:n.date,title:n.title,text:n.md,official:korean&&/[가-힣]/.test(korean.title+korean.md)?toNote(korean):null};
  });
  const missing=fresh.filter(n=>!n.official);
  if(process.argv.includes('--write')){
    if(missing.length)throw Error('한국어 노트가 없어 번역이 필요해요: '+missing.map(n=>n.id).join(', '));
    if(fresh.length)await writeFile(file,JSON.stringify({notes:[...fresh.map(n=>n.official),...saved.notes]},null,1)+'\n');
    console.log(fresh.length+'개를 넣었어요: '+fresh.map(n=>n.id).join(', '));
  }else{
    const words=missing.length?await Promise.all(['en','ko'].map(code=>get(lang(code)).then(language))):null;
    console.log(JSON.stringify({count:fresh.length,notes:fresh,glossary:words?glossary(...words,missing.map(n=>n.title+n.text).join('\n')):{}},null,1));
  }
}
