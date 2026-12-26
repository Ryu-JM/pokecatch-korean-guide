// 번역한 패치노트의 형식과 순서를 확인한다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {toNote,versionOf} from './fetch-patch-notes.mjs';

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
assert.deepEqual(toNote({title:'🐛 v1.2 · 버그 수정',date:'2026-01-01',md:'\n소개\n\n## 🐛 버그 수정\n설명\n• ||다크라이||: 고침\n'}),{id:'1.2',title:'v1.2 · 버그 수정',date:'2026-01-01',sections:[{title:'버그 수정',items:['설명','다크라이: 고침']}],intro:'소개'});
console.log('patch notes smoke passed: '+notes.length+' notes, latest v'+notes[0].id);
