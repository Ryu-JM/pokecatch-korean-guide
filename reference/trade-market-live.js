// 교환 시장 추가 계산기: 시간대별 시장 속도와 이로치 등록 판정 일정을 표시한다.
(async () => {
  const root = document.querySelector('.market-page');
  if (!root) return;
  const detail = document.createElement('section');
  detail.className = 'panel';
  detail.innerHTML = `
    <h2>이로치 등록 대기·판정 일정</h2>
    <p class="muted">선택한 교환 조합의 첫 판정 예상 범위와 이후 판정 시점을 계산합니다. 실제 거래 성사 여부를 조회하는 기능은 아니며, 게임의 판정 결과를 보장하지 않습니다.</p>
    <div class="market-status">
      <div>첫 판정 예상<strong id="tm-first">-</strong></div>
      <div>등록 만료<strong id="tm-expire">-</strong></div>
      <div>최종 보장 조건<strong id="tm-guarantee">-</strong></div>
    </div>
    <p id="tm-message" class="muted" role="status"></p>
    <div style="overflow-x:auto"><table class="data-table" id="tm-stages" style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th>경과 시간</th><th>판정 시점(UTC)</th><th>시장</th><th>단일 판정 임계값</th></tr></thead><tbody></tbody></table></div>
  `;
  const before = root.querySelector('#details')?.parentElement;
  if (before) before.after(detail); else root.append(detail);
  const $ = id => document.getElementById(id);
  const fmtElapsed = ms => {
    const n = Math.max(0, Math.round(ms / 60000));
    return n < 60 ? n + '분' : Math.floor(n / 60) + '시간 ' + n % 60 + '분';
  };
  const fmtUtc = ms => new Date(ms).toISOString().slice(5,16).replace('T',' ') + ' UTC';
  const fmtPct = n => (n * 100).toFixed(2) + '%';
  let data;
  try {
    const response = await fetch('../data/trade-market.json');
    if (!response.ok) throw new Error('시장 데이터 파일을 읽지 못했습니다.');
    data = await response.json();
  } catch (error) {
    $('tm-message').textContent = error.message;
    return;
  }
  const {rules, species} = data;
  const byId = new Map(species.map(p => [p.id, p]));
  const keys = ['한산','평온','활발','호황'];
  const hourMs = 3600000, minuteMs = 60000;
  const golden = new Set((rules.SHINY_GOLDEN || []).map(s => Date.parse(s + ':00:00Z')));
  function hourlyRoll(hour) {
    let hash = 2166136261;
    for (const ch of 'mood:' + hour) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    const seed = (hash + 1831565813) | 0;
    const a = Math.imul(seed ^ (seed >>> 15), seed | 1);
    const b = a ^ (a + Math.imul(a ^ (a >>> 7), a | 61));
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
  }
  function tierAt(ms) {
    const hour = Math.floor(ms / hourMs);
    if (golden.has(hour * hourMs)) return {index:3,accept:3,speed:2.5};
    let roll = hourlyRoll(hour);
    for (let i=0;i<rules.SHINY_MOOD.length;i++) {
      const [weight,accept,speed] = rules.SHINY_MOOD[i];
      if (roll < weight) return {index:i,accept,speed};
      roll -= weight;
    }
    return {index:1,accept:1,speed:1};
  }
  function demand(giveId,wantId,ivs) {
    const give=byId.get(giveId), want=byId.get(wantId);
    if(!give || !want) throw new Error('선택한 포켓몬 데이터를 찾을 수 없습니다.');
    if(give.tier!==want.tier) throw new Error('같은 희귀도끼리만 이로치 교환할 수 있습니다.');
    if((data.noShiny||[]).includes(giveId)||(data.noShiny||[]).includes(wantId)) throw new Error('이 형태는 이로치 교환 대상이 아닙니다.');
    if((data.noRequest||[]).includes(wantId)) throw new Error('받을 포켓몬으로 지정할 수 없는 형태입니다.');
    const ivFactor = ivs ? .9 + .2 * (ivs.reduce((a,b)=>a+b,0) / 186) : 1;
    const giveScore=(byId.get(give.baseId||giveId)?.score ?? give.score)*ivFactor;
    const wantScore=byId.get(want.baseId||wantId)?.score ?? want.score;
    const delay=Math.max(rules.MIN, rules.BASE*Math.pow(wantScore/giveScore,rules.K));
    const rank=delay>rules.MAX?0:delay<=5?3:delay<=20?2:1;
    return {delay,rank};
  }
  function schedule(rank,delay,now,jitter) {
    const life=rules.SHINY_LIFE*minuteMs, expires=now+life, cutoff=expires-5*minuteMs;
    const target=rank?now+rules.SHINY_TARGET[rank]*minuteMs:null;
    const guarantee=rules.SHINY_SURE[rank]?Math.min(target,cutoff):null;
    if(rank===0) return {expires,guarantee,first:null,stages:[]};
    const first=Math.max(rules.SHINY_MIN,delay*rules.SHINY_SLOW);
    const speed=tierAt(now).speed;
    const firstAt=x=>now+first*(1+(x*2-1)*rules.JITTER)*minuteMs/speed;
    const firstRange=[firstAt(0),firstAt(1)];
    let at=now; const stages=[];
    for(let i=0;i<1000;i++){
      const market=tierAt(at);
      at=i===0?firstAt(jitter):at+rules.SHINY_TICK[rank]*minuteMs/market.speed;
      if(guarantee!==null && at>guarantee){stages.push({at:guarantee,market,threshold:1,guaranteed:true});break;}
      if(at>cutoff) break;
      const afterTarget=at>target;
      const threshold=Math.max(rules.SHINY_TICK_P[rank],rules.SHINY_TICK_FIRST[rank]*Math.pow(rules.SHINY_TICK_DECAY,i))*(afterTarget?rules.SHINY_AFTER:1);
      stages.push({at,market,threshold,guaranteed:false});
    }
    return {expires,guarantee,first:firstRange,stages};
  }
  function render() {
    const giveId=Number($('give')?.value), wantId=Number($('want')?.value);
    const custom=$('custom')?.checked;
    const ivs=custom?[...document.querySelectorAll('#ivs [data-iv]')].map(x=>Number(x.value)):null;
    const body=$('tm-stages').querySelector('tbody');
    body.replaceChildren();
    try {
      if ($('shiny')?.value === 'false') throw new Error('상세 판정 일정은 이로치 교환에만 적용됩니다. 일반 교환은 기존 안내를 참고하세요.');
      if(!Number.isInteger(giveId)||!Number.isInteger(wantId)) throw new Error('포켓몬을 선택하세요.');
      if(ivs && ivs.some(x=>!Number.isInteger(x)||x<0||x>31)) throw new Error('개체값은 0~31 정수여야 합니다.');
      const d=demand(giveId,wantId,ivs), now=Date.now(), s=schedule(d.rank,d.delay,now,.5);
      const quest = (data.quest || []).includes(giveId) || (data.quest || []).includes(wantId);
      $('tm-first').textContent=s.first?fmtElapsed((s.first[0]+s.first[1])/2-now):'판정 기회 없음';
      $('tm-expire').textContent=fmtUtc(s.expires);
      $('tm-guarantee').textContent=s.guarantee?'최대 '+fmtElapsed(s.guarantee-now):'보장 없음';
      $('tm-message').textContent=(quest?'주의: 해당 포켓몬은 퀘스트 해금 조건을 먼저 확인하세요. ':'')+(d.rank===0?'요구 가치가 너무 높아 60분 기준 수요 등급을 얻지 못했습니다.':d.rank===3?'최고 수요 등급입니다. 다만 등록 조건과 일일 한도를 확인하세요.':'각 판정은 독립적인 최종 확률이 아닙니다. 아래 임계값을 누적 승률로 곱하지 마세요.');
      for(const stage of s.stages){
        const tr=document.createElement('tr');
        const vals=[fmtElapsed(stage.at-now),fmtUtc(stage.at),stage.guaranteed?'보장':keys[stage.market.index]+' ×'+stage.market.speed,stage.guaranteed?'보장':fmtPct(stage.threshold)];
        for(const value of vals){const td=document.createElement('td');td.textContent=value;tr.append(td);}
        body.append(tr);
      }
      if(!s.stages.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='표시할 판정 일정이 없습니다.';tr.append(td);body.append(tr);}
    } catch(error) {
      $('tm-first').textContent='-';$('tm-expire').textContent='-';$('tm-guarantee').textContent='-';$('tm-message').textContent=error.message;body.replaceChildren();
    }
  }
  for(const id of ['give','want','shiny','custom']) $(id)?.addEventListener('change',render);
  document.querySelectorAll('#ivs [data-iv]').forEach(x=>x.addEventListener('input',render));
  render();
})();
