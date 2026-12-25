const ko=s=>{let t=String(s??"");const rules=[
["对战塔 75 层以上商店 250 BP 兑换，百变怪最多存 4 颗（每颗作用于下 1 颗蛋）","배틀타워 75층 이상 상점에서 250 BP로 교환. 메타몽은 최대 4개까지 보관할 수 있으며, 열매 1개당 다음 알 1개에 효과가 적용됩니다."],
["主攻或速度单项最高 ×1.20（+20%）","주력 공격 또는 스피드 단일 능력치 최대 ×1.20(+20%)"],
["培育屋产糖果效率 ×10；普通宠孵蛋易获取","키우미집 사탕 생산 효율 ×10 · 일반 포켓몬은 알 부화로 획득 가능"],
["普通宠孵蛋易获取","일반 포켓몬은 알 부화로 획득 가능"],
["对战塔商店 20 BP 换口味糖，性价比极高","배틀타워 상점에서 20 BP로 맛 사탕 교환 · 효율이 높음"],
["突破精英 I 骑拉帝纳/捷克罗姆硬门槛关键档","엘리트 I 기라티나·제크로무 공략의 핵심 성장 단계"],
["突破精英 III/IV 盖诺赛克特硬门槛，解锁全卡带","엘리트 III·IV 게노세크트 공략의 핵심 조건 · 모든 카세트 해금"],
["终局高层对战塔 / 地下大洞窟深层冲榜","최종 단계 배틀타워 고층 및 지하 대동굴 심층 도전"],
["高难精英 IV/V 速刷与世界 Boss 冲分","고난도 엘리트 IV·V 반복 공략 및 월드보스 점수 경쟁"],
["全属性直接翻倍；每阶升级经验需求 ×1.5","모든 능력치 2배 · 랭크 단계마다 레벨업 경험치 요구량 ×1.5"],
["全属性 ×1.10（+10%）","전체 능력치 ×1.10(+10%)"],
["全属性 ×1.15（+15%）","전체 능력치 ×1.15(+15%)"],
["全属性 ×1.32（+32.3%）","전체 능력치 ×1.32(+32.3%)"],
["全属性 ×1.52（+52.1%）","전체 능력치 ×1.52(+52.1%)"],
["全属性 ×1.75（+74.9%）","전체 능력치 ×1.75(+74.9%)"],
["全属性 ×2.01（+101.1%）","전체 능력치 ×2.01(+101.1%)"],
["地下宝石 Rank 5（满阶）","지하 주얼 랭크 5(최대 단계)"],
["地下宝石 Rank 1","지하 주얼 랭크 1"],
["地下宝石 Rank 2","지하 주얼 랭크 2"],
["地下宝石 Rank 3","지하 주얼 랭크 3"],
["地下宝石 Rank 4","지하 주얼 랭크 4"],
["异色（闪光）","이로치"],
["满口味性格（Taste）","맛 취향 최대 성격(Taste)"],
["击败华蓝道馆（小霞，蓝色徽章）后解锁","관동 블루체육관(이슬·블루 배지) 클리어 후 해금"],
["1 / 512（0.195%，野生 4 倍）","1 / 512(0.195%, 야생의 4배)"],
["1 / 16（6.25%，亲代含异色）","1 / 16(6.25%, 부모 중 이로치 포함)"],
["1 / 8（12.5%，异色亲代 + 百变怪喂靛莓果 ×2）","1 / 8(12.5%, 이로치 부모 + 메타몽에게 벨루열매 급여 시 확률 2배)"],
["多边形","폴리곤"],
["多边兽","폴리곤"],
["沙铃仙人掌","마라카치"],
["钥圈儿","클레피"],
["对战塔","배틀타워"],
["培育屋","키우미집"],
["野生","야생"],
["百变怪","메타몽"],
["靛莓果","벨루열매"],
["骑拉帝纳","기라티나"],
["捷克罗姆","제크로무"],
["盖诺赛克特","게노세크트"],
["地下宝石","지하 주얼"],
["全属性","전체 능력치"],
["突破精英","엘리트"],
["换口味糖","맛 사탕"],
["商店","상점"],
["兑换","교환"],
["层","층"],
["颗","개"],
["；"," · "],
["，",", "],
["（","("],
["）",")"]
];for(const [from,to] of rules)t=t.split(from).join(to);return t;};
fetch("../data/priority.json").then(r=>{if(!r.ok)throw Error("성장 데이터를 불러오지 못했습니다.");return r.json();}).then(p=>{
document.querySelector("#cards").innerHTML=p.growthTable.map(x=>'<article class="card"><b>'+ko(x.item)+'</b><h3>'+ko(x.statMult)+'</h3><p class="muted">'+ko(x.extra)+'</p></article>').join("");
const m=p.pensionMechanics;
document.querySelector("#unlock").innerHTML='<b>해금 조건:</b> '+ko(m.unlock);
const items=[["야생 이로치 확률",m.wildShinyRate],["기본 알 이로치 확률",m.eggBaseShinyRate],["이로치 부모 포함 알",m.eggShinyParentRate],["이로치 부모 + 벨루열매",m.eggShinyParentWithBerry],["알 생성 시간",m.eggTimeHours+"시간"],["알 부화 시간",m.hatchTimeHours+"시간"],["키우미집 사탕 생산 주기",m.candyIntervalMin+"분"]];
document.querySelector("#breeding").innerHTML=items.map(([a,b])=>'<article class="card"><span>'+a+'</span><div class="rate">'+ko(b)+'</div></article>').join("");
document.querySelector("#berry").innerHTML='<b>벨루열매 획득 및 사용</b><p>'+ko(m.belueBerrySource)+'</p>';
document.querySelector("#noEgg").innerHTML=m.noEggNames.map(n=>'<span class="pill">'+ko(n)+'</span>').join(" ");
const names={common:"흔함",uncommon:"조금 드묾",rare:"드묾",legendary:"전설"};
document.querySelector("#gemCosts").innerHTML=Object.entries(m.gemShardCostByRarity).map(([k,v])=>'<tr><td>'+names[k]+'</td><td><b>'+v.toLocaleString("ko-KR")+'</b></td></tr>').join("");
}).catch(e=>{document.querySelector("#cards").textContent=e.message;document.querySelector("#breeding").textContent="데이터를 표시할 수 없습니다.";});