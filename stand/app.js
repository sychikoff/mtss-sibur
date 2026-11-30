"use strict";

(() => {
  const $ = id => document.getElementById(id);
  let stopOnNavigate = () => {};
  function navigate() {
    const alias={desk:"dispatch",project:"implementation"};
    const hash=location.hash.slice(1);
    const target=alias[hash] || hash;
    const active=target==="implementation"?"implementation":"simulation";
    stopOnNavigate();
    $("simulation").hidden=active!=="simulation";
    $("implementation").hidden=active!=="implementation";
    const section=["live","dispatch","shift","research","network"].includes(target)?$(target):null;
    if(section?.tagName==="DETAILS") section.open=true;
    for (const link of document.querySelectorAll(".mast nav a")) {
      if (link.hash === "#" + active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    document.title = (active==="implementation"?"Внедрение":"Имитация") + " · Двойник отгрузки ПСВ";
    requestAnimationFrame(()=>{if(section)section.scrollIntoView({block:"start"});else window.scrollTo(0,0);});
  }
  window.addEventListener("hashchange", navigate);
  // A repeated link to a manually collapsed section does not fire hashchange.
  document.addEventListener("click",event=>{
    const a=event.target.closest("a[href^='#']");
    if(a && a.hash && a.hash===location.hash) navigate();
  });
  navigate();
  const data = window.MTS_DISPATCH;
  if (!data || !Array.isArray(data.shift?.episodes) || !data.shift.episodes.length) {
    $("error").hidden = false;
    $("error").textContent = "Не удалось открыть результаты. Распакуйте весь конкурсный комплект в одну папку и откройте index.html рядом с каталогом research.";
    for (const el of document.querySelectorAll("#controls button, #controls input, #controls select, .player button, #seek")) el.disabled = true;
    return;
  }
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  const decimal = (n, digits=2) => Number(n).toLocaleString("ru-RU",{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const pct = n => decimal(n*100,0) + "%";
  function elapsed(seconds) {
    const s = Math.max(0,Math.round(seconds));
    return String(Math.floor(s/60)).padStart(2,"0") + ":" + String(s%60).padStart(2,"0");
  }
  const modeName = {base:"без геосигнала",geo:"с геосигналом"};
  const episodes = data.shift.episodes;
  const ids = ["А","Б"];
  const feature = Math.max(0,Math.min(episodes.length-1,Number(data.featuredIndex)||0));
  const state = {index:feature, mode:"base", t:0, speed:0, shift:false, shiftDone:false, running:false, last:0, raf:0};
  const current = () => episodes[state.index];
  const result = () => current().modes[state.mode];
  const duration = () => Math.max(...result().endS);
  const done = () => state.t >= duration()-0.001;
  const estimate = t => state.mode==="geo" ? t.etaGeoS : t.etaBaseS;

  function token(i) {
    return '<span class="token '+(i===0?"a":"b")+'">'+ids[i]+'</span>';
  }
  function summarizeShift() {
    const sum = name => episodes.reduce((acc,e) => acc+e.modes[name].waitS.reduce((a,b)=>a+b,0),0)/(2*episodes.length);
    const diff = sum("base")-sum("geo");
    return "Среднее ожидание по всем "+(2*episodes.length)+" машинам смены "+elapsed(sum(state.mode))+". Разница двух повторов "+decimal(diff,1)+" с на машину (база минус георежим).";
  }
  function research() {
    const e1=data.experiment1,e2=data.experiment2;
    $("split").textContent="Первые 20 дней для настройки, следующие 10 для проверки. В выборках "+decimal(e1.trainCount,0)+" и "+decimal(e1.testCount,0)+" поставок.";
    $("forecast-results").innerHTML=e1.rows.map(r=>"<tr><td>"+esc(r.name)+"</td><td>"+decimal(r.maeBaseS)+"</td><td>"+decimal(r.maeStatusS)+"</td><td>"+decimal(r.gainS)+"</td><td>"+decimal(r.ciS[0])+" … "+decimal(r.ciS[1])+"</td></tr>").join("");
    const allIncludeZero=e1.rows.every(r=>r.ciS[0]<=0 && r.ciS[1]>=0);
    $("forecast-finding").textContent=allIncludeZero ? "На проверочных днях доверительные интервалы во всех трёх схемах включают ноль. Один счётчик размещённых паллет не дал устойчивого улучшения." : "Интервалы рассчитаны по проверочным модельным дням. Положительное значение соответствует меньшей ошибке прогноза.";
    $("sample-count").textContent=decimal(e2.testPairs,0)+" пар × "+e2.repeats+" вариантов транспортной обстановки = "+decimal(e2.comparisons,0)+" парных сравнений.";
    $("geo-results").innerHTML=e2.rows.map(r=>"<tr><td>"+pct(r.staleRate)+"</td><td>"+pct(r.onTimeRate)+"</td><td>"+pct(r.permissionRate)+"</td><td>"+decimal(r.changedPct)+"%</td><td>"+decimal(r.waitSavedS)+"</td></tr>").join("");
    const main=e2.rows.find(r=>r.staleRate===.2 && r.onTimeRate===1 && r.permissionRate===.7);
    if(main) $("geo-finding").textContent="При 20% устаревших исходных прогнозов и своевременной доставке уточнений среднее ожидание снизилось на "+decimal(main.waitSavedS)+" с на машину. Условный 95% интервал по модельным дням от "+decimal(e2.mainCI.waitSavedS[0],1)+" до "+decimal(e2.mainCI.waitSavedS[1],1)+" с.";
  }
  function reason() {
    const e=current(),first=result().first,limit=data.assumptions.switchThresholdS;
    if(!e.permitted) return "Перевозчик не подтвердил возможность перестановки. Сохраняется исходный порядок подачи.";
    const [a,b]=e.trucks.map(t=>Math.max(estimate(t),t.readyEstimateS));
    if(first===1) return "Ожидаемая готовность груза и машины Б наступит на "+elapsed(a-b)+" раньше. Перевозчик допускает перестановку.";
    if(a<=b) return "По прогнозу заказ А и его машина будут готовы первыми. Исходная очередь сохраняется.";
    return "Преимущество Б составляет "+elapsed(a-b)+". Для перестановки нужно опережение более "+elapsed(limit)+".";
  }
  function vehicles() {
    $("vehicles").innerHTML=current().trucks.map((t,i)=>{
      const field=(title,value)=>"<div><small>"+title+"</small><b>"+value+"</b></div>";
      let html=field("Груз ожидается",elapsed(t.readyEstimateS))+field("Машина ожидается",elapsed(estimate(t)))+field("Паллет осталось",esc(t.remainingPallets)+" из "+esc(t.pallets));
      if(done()) {
        html+=field("Груз готов",elapsed(t.readyActualS))+field("Машина прибыла",elapsed(t.arrivalActualS))+field("Ожидание",elapsed(result().waitS[i]));
        const delta=current().modes.geo.waitS[i]-current().modes.base.waitS[i];
        const change=Math.abs(delta)<.5 ? "Без изменения" : (delta>0?"Дольше на ":"Меньше на ")+elapsed(Math.abs(delta));
        html+=field("Эффект геосигнала",change);
      }
      return '<div class="vehicle">'+token(i)+'<div><h3>Машина '+ids[i]+' <span class="ref">'+esc(t.receiptId)+'</span></h3><div class="vdata">'+html+'</div></div></div>';
    }).join("");
  }
  function events() {
    const e=current(),r=result();
    const log=[{at:0,txt:"Назначение зафиксировано. Первой вызвана машина "+ids[r.first]+"."}];
    if(state.mode==="geo" && e.trucks.some(t=>t.baseStale)) log.unshift({at:0,txt:"Доступно уточнение прибытия по геосигналу."});
    for(const [i,t] of e.trucks.entries()) {
      log.push({at:t.readyActualS,txt:"Подтверждено размещение груза "+ids[i]+"."},{at:t.arrivalActualS,txt:"Машина "+ids[i]+" прибыла."},{at:r.startS[i],txt:"Началась погрузка машины "+ids[i]+"."},{at:r.endS[i],txt:"Погрузка машины "+ids[i]+" завершена."});
    }
    log.sort((a,b)=>a.at-b.at);
    const visible=log.filter(l=>l.at <= state.t+.0001);
    $("events").innerHTML=visible.map(l=>"<li><time>"+elapsed(l.at)+"</time><span>"+l.txt+"</span></li>").join("");
    if(state.running) $("events").scrollTop=$("events").scrollHeight;
  }
  function truckPositions() {
    for(const [i,t] of current().trucks.entries()) {
      const n=$("truck"+i), now=state.t, start=result().startS[i], end=result().endS[i];
      const lane=i===0?36:65;
      let x=10+Math.min(1,now/Math.max(1,t.arrivalActualS))*43, y=lane;
      if(now>=start){
        const progress=Math.min(1,(now-start)/Math.min(40,end-start));
        x=53+progress*21; y=lane+(50-lane)*progress;
      }
      if(now>=end){x=88;y=50}
      n.style.left=x+"%";n.style.top=y+"%";n.classList.toggle("departed",now>=end);
    }
  }
  function frame() {
    const complete=done();
    $("map-clock").textContent=elapsed(state.t);
    // The slider exposes only normalized progress before the fact is revealed.
    $("seek").max="1000";
    $("seek").value=String(Math.round(1000*state.t/duration()));
    $("seek").setAttribute("aria-valuetext",elapsed(state.t));
    $("end-label").textContent=complete?elapsed(duration()):"по ходу повтора";
    $("metric").textContent=complete ? elapsed(result().meanWaitS) : "После повтора";
    $("metric-note").textContent=complete?"Среднее по двум машинам в этом назначении":"От прибытия машины до начала её погрузки";
    $("pair-compare").hidden=!complete;
    if(complete) $("pair-compare").textContent="Без геосигнала "+elapsed(current().modes.base.meanWaitS)+" · С геосигналом "+elapsed(current().modes.geo.meanWaitS);
    $("play-label").textContent=state.running?"Пауза":complete?"Повторить эпизод":state.t>0?"Продолжить":"Показать эпизод";
    $("episode-play").classList.toggle("playing",state.running);
    $("shift-label").textContent="Повторить смену";
    $("finish").firstChild.textContent=state.shift?"К итогу смены ":"К итогу ";
    $("shift-result").hidden=!state.shiftDone;
    if(state.shiftDone) $("shift-result").textContent=summarizeShift();
    truckPositions(); events();
    if(complete!==frame.wasComplete){vehicles();frame.wasComplete=complete}
  }
  function render() {
    $("episode").value=String(state.index);
    $("prev").disabled=state.index===0;$("next").disabled=state.index===episodes.length-1;
    $("order").innerHTML=token(result().first)+'<span class="arrow" aria-hidden="true">→</span>'+token(1-result().first);
    $("order").setAttribute("aria-label","Первой машина "+ids[result().first]+", второй "+ids[1-result().first]);
    $("reason").textContent=reason();
    const when=current().trucks.map(t=>Math.max(estimate(t),t.readyEstimateS));
    const scale=Math.max(...when,1);
    $("availability").innerHTML=when.map((s,i)=>'<div class="availability-row"><b>'+ids[i]+'</b><span class="availability-track" aria-hidden="true"><i style="width:'+Math.round(s/scale*100)+'%"></i></span><time>'+elapsed(s)+'</time></div>').join("");
    vehicles();frame.wasComplete=done();frame();
  }
  function stop(){
    if(state.raf) cancelAnimationFrame(state.raf);
    state.raf=0;state.running=false;
  }
  stopOnNavigate=()=>{stop();frame()};
  function setPair(i){
    stop();state.index=i;state.t=0;state.shift=false;state.shiftDone=false;render();
  }
  function tick(ts) {
    if(!state.running) return;
    const dt=Math.max(0,ts-state.last);
    state.last=ts;state.t=Math.min(duration(),state.t+dt*state.speed/1000);frame();
    if(done()){
      if(state.shift && state.index<episodes.length-1){
        state.index++;state.t=0;state.speed=duration()/2.15;render();
      }else{
        const wasShift=state.shift;stop();state.shift=false;state.shiftDone=wasShift;frame();
        $("announcer").textContent=wasShift?summarizeShift():"Эпизод завершён. Среднее ожидание "+elapsed(result().meanWaitS)+".";
        return;
      }
    }
    state.raf=requestAnimationFrame(tick);
  }
  function start(whole){
    stop();state.shift=whole;state.shiftDone=false;
    if(whole){state.index=0;state.t=0}
    else if(done())state.t=0;
    state.running=true;state.speed=duration()/(whole?2.15:8);
    state.last=performance.now();render();state.raf=requestAnimationFrame(tick);
    $("announcer").textContent=whole?"Начался повтор всех назначений смены, "+modeName[state.mode]+".":"Начался показ движения и погрузки.";
  }
  for(let i=0;i<episodes.length;i++){
    const opt=document.createElement("option");opt.value=i;
    opt.textContent=String(i+1).padStart(2,"0")+" / "+episodes.length+(i===feature?" · меняется порядок подачи":"");
    $("episode").append(opt);
  }
  $("episode").addEventListener("change",()=>setPair(Number($("episode").value)));
  $("prev").addEventListener("click",()=>setPair(Math.max(0,state.index-1)));
  $("next").addEventListener("click",()=>setPair(Math.min(episodes.length-1,state.index+1)));
  for(const radio of document.querySelectorAll('input[name="mode"]')){
    radio.addEventListener("change",()=>{state.mode=radio.value;setPair(state.index);$("announcer").textContent="Те же машины, режим "+modeName[state.mode]+". Эпизод начнётся с момента решения.";});
  }
  $("episode-play").addEventListener("click",()=>{
    if(state.running){stop();frame();return}
    if(state.shift){state.running=true;state.last=performance.now();state.raf=requestAnimationFrame(tick);frame();return}
    start(false);
  });
  $("shift-play").addEventListener("click",()=>start(true));
  $("finish").addEventListener("click",()=>{
    stop();state.shiftDone=state.shift;
    if(state.shift)state.index=episodes.length-1;
    state.shift=false;state.t=duration();render();
    $("announcer").textContent=state.shiftDone?summarizeShift():"Эпизод завершён. Среднее ожидание "+elapsed(result().meanWaitS)+".";
  });
  $("seek").addEventListener("input",()=>{
    stop();state.shift=false;state.shiftDone=false;state.t=Number($("seek").value)/1000*duration();frame();
  });
  research();render();
})();
