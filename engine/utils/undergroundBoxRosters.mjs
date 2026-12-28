// Select complete, disjoint rosters. A high individual score can be a poor
// trade if that team consumes members needed by several other caves.
export function bestRoster(rows,count,caps,budget,accept){
  const frequency=new Map();
  for(const row of rows)for(const key of row.order)
    frequency.set(key,(frequency.get(key)??0)+1);
  // Every row belongs to one group sharing a member. At most one row per
  // group can be used, so the best scores in distinct groups bound the rest.
  const choices=rows.filter(t=>caps[t.theme]).sort((a,b)=>b.eq-a.eq||a.minutes-b.minutes)
    .map(row=>({row,group:row.order.reduce((a,b)=>frequency.get(a)>frequency.get(b)?a:b)}));
  const selected=[],used={},groups=new Set();
  let expanded=0,pruned=0,score=-Infinity,best;
  function search(pool,left,total){
    expanded++;
    if(!left){
      if(total<=score)return;
      const result=accept(selected);
      if(result){score=total;best=result;}
      return;
    }
    let bound=total;
    groups.clear();
    for(const {row,group} of pool){
      if(groups.has(group))continue;
      groups.add(group);
      bound+=row.eq;
      if(groups.size===left)break;
    }
    if(groups.size<left||bound<=score){pruned++;return;}
    for(let i=0;i<=pool.length-left&&expanded<budget;i++){
      const {row}=pool[i],k=row.theme;
      if(total+row.eq*left<=score)break;
      selected.push(row);
      used[k]=(used[k]??0)+1;
      const next=[];
      if(left>1)for(let j=i+1;j<pool.length;j++){
        const candidate=pool[j].row;
        if(candidate.theme===k&&used[k]===caps[k])continue;
        if(!candidate.order.some(id=>row.order.includes(id)))next.push(pool[j]);
      }
      search(next,left-1,total+row.eq);
      used[k]--;
      selected.pop();
    }
  }
  search(choices,count,0);
  return {best,expanded,pruned,limited:expanded>=budget};
}
