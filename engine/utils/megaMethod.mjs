// 메가스톤을 얻는 방법. 도감의 영문 조건에서 종류만 가려낸다.
export function megaMethod(p){
  const text=(p.habitats||[]).join('\n'),chance=/Base chance: ([\d.]+)%/.exec(text)?.[1];
  const place=/battle at (Ch\.\d+ .+?) with /.exec(text)?.[1],wild=(p.habitats||[]).filter(h=>/^Ch\.\d+/.test(h)&&!/defeat|pick /.test(h)).slice(0,2);
  if(/defeat eligible wild/.test(text))return {kind:'wild',chance,places:wild};
  if(/Rank 5/.test(text))return {kind:'rank5'};
  if(/Battle Tower best floor (\d+)/.test(text))return {kind:'tower',floor:Number(/best floor (\d+)/.exec(text)[1])};
  if(/hatching 25 eggs/.test(text))return {kind:'eggs'};
  if(/hatch a normal/.test(text))return {kind:'hatch'};
  if(/Supreme Geodes/.test(text))return {kind:'geode'};
  if(/Coin Pusher/.test(text))return {kind:'coin'};
  if(place)return {kind:'battle',places:[place]};
  if(/Korrina/.test(text))return {kind:'korrina'};
  return {kind:'other'};
}
