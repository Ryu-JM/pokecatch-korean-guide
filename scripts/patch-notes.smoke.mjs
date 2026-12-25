// 번역한 패치노트의 형식과 순서를 확인한다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readLiteral,versionOf} from './fetch-patch-notes.mjs';

const {notes}=JSON.parse(await readFile(new URL('../data/patch-notes.json',import.meta.url),'utf8'));
assert.ok(notes.length,'패치노트가 비어 있어요.');
assert.equal(new Set(notes.map(n=>n.id)).size,notes.length,'같은 버전이 두 번 있어요.');
notes.forEach((n,i)=>{
  assert.equal(versionOf(n.title),n.id,n.id+' 제목');
  assert.match(n.date,/^\d{4}-\d{2}-\d{2}$/,n.id+' 날짜');
  assert.ok(!i||notes[i-1].date>=n.date,n.id+' 순서');
  assert.ok(n.sections.length&&n.sections.every(s=>s.title&&s.items.length),n.id+' 내용');
  for(const text of [n.intro||'',...n.sections.flatMap(s=>[s.title,...s.items])])assert.ok(!/\|\||[{}@]|은\/는|이\/가|을\/를|과\/와/.test(text),n.id+' 정리되지 않은 글: '+text);
});
assert.deepEqual(readLiteral('x=[{date:"a",md:`b\\`\nc`,"en":{title:\'d\'}}];',2),[{date:'a',md:'b`\nc',en:{title:'d'}}]);
assert.throws(()=>readLiteral('[`${x}`]',0));
console.log('patch notes smoke passed: '+notes.length+' notes, latest v'+notes[0].id);
