// 계산 진행 표시. 몇 퍼센트인지, 무엇을 계산하는지, 얼마나 지났는지를 보여준다.
// 새 소식이 뜸한 단계에서도 막대의 빛과 지난 시간이 계속 움직여서 멈추지 않았다는 것을 알 수 있다.
const SLOW=15000;
export function track(el,phases,{note=""}={}){
  el.innerHTML='<div class="calc"><div class="calc-head"><strong>0%</strong><p role="status"></p></div><div class="calc-bar" role="progressbar" aria-label="계산 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><p class="calc-time"><span>0초째</span></p></div>';
  const root=el.firstElementChild,big=root.querySelector("strong"),now=root.querySelector("[role=status]"),bar=root.querySelector(".calc-bar"),time=root.querySelector(".calc-time");
  const started=performance.now();let at=0,moved=started;
  const say=text=>{if(text&&now.textContent!==text)now.textContent=text};
  const clock=()=>{
    if(!root.isConnected)return clearInterval(timer);
    const t=performance.now(),s=Math.floor((t-started)/1000);
    time.textContent=(s<60?s+"초째":Math.floor(s/60)+"분 "+s%60+"초째")+(t-moved>SLOW?" · 이 단계는 조금 오래 걸려요. 계속 계산하고 있어요.":note?" · "+note:"");
  };
  const timer=setInterval(clock,500);
  // value는 0~1, phases는 [어디까지, 하는 일] 목록이다. 진행률은 뒤로 가지 않는다.
  const set=(value,text)=>{
    const next=Math.min(.99,Math.max(at,value||0));if(next>at)moved=performance.now();at=next;
    const pct=Math.floor(at*100);big.textContent=pct+"%";bar.setAttribute("aria-valuenow",pct);bar.firstElementChild.style.width=at*100+"%";
    say(text||phases.find(([until])=>at<until)?.[1]||phases.at(-1)[1]);
  };
  set(0);clock();
  return set;
}
