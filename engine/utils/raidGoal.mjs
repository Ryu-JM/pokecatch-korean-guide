export const GOAL=80; // 승률 80%면 깰 수 있다고 본다
// 모두 랭크 5인 가장 센 파티로도 승률이 90%(max)에 못 미치는 레이드는 그 승률보다 15%p쯤 낮은 값을 목표로 삼는다. 둘 다 %다.
// 가진 포켓몬의 맛 취향이 다르면 가장 센 파티의 승률이 그대로 나오지 않아서 여유를 둔다.
export const goalOf=max=>max==null||max>=90?GOAL:Math.max(5,Math.floor((max-15)/5)*5);
