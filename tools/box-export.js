// 북마크 안에 이 코드가 통째로 들어간다(box.js의 bookmark). 게임의 보안 정책이 다른 사이트의 스크립트를 막기 때문이다.
// 고치면 사용자가 북마크를 다시 만들어야 하므로 꼭 필요할 때만 고친다. 주석은 한 줄 전체로만 쓴다.
// 게임 탭에서 북마크로 실행된다. Box에 필요한 값만 골라 로드맵 사이트의 주소 # 뒤에 담아 연다.
// # 뒤의 내용은 서버로 전송되지 않으므로 Box는 이 브라우저 밖으로 나가지 않는다.
void (async()=>{
  const site=new URL("./box.html",document.currentScript?.src||"https://ryu-jm.github.io/pokecatch-korean-guide/tools/box-export.js").href;
  const el=(tag,style,text)=>{const e=document.createElement(tag);e.style.cssText=style;if(text)e.textContent=text;return e};
  // 저장 공간이 모자라면 게임은 포켓몬과 도감을 짧은 배열(fmt 2)로 저장한다.
  function unpackSave(s){
    if(s?.fmt!==2||!s.mz)return s;
    const {m=[],r=[],dx}=s.mz,out={...s,mons:m.map(e=>Array.isArray(e)?{uid:e[0],id:e[1],level:e[2],reg:r[e[4]],...e[7]}:e)};
    if(dx===1)out.dex=Object.fromEntries(Object.entries(s.dex??{}).map(([id,d])=>[id,Array.isArray(d)?{shiny:d[3]}:d]));
    return out;
  }
  try{
    if(location.origin!=="https://pokecatch-online.app")return alert("PokeCatch 게임 페이지에서 실행하세요.");
    const raw=localStorage.getItem("gachamon-save-v1");
    if(!raw)return alert("이 브라우저에서 게임 저장 데이터를 찾지 못했습니다.");
    const s=unpackSave(JSON.parse(raw)),stats=["atk","spa","def","spd","spe"],mons=[],run=s.candy?.run;
    const factoryUids=new Set(run?.mons?.map(e=>e.src)??[]),factoryIndices=[];
    function add(m,source){
      if(!m||m.lent)return;
      const reg=m.reg==="kanto2"?"johto":m.reg||"kanto",up={},index=mons.length;
      for(const k of stats)if(m.taste?.up?.[k])up[k]=Number(m.taste.up[k]);
      mons.push({id:Number(m.id),level:Number(m.level),rank:Number(m.rank??0),shiny:!!m.shiny,source,region:reg,away:reg===s.link?.to,up,h:stats.includes(m.taste?.h)?m.taste.h:"",ban:(m.ban??[]).filter(k=>typeof k==="string")});
      if(source==="box"&&m.uid!=null&&factoryUids.has(m.uid))factoryIndices.push(index);
    }
    for(const m of s.mons??[])add(m,"box");
    for(const slot of s.under?.slots??[])for(const m of slot.mons??[])add(m,"under");
    for(const item of s.pension?.mons??[])add(item.mon,"daycare");
    const shinyDex=Object.keys(s.dex??{}).filter(id=>s.dex[id]?.shiny).map(Number),under=s.under;
    const data={format:"pc-box-1",mons,shinyDex,autoSwitch:s.autoSwitch!==false,linkTo:s.link?.to??null};
    if(under)data.underground={extra:under.extra??0,slots:Math.max(1+(under.extra??0),under.slots?.length??0),best:under.best??0};
    if(run)data.factoryIndices=factoryIndices;

    const text=JSON.stringify(data);
    let bytes=new TextEncoder().encode(text),kind="j";
    if(typeof CompressionStream==="function"){
      bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());kind="z";
    }
    let bin="";for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const url=site+"#box="+kind+"."+btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    const opened=window.open(url,"_blank");
    if(opened)try{opened.opener=null}catch{}

    // 팝업이 막히거나 다른 기기로 옮길 때 쓰는 창
    document.getElementById("pokecatch-roadmap-export")?.remove();
    const panel=el("div","position:fixed;z-index:2147483647;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:420px;margin:auto;padding:20px;border-radius:20px;background:#fff;color:#15171c;box-shadow:0 8px 40px #0006;font:700 16px/1.5 system-ui,sans-serif;display:grid;gap:12px;text-align:left");
    panel.id="pokecatch-roadmap-export";
    const button="display:block;box-sizing:border-box;width:100%;min-height:48px;padding:12px;border:0;border-radius:14px;text-align:center;text-decoration:none;font:inherit;cursor:pointer;";
    const go=el("a",button+"background:#15171c;color:#fff","로드맵 사이트로 보내기");
    go.href=url;go.target="_blank";go.rel="noopener";
    const save=el("button",button+"background:#f4f5f7;color:#15171c","파일로 저장");
    save.type="button";
    save.onclick=()=>{
      const link=URL.createObjectURL(new Blob([text],{type:"application/json"})),a=document.createElement("a");
      a.href=link;a.download="pokecatch-box.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(link),30000);
    };
    const close=el("button",button+"background:none;color:#5a606c","닫기");
    close.type="button";close.onclick=()=>panel.remove();
    panel.append(el("div","",opened?"포켓몬 "+mons.length+"마리를 로드맵 사이트로 보냈어요. 사이트가 안 열렸으면 아래 버튼을 누르세요.":"포켓몬 "+mons.length+"마리를 읽었어요. 아래 버튼을 누르면 로드맵 사이트의 Box가 바뀌어요."),go,save,close);
    document.body.appendChild(panel);
  }catch(e){alert("Box 추출 실패: "+e.message)}
})();
