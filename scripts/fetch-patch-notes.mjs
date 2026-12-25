// 게임에 새로 올라온 패치노트 중 아직 번역하지 않은 것을 찾아 원문과 게임의 한국어 용어를 출력한다.
// 번역은 사람이나 Claude가 하고 data/patch-notes.json 맨 앞에 넣는다. 형식: DATA_MODEL.md
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const HOME='https://pokecatch-online.app/';
const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(url+' '+r.status);return r.text()};

// 게임 코드를 실행하지 않고 배열, 객체, 문자열만 읽는다.
export function readLiteral(text,start){
  let i=start;
  const string=()=>{
    const quote=text[i++];let out='';
    while(text[i]!==quote){
      if(i>=text.length||quote==='`'&&text.startsWith('${',i))throw Error('예상하지 못한 문자열: '+i);
      if(text[i]==='\\'){
        const c=text[++i];
        if(c==='u'||c==='x'){
          const m=/^(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2}))/i.exec(text.slice(i,i+12));
          if(!m)throw Error('예상하지 못한 문자: '+i);
          out+=String.fromCodePoint(parseInt(m[1]||m[2]||m[3],16));i+=m[0].length;continue;
        }
        out+=({n:'\n',t:'\t',r:'\r','\n':''})[c]??c;i++;
      }else out+=text[i++];
    }
    i++;return out;
  };
  const value=()=>{
    if('"\'`'.includes(text[i]))return string();
    if(text[i]==='['){const out=[];i++;while(text[i]!==']'){out.push(value());if(text[i]===',')i++}i++;return out}
    if(text[i]==='{'){
      const out={};i++;
      while(text[i]!=='}'){
        let key;
        if('"\'`'.includes(text[i]))key=string();
        else{const m=/^[\w$]+/.exec(text.slice(i,i+40));if(!m)throw Error('예상하지 못한 이름: '+i);key=m[0];i+=key.length}
        if(text[i++]!==':')throw Error('예상하지 못한 객체: '+i);
        out[key]=value();if(text[i]===',')i++;
      }
      i++;return out;
    }
    throw Error('예상하지 못한 값: '+text.slice(i,i+40));
  };
  return value();
}
export const versionOf=title=>/v(\d+(?:\.\d+)+)/.exec(title)?.[1];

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
  const boot=await get(HOME+'boot.js');
  const app=/js:"(https:\/\/pokecatch-online\.app\/bundle\/app\.[\w]+\.js)"/.exec(boot)?.[1];
  const lang=code=>new RegExp(`${code}:\\["(https://pokecatch-online\\.app/bundle/lang-${code}\\.\\w+\\.js)"`).exec(boot)?.[1];
  if(!app||!lang('en')||!lang('ko'))throw Error('게임 파일 주소를 찾지 못했어요.');
  const [code,en,ko,saved]=await Promise.all([get(app),get(lang('en')).then(language),get(lang('ko')).then(language),readFile(new URL('../data/patch-notes.json',import.meta.url),'utf8').then(JSON.parse)]);
  const at=/\.CHANGELOG=\[/.exec(code);
  if(!at)throw Error('게임에서 패치노트를 찾지 못했어요.');
  const all=readLiteral(code,at.index+at[0].length-1),done=all.findIndex(n=>versionOf(n.title)===saved.notes[0].id);
  if(done<0)throw Error('마지막으로 번역한 v'+saved.notes[0].id+'을 게임에서 찾지 못했어요.');
  const fresh=all.slice(0,done).map(n=>({id:versionOf(n.title),date:n.date,official:n.ko||null,title:n.en?.title||n.title,text:n.en?.md||n.md}));
  console.log(JSON.stringify({count:fresh.length,notes:fresh,glossary:fresh.length?glossary(en,ko,fresh.map(n=>n.title+n.text).join('\n')):{}},null,1));
}
