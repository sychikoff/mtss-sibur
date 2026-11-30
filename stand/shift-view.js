"use strict";

(() => {
  const el = id => document.getElementById(id);
  const published = window.MTS_SHIFT;
  let study = published;
  if (!study?.examples?.[study.primaryScenario]?.variants || !study.scenarios?.length) {
    el("gate-error").hidden = false;
    return;
  }
  const rub = new Intl.NumberFormat("ru-RU", {minimumFractionDigits:2, maximumFractionDigits:2});
  const num = (n, decimals = 0) => n.toLocaleString("ru-RU", {minimumFractionDigits:decimals, maximumFractionDigits:decimals});
  const plural = new Intl.PluralRules("ru-RU");
  const tripCount = n => num(n)+" "+({one:"рейс",few:"рейса",many:"рейсов"}[plural.select(n)] || "рейса");
  const millions = n => rub.format(n);
  const costFormat = value => {
    const digits = Math.abs(value) > 0 && Math.abs(value) < 0.001 ? 6 : 3;
    return num(value, digits);
  };
  const span = (ci, format = millions) => ci.map(n => format(n)).join(" … ");
  const initialLoad = study.scenarios.find(s => s.id === window.MTS_NETWORK?.defaults.scenario)
    || study.scenarios.find(s => s.id === study.primaryScenario);
  let example = study.examples[initialLoad.id];
  const clock = minute => {
    const total = example.openingHour * 60 + Math.floor(minute + 1e-8);
    const t = ((total % 1440) + 1440) % 1440;
    const stamp = [Math.floor(t / 60), t % 60].map(n => String(n).padStart(2, "0")).join(":");
    const days = Math.floor(total / 1440);
    return days ? stamp + " (" + (days > 0 ? "+" : "") + days + ")" : stamp;
  };
  const modules = [
    {bit:1, title:"Готовность груза", detail:"Статус заказа и электронная сверка."},
    {bit:2, title:"Управление окнами", detail:"Выбор следующего допустимого рейса."},
    {bit:4, title:"Резерв транспорта", detail:"Предварительный вызов замены."},
    {bit:8, title:"Геосигнал МТС", detail:"Уточнение прибытия машины в пути."}
  ];
  const tripsOf = mask => example.variants[mask].timeline;
  let end = 0, yMax = 2, seriesByMask = {}, logs = {};
  const state = {mask:15, scenario:initialLoad, minute:0, playing:false, frame:0, marked:-1, previous:0};
  const moduleInputs = [];
  let settings, custom = null, lastPreset = initialLoad.id, updateNetwork=()=>{};
  const selectors=()=>[el("gate-load"),el("gate-fin-load")];

  function line(container, tag, content) {
    const child = document.createElement(tag);
    child.textContent = content;
    container.append(child);
    return child;
  }
  function tableRow(body, cells) {
    const tr = document.createElement("tr");
    cells.forEach(value => line(tr, "td", value));
    body.append(tr);
  }
  function drawControls() {
    for (const m of modules) {
      const wrapper = document.createElement("label");
      wrapper.className = "gate-module";
      const input = document.createElement("input");
      input.type = "checkbox"; input.value = m.bit; input.checked = true;
      wrapper.append(input);
      line(wrapper, "b", m.title);
      line(wrapper, "small", m.detail);
      input.addEventListener("change", () => { setMask(moduleInputs.reduce((n, item) => n + (item.checked ? Number(item.value) : 0), 0)); });
      el("gate-modules").append(wrapper);
      moduleInputs.push(input);
    }
    el("gate-preset").addEventListener("change", e => setMask(Number(e.target.value)));
    for (const options of selectors()) {
      for (const scenario of study.scenarios) {
        const opt = document.createElement("option");
        opt.value = scenario.id;
        opt.textContent = scenario.label;
        opt.selected = scenario === initialLoad;
        options.append(opt);
      }
      options.add(new Option("Настроить свою смену…", "configure"));
      options.addEventListener("change", () => {
        if(options.value==="configure"){
          options.value=state.scenario.id;
          settings.open();return;
        }
        selectScenario(options.value);
      });
    }
    el("gate-best").addEventListener("click",()=>{
      setMask(bestRow().mask);
      el("gate-modules").scrollIntoView({block:"center"});
      moduleInputs[0].focus({preventScroll:true});
    });
    el("gate-price-profile").addEventListener("change", detentionComparison);
    el("gate-capture").addEventListener("change", detentionComparison);
    configureTariffs();
  }
  function configureTariffs() {
    const detention = study.detention;
    if (detention) {
      const options = el("gate-price-profile");
      const current = options.value || "perm";
      options.replaceChildren();
      for (const [id, profile] of Object.entries(detention.profiles)) {
        if (detention.scenarios[state.scenario.id].full.profiles[id]) {
          options.add(new Option(profile.label, id));
        }
      }
      if (detention.scenarios[state.scenario.id].full.profiles.market_extra) {
        options.add(new Option("Рыночный тариф с дополнительным временем", "market_extra"));
      }
      options.add(new Option("Стоимость высвобожденных машино-часов", "capacity"));
      options.value = [...options.options].some(o=>o.value===current) ? current : "perm";
      const capture = el("gate-capture");
      capture.replaceChildren();
      for (const fraction of [...new Set([0, 0.25, 0.5, 1, detention.resource.capture])].sort((a,b) => a-b)) {
        capture.add(new Option(fraction.toLocaleString("ru-RU",{style:"percent",maximumFractionDigits:4}), String(fraction)));
      }
      capture.value = String(detention.resource.capture);
    }
  }
  function selectScenario(id, fresh=false) {
    const previous=study;
    if(id==="custom" && custom) {
      study=custom.study;
      if(!fresh) settings.restore(custom.values);
    } else {
      study=published;lastPreset=id;
      settings.setPreset(published.scenarios.find(s=>s.id===id).trips);
    }
    state.scenario=study.scenarios.find(s=>s.id===id);
    selectors().forEach(select=>{select.value=id;});
    if(study!==previous || fresh) configureTariffs();
    const hidePublished=id==="custom";
    document.querySelectorAll("[data-published-downloads]").forEach(box=>{box.hidden=hidePublished;});
    el("gate-custom-downloads").hidden=!hidePublished;
    if(fresh){state.minute=end;state.marked=-1;}
    loadExample();update(true);financials();updateNetwork();
  }
  function customResult(data, values) {
    if(custom) custom.files.forEach(url=>URL.revokeObjectURL(url));
    const rows=data.scenarios[0].rows;
    const files=[
      URL.createObjectURL(new Blob([JSON.stringify({values,study:data},null,2)],{type:"application/json;charset=utf-8"})),
      URL.createObjectURL(new Blob(["\ufeff"+exportRows(rows)],{type:"text/csv;charset=utf-8"}))
    ];
    custom={study:data,values,files};
    el("gate-custom-json").href=files[0];el("gate-custom-csv").href=files[1];
    for(const select of selectors()) {
      let option=[...select.options].find(o=>o.value==="custom");
      if(!option){option=new Option("","custom");select.add(option,select.options.length-1);}
      option.textContent=data.scenarios[0].label;
    }
    selectScenario("custom",true);
  }
  function exportRows(rows) {
    const cols=["mask","annual_trips","wait_min_per_trip","p95_wait_min","max_queue","late_trips","urgent_calls",
      "scheduled_calls","overtime_min","gross_m","running_cost_m","net_m","year1_m"];
    const header=["Модульная маска","Рейсов в год","Ожидание на рейс, мин","P95 ожидания в смене, мин","Пиковая очередь, машин",
      "Вне окна, рейсов","Срочные подачи","Плановые замены","Завершение после смены, мин","Валовая экономия, млн ₽/год",
      "Эксплуатация, млн ₽/год","Эффект после расходов, млн ₽/год","Первый год с подключением, млн ₽"];
    return [header,...rows.map(row=>cols.map(key=>String(row[key]).replace(".",",")))].map(cells=>cells.join(";")).join("\r\n");
  }
  function setMask(mask) {
    stop();
    state.mask = mask;
    moduleInputs.forEach(item => { item.checked = Boolean(Number(item.value) & mask); });
    el("gate-preset").value = [0,7,15].includes(mask) ? String(mask) : "custom";
    update(true);
    financials();
    manifest();
  }
  function manifest(){
    if(!el("gate-manifest").open)return;
    const body=document.createDocumentFragment();
    for(const row of tripsOf(state.mask)) {
      tableRow(body,[tripName(row.trip),clock(row.slot_min),clock(row.ready_min),clock(row.arrival_min),
        clock(row.start_min),clock(row.end_min),num(row.wait_min,1),row.urgent?"Срочная замена":row.scheduled?"Плановая замена":"Штатная"]);
    }
    el("gate-trips").replaceChildren(body);
  }
  el("gate-manifest").addEventListener("toggle",manifest);
  function countQueue(rows, minute) {
    return rows.filter(r => r.arrival_min <= minute && r.start_min > minute).length;
  }
  function queueSeries(rows) {
    const steps = new Map();
    for (const r of rows) {
      steps.set(r.arrival_min, (steps.get(r.arrival_min) || 0) + 1);
      steps.set(r.start_min, (steps.get(r.start_min) || 0) - 1);
    }
    const sorted = [...steps].sort((a,b) => a[0] - b[0]);
    let waiting = 0;
    return sorted.map(([minute, delta]) => {waiting += delta; return [minute, waiting];});
  }
  function loadExample(){
    stop();
    const wasFinished=state.minute>=end;
    example=study.examples[state.scenario.id];
    end=Math.ceil(Math.max(example.shiftMinutes,...Object.values(example.variants).flatMap(v=>v.timeline.map(t=>t.end_min))));
    state.minute=wasFinished?end:Math.min(end,state.minute);
    seriesByMask=Object.fromEntries(Object.entries(example.variants).map(([m,v])=>[m,queueSeries(v.timeline)]));
    yMax=Math.max(2,...Object.values(seriesByMask).flatMap(points=>points.map(p=>p[1])));
    logs=Object.fromEntries(Object.entries(example.variants).map(([m,v])=>[m,buildLog(v.timeline)]));
    el("gate-seek").max=String(end);
    el("gate-open").textContent=clock(0);
    el("gate-end").textContent=clock(end);
    el("gate-day-note").textContent="Общий поток из "+tripsOf(0).length+" рейсов. Окно погрузки "+clock(0)+" - "+clock(example.shiftMinutes)+". После закрытия график продолжается до завершения последнего сравниваемого варианта.";
    manifest();
  }
  function plot() {
    const canvas = el("gate-chart");
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 8 || h < 8) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const box = {left:32, right:w-24, top:24, bottom:h-30};
    const x = t => box.left + (box.right-box.left)*t/end;
    const y = n => box.bottom - (box.bottom-box.top)*n/yMax;
    ctx.font = "11px Consolas, monospace"; ctx.lineWidth = 1;
    ctx.textAlign = "right";
    const step = Math.max(1,Math.ceil(yMax/4));
    for(let n=0; n<=yMax; n+=step) {
      ctx.strokeStyle = "#425956"; ctx.fillStyle = "#c0cec7";
      ctx.beginPath();ctx.moveTo(box.left, y(n));ctx.lineTo(box.right, y(n));ctx.stroke();
      ctx.fillText(n,box.left-8,y(n)+4);
    }
    ctx.textAlign = "center";
    const labelWidth=w>500?80:95;
    const desired=end/Math.max(2,Math.floor((box.right-box.left)/labelWidth));
    const xStep=[15,30,60,120,180,360,720,1440].find(x=>x>=desired) || Math.ceil(desired/1440)*1440;
    for(let t=0; t<=end; t+=xStep) {
      ctx.strokeStyle = "#344d48"; ctx.fillStyle = "#c0cec7";
      ctx.beginPath();ctx.moveTo(x(t),box.top);ctx.lineTo(x(t),box.bottom);ctx.stroke();
      ctx.fillText(clock(t),x(t),box.bottom+18);
    }
    function graph(mask, color, dashed, offset) {
      let n = countQueue(tripsOf(mask),0);
      ctx.beginPath();ctx.moveTo(x(0),y(n)+offset);
      for (const [t,now] of seriesByMask[mask]) {
        if (t <= 0) continue;
        if (t > state.minute) break;
        ctx.lineTo(x(t),y(n)+offset);ctx.lineTo(x(t),y(now)+offset);
        n = now;
      }
      ctx.lineTo(x(state.minute),y(n)+offset);
      ctx.strokeStyle=color;ctx.lineWidth=dashed?1.8:2.5;
      ctx.setLineDash(dashed?[5,4]:[]);ctx.stroke();ctx.setLineDash([]);
    }
    graph(state.mask,"#d9ef9c",false,0);
    graph(0,"#95c9ed",true,-1.7);
    if (state.minute < end-0.01) {
      ctx.strokeStyle = "#ffad82";ctx.lineWidth = 1.4;
      ctx.beginPath();ctx.moveTo(x(state.minute),box.top-7);ctx.lineTo(x(state.minute),box.bottom+1);ctx.stroke();
    }
  }
  function tripName(trip) { return typeof trip === "number" ? "Рейс "+trip : String(trip); }
  function buildLog(rows) {
    const events = [];
    for(const r of rows) {
      const add = (t, text) => {if(Number.isFinite(t)) events.push({t, trip:tripName(r.trip), text});};
      add(r.ready_min, "Груз готов к погрузке");
      add(r.release_notice_min, "Диспетчер получил подтверждение готовности");
      add(r.arrival_min, "Машина у ворот");
      add(r.start_min, r.reordered ? "Ворота обслуживают рейс вне исходного порядка" : "Машина заняла ворота");
      if (Number.isFinite(r.check_min)) add(r.start_min + r.check_min, r.automatic_check ? "Цифровая сверка завершена, началась погрузка" : "Сверка у ворот завершена, началась погрузка");
      add(r.end_min, "Погрузка завершена");
      if(r.urgent) add(r.booking_min, "Заказана срочная подача");
      if(r.scheduled) add(r.booking_min, "Заказана плановая замена");
    }
    return events.sort((a,b) => b.t-a.t);
  }
  function exampleIncident(){
    return tripsOf(state.mask).filter(r=>Number.isFinite(r.booking_min) && r.booking_min>=0)
      .sort((a,b)=>a.booking_min-b.booking_min)[0];
  }
  el("gate-incident").addEventListener("click",()=>{
    const r=exampleIncident();
    if(!r) return;
    stop();state.minute=r.booking_min;
    el("gate-log").closest("details").open=true;
    update(true);
  });
  function fillLog() {
    const visible = logs[state.mask].filter(e => e.t<=state.minute);
    el("gate-event-count").textContent=String(visible.length);
    if (!el("gate-log").closest("details").open) return;
    const list = document.createDocumentFragment();
    for(const item of visible) {
      const li=document.createElement("li");
      line(li,"time",clock(item.t));line(li,"b",item.trip);line(li,"span",item.text);list.append(li);
    }
    if(!visible.length) line(list,"li","Пока нет событий.");
    el("gate-log").replaceChildren(list);
  }
  function update(force=false) {
    const integer=Math.floor(state.minute);
    if(integer===state.marked && !force) return;
    state.marked=integer;
    const rows = tripsOf(state.mask);
    const queued = countQueue(rows,state.minute);
    const completed = rows.filter(r => r.end_min <= state.minute).length;
    el("gate-clock").textContent = clock(state.minute);
    el("gate-count").textContent = String(queued);
    el("gate-loading").textContent = rows.filter(r=>r.start_min<=state.minute && r.end_min>state.minute).map(r=>tripName(r.trip)).join(", ") || "Свободно";
    el("gate-closed").textContent = completed+" / "+rows.length;
    el("gate-urgent").textContent = String(rows.filter(r=>r.urgent && Number.isFinite(r.booking_min) && r.booking_min<=state.minute).length);
    el("gate-chart").setAttribute("aria-label",clock(state.minute)+". В выбранном варианте ждут "+queued+" машин, в исходном "+countQueue(tripsOf(0),state.minute)+".");
    const incident=exampleIncident();
    const jump=el("gate-incident");
    jump.hidden=!incident;
    if(incident) jump.textContent=(incident.urgent?"К срочной подаче ":"К заказу резерва ")+tripName(incident.trip)+" →";
    el("gate-seek").value = String(integer);
    el("gate-seek").setAttribute("aria-valuetext",clock(state.minute));
    el("gate-play").textContent = state.playing?"Пауза":state.minute>=end?"Повторить смену":state.minute>0?"Продолжить смену":"Повторить смену";
    el("gate-play").classList.toggle("playing",state.playing);
    fillLog();plot();
  }
  function stop(){
    state.playing=false;
    if(state.frame) cancelAnimationFrame(state.frame);
    state.frame=0;
  }
  function tick(ts) {
    if(!state.playing) return;
    state.minute=Math.min(end,state.minute+Math.min(250,ts-state.previous)*end/18000);
    state.previous=ts;
    if(state.minute>=end) stop();
    update(!state.playing);
    if(state.playing) state.frame=requestAnimationFrame(tick);
  }
  el("gate-play").addEventListener("click",()=>{
    if(state.playing){stop();update(true);return;}
    if(state.minute>=end) state.minute=0;
    state.previous=performance.now();state.playing=true;update(true);state.frame=requestAnimationFrame(tick);
  });
  el("gate-finish").addEventListener("click",()=>{stop();state.minute=end;update(true);});
  el("gate-seek").addEventListener("input",e=>{stop();state.minute=Number(e.target.value);update(true);});
  el("gate-log").closest("details").addEventListener("toggle",fillLog);
  window.addEventListener("hashchange",()=>{stop();if(location.hash==="#shift") requestAnimationFrame(()=>update(true));});
  new ResizeObserver(()=>plot()).observe(el("gate-chart"));

  function bestRow(){
    return state.scenario.rows.reduce((best,row)=>best.net_m>=row.net_m?best:row);
  }
  function detentionComparison() {
    const data = study.detention;
    const sc = data?.scenarios?.[state.scenario.id];
    if (!sc) return;
    el("gate-detention").hidden = false;
    const id = el("gate-price-profile").value;
    const capacity = id === "capacity";
    el("gate-capture-label").hidden = !capacity;
    const columns = [["Полный комплект", sc.full], ["Из него геосигнал МТС", sc.geo]];
    if (state.mask !== 15 && sc.byMask?.[state.mask]) {
      columns.push(["Выбранный набор", sc.byMask[state.mask]]);
    }
    const heading = document.createElement("tr");
    ["Показатель за год", ...columns.map(([label]) => label)].forEach(label => line(heading, "th", label));
    el("gate-price-head").replaceChildren(heading);
    const rows = document.createDocumentFragment();
    function metric(label, read, format = costFormat) {
      tableRow(rows, [label, ...columns.map(([, result]) => format(read(result)))]);
    }
    metric("Сокращение ожидания до обслуживания, машино-ч", r => r.hours, h => num(h, 1));
    const price = data.resource;
    if (capacity) {
      const capture = Number(el("gate-capture").value);
      const captured = r => capture === price.capture ? r.capacity_captured_m : capture * r.capacity_mid_m;
      const total = r => capture === price.capture ? r.net_capacity_m : r.net_capacity_m - r.capacity_captured_m + captured(r);
      el("gate-price-rule").textContent = "Машино-часы за год умножаются на оценку стоимости часа. Диапазон - " +
        "от " + num(price.rate_low) + " до " + num(price.rate_high) + " ₽/ч, средний сценарий - " + num(price.rate_mid) + " ₽/ч.";
      metric("Стоимость часов, диапазон, млн ₽", r => [r.capacity_low_m, r.capacity_high_m],
             vals => vals.sort((a,b) => a-b).map(costFormat).join(" … "));
      metric("Стоимость часов по средней ставке, млн ₽", r => r.capacity_mid_m);
      metric("Доля СИБУРа при реализации " + num(capture * 100) + "%, млн ₽", captured);
      metric("Эффект после расходов на модули, млн ₽", total);
    } else {
      const profile = data.profiles[id === "market_extra" ? "market" : id];
      el("gate-price-rule").textContent = profile.note || profile.label;
      if (id === "market_extra") {
        el("gate-price-rule").textContent += " Для проверки чувствительности к учётному пребыванию каждого рейса добавлено " +
          num(data.market_extra_min) + " мин. Эта величина условная и не меняет очередь у рампы.";
      }
      metric("Расходы СИБУРа до изменения, млн ₽", r => r.profiles[id].before_m);
      metric("Расходы СИБУРа после изменения, млн ₽", r => r.profiles[id].after_m);
      metric("Экономия на простое, млн ₽", r => r.profiles[id].saving_m);
      metric("Эффект с заменами и расходами на модули, млн ₽", r => r.profiles[id].net_m);
    }
    el("gate-price-rows").replaceChildren(rows);
    const base = "Один пост, " + num(state.scenario.trips) + " рейсов в смену, " + num(data.annualTrips) + " подходящих рейсов в год. ";
    const meaning = capacity ?
      "Доля реализации - сценарий возможного снижения тарифа или затрат собственного парка. Для денежного эффекта потребуется подтверждение экономии у заказчика. " :
      "Принятая доля начислений, остающаяся на СИБУРе, - " + num(data.claim_share * 100) + "%. В столбце МТС сравниваются расходы трёх уже работающих модулей с расходами полного комплекта. ";
    el("gate-price-scope").textContent = base + meaning + "Способы оценки одних и тех же часов приведены раздельно.";
    const source = capacity ? price : data.profiles[id === "market_extra" ? "market" : id];
    if (source.source) {
      const a = line(el("gate-price-scope"), "a", capacity ? "Прайс перевозчика в Перми" : "Источник условий");
      a.href = source.source;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
  }
  function financials(){
    const sc=state.scenario;
    const find=mask=>sc.rows.find(row=>row.mask===mask);
    const variants=[0,7,15,state.mask].map(find);
    const selected=variants[3], noGeo=sc.contrasts.noGeo, geo=sc.contrasts.geo;
    const millionRub=" млн ₽";
    const cards=document.createDocumentFragment();
    function card(label,value,note){
      const box=document.createElement("div");box.className="gate-fin-card";
      line(box,"small",label);line(box,"strong",millions(value)+millionRub);line(box,"span",note);cards.append(box);
    }
    card("Выбранный набор за вычетом эксплуатации",selected.net_m,"95% интервал: "+span(selected.net_ci)+" млн ₽/год");
    card("Готовность, окна и резерв без геосигнала",noGeo.net_m,"После эксплуатации трёх модулей · 95% интервал: "+span(noGeo.net_ci)+" млн ₽/год");
    card("Добавление геосигнала к трём модулям",geo.net_m,"После платы за геосигнал · 95% интервал: "+span(geo.net_ci)+" млн ₽/год");
    el("gate-fin-cards").replaceChildren(cards);
    el("gate-analyse-note").textContent="Нагрузка - "+tripCount(sc.trips)+" за смену. Подходящих рейсов за год - "+num(selected.annual_trips)+". Для годовой оценки усреднены результаты "+num(study.replications)+" модельных смен. График выше показывает первую смену этой серии.";
    const best=bestRow();
    const labels=modules.filter(m=>m.bit&best.mask).map(m=>m.title.toLowerCase());
    el("gate-best-note").textContent="Наибольший средний результат среди 16 наборов при этой нагрузке - "+millions(best.net_m)+" млн ₽/год ("+(labels.join(", ") || "исходная смена")+").";
    const body=document.createDocumentFragment();
    const metrics=[
      ["Ожидание до занятия ворот, мин/рейс","wait_min_per_trip",1],
      ["95-й процентиль ожидания в смене, мин","p95_wait_min",1],
      ["Пиковая очередь, машин","max_queue",1],
      ["Отправлений позже окна на "+study.engineParameters.departure_grace_min+" мин","late_trips",2],
      ["Срочных подач","urgent_calls",2],
      ["Плановых замен","scheduled_calls",2],
      ["Завершение после смены, мин","overtime_min",1],
      ["Валовая экономия за год, млн ₽","gross_m",2],
      ["Эксплуатация за год, млн ₽","running_cost_m",2],
      ["Эффект после расходов, млн ₽/год","net_m",2],
      ["Первый год с учётом подключения, млн ₽","year1_m",2]
    ];
    for(const [label,key,places] of metrics) tableRow(body,[label,...variants.map(v=>num(v[key],places))]);
    el("gate-compare").replaceChildren(body);
    const t=study.tariffs;
    const perm = study.detention?.scenarios?.[sc.id]?.full?.profiles?.perm;
    const waitSaving = perm ? " Разница расчётных выплат за простой по основному профилю - " + costFormat(perm.saving_m) + " млн ₽/год." : "";
    el("gate-contract").textContent="Допущения по стоимости - "+num(t.urgentRub)+" ₽ за срочную подачу и "+num(t.scheduledRub)+" ₽ за плановую замену сверх обычной перевозки. На СИБУР приходится "+num(t.realizedShare*100)+"% доплат."+waitSaving+" Добавление геосигнала даёт "+millions(geo.gross_m)+millionRub+" в год до платы за сервис при принятой цене "+num(t.feesRub.geo)+" ₽/год.";
    detentionComparison();
    const attribution=document.createDocumentFragment();
    for(const r of sc.attribution) tableRow(attribution,[r.label,millions(r.shapley_m),span(r.shapley_ci)]);
    el("gate-contribution").replaceChildren(attribution);
  }
  drawControls();
  settings=window.mountShiftSettings({trips:initialLoad.trips,onResult:customResult,onReset:()=>{
    selectScenario(lastPreset);
    if(custom) custom.files.forEach(url=>URL.revokeObjectURL(url));
    custom=null;
    for(const select of selectors()) [...select.options].find(o=>o.value==="custom")?.remove();
    el("gate-custom-json").removeAttribute("href");el("gate-custom-csv").removeAttribute("href");
  }});
  loadExample();
  el("gate-content").hidden=false;
  update(true);
  financials();
  updateNetwork=window.mountNetworkCase(()=>({study,id:state.scenario.id}),()=>{
    selectScenario(window.MTS_NETWORK.defaults.scenario);setMask(15);
    state.minute=end;update(true);
  });
})();
