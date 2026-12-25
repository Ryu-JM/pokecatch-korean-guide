// 도감의 한국어 이름은 폼이 달라도 같아서, 고르는 목록에서 쓸 수 있게 폼까지 적은 이름을 만든다.
export function formNames(dexList,forms){
  const formKo=new Map(forms.map(f=>[f.id,f.formKo])),names=new Map(dexList.map(p=>[p.id,p.nameKo||p.name])),groups=new Map();
  for(const p of dexList){const name=names.get(p.id);groups.set(name,[...(groups.get(name)||[]),p]);}
  for(const [name,group] of groups){
    if(group.length<2)continue;
    const female=group.some(p=>formKo.get(p.id)==='암컷');
    for(const p of group){
      const form=formKo.get(p.id);
      if(p.category==='mega')names.set(p.id,name+' '+p.name.slice(-1)); // 메가 리자몽 X·Y
      else if(p.category==='unown')names.set(p.id,name+' - '+p.name.match(/\((.)\)$/)[1]);
      else if(!form)names.set(p.id,name+' - '+(female?'수컷':'기본폼'));
      else names.set(p.id,form.includes(name)?form:name+' - '+form); // 블랙큐레무처럼 폼 이름에 종 이름이 들어 있으면 그대로 쓴다
    }
  }
  return names;
}
