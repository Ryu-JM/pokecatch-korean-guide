// 지하통로 동굴의 한국어 이름과 나오는 타입. 타입은 게임에서 읽은 자료를 그대로 쓴다.
import targets from "./engine/data/win-targets.json" with {type:"json"};
const typeKo={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
export const caveNames={flooded:"침수 동굴",volcanic:"화산 동굴",crystal:"수정 동굴",dark:"어둠 동굴",ancient:"고대 동굴",galleries:"갱도",lush:"수풀 동굴",industrial:"공업 동굴",frozen:"빙결 동굴",ossuary:"유골 동굴",hideout:"아지트",meteor:"운석 동굴"};
export const caveTypes=Object.fromEntries(targets.underground.themes.map(t=>[t.key,t.types.map(x=>typeKo[x]).join(" · ")]));
export const caveLabel=key=>caveNames[key]?caveNames[key]+" ("+caveTypes[key].replaceAll(" · ","·")+")":key;
