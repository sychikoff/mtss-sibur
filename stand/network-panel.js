"use strict";

window.mountNetworkCase = function(getSelection, restoreShift) {
  const el = id => document.getElementById("network-" + id);
  const api = window.MTS_NETWORK;
  if (!api || !window.MTS_SHIFT) {
    el("error").hidden = false;
    return () => {};
  }
  const defaults = api.defaults;
  const fmt = (n, digits=2) => n.toLocaleString("ru-RU", {maximumFractionDigits:digits});
  const money = n => fmt(n / 1e6) + " млн ₽";
  const number = id => el(id).valueAsNumber;
  const published = window.MTS_SHIFT;
  const rates = {crew:"crewRate", sla:"otifRub", freight:"freightRub", tender:"tenderPct",
    shared:"integrationSharedRub", site:"integrationPerPostRub"};
  const coverage = el("coverage");
  for (const fraction of defaults.coverageGrid) coverage.add(new Option(fmt(100 * fraction) + "%", fraction));
  const tiers = defaults.tiers;
  const labels = {peak:"A · узкое место",base:"B · средняя загрузка",site:"C · стандартная загрузка"};
  const bundle = mask => mask === 1 ? "Готовность и ЭДО" : mask === 5 ? "Готовность и резерв" : mask === 13 ? "Готовность, резерв и МТС" : "Комплект № " + mask;
  function tierField(parent, labelText, id, val, min, step) {
    const box = document.createElement("div");
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "number"; input.min = min; input.step = step; input.required = true;
    input.id = "network-" + id; input.value = val;
    label.htmlFor = input.id; label.textContent = labelText;
    box.append(label, input); parent.append(box);
  }
  for (const tier of tiers) {
    const label = labels[tier.scenario];
    tierField(el("tier-inputs"), label + " · постов", tier.scenario+"-posts", tier.posts, 0, 1);
    tierField(el("tier-inputs"), label + " · смен на пост в год", tier.scenario+"-shifts", tier.shiftsPerYear, 0, "any");
  }
  function tableRow(container, values) {
    const tr = container.insertRow();
    for (const value of values) tr.insertCell().textContent = value;
  }
  function card(label, value, detail) {
    const box = document.createElement("div"); box.className="gate-fin-card";
    for (const [tag, text] of [["small",label],["strong",value],["span",detail]]) {
      const item=document.createElement(tag); item.textContent=text; box.append(item);
    }
    el("cards").append(box);
  }
  function draw() {
    const mode = el("source").value;
    const portfolio = mode === "portfolio";
    const selection = getSelection();
    const current = mode === "current";
    const study = current ? selection.study : published;
    const id = current ? selection.id : defaults.scenario;
    const custom = current && id === "custom";
    const fixedCoverage = custom ? study.engineParameters.geo_coverage : null;
    if (custom && fixedCoverage != null) {
      let cached = coverage.querySelector('[data-custom]');
      if (cached) cached.remove();
      if (![...coverage.options].some(o=>Number(o.value)===fixedCoverage)) {
        cached = new Option(fmt(100 * fixedCoverage)+"%", String(fixedCoverage)); cached.dataset.custom="1"; coverage.add(cached);
      }
      coverage.value = String(fixedCoverage);
    }
    coverage.disabled = custom;
    el("tier-inputs").hidden = !portfolio;
    el("single-inputs").hidden = portfolio;
    el("tier-results").hidden = !portfolio;
    const params = Object.fromEntries(Object.entries(rates).map(([key, prop])=>[prop, number(key)]));
    params.coverage = Number(coverage.value);
    params.profile = el("profile").value;
    const activeInputs = [...el("content").querySelectorAll("input")].filter(inp=>!inp.closest("[hidden]"));
    try {
      const invalid = activeInputs.find(inp=>!inp.validity.valid);
      if (invalid) throw Error("Проверьте поле «" + invalid.labels[0].textContent + "».");
      let result;
      if (portfolio) {
        params.tiers = tiers.map(t=>({...t, posts:number(t.scenario+"-posts"), shiftsPerYear:number(t.scenario+"-shifts")}));
        result = api.portfolio(study, params);
      } else {
        params.posts = number("posts"); params.shiftsPerYear = number("shifts");
        if (current) params.mask = selection.mask;
        result = api.compute(study, id, params);
      }
      const {network, geo} = result;
      const scope = portfolio ? "Портфель постов с разной нагрузкой" : study.scenarios.find(s=>s.id===id).label;
      el("status").textContent = scope + ". Профиль простоя - " + el("profile").selectedOptions[0].text + ".";
      el("cards").replaceChildren();
      card("Годовой эффект после сопровождения", money(network.netRub), "В первый полный год после вложений - " + money(network.year1Rub) + ".");
      card("При неизменном тарифе", money(network.hardNetRub), "Учитывает замены, переработку, отдельные затраты на опоздания и договорный простой.");
      card("В том числе геосигнал МТС", money(geo.netRub), "Изменение результата при добавлении геоданных к тем же складским модулям.");
      el("volume").textContent = fmt(result.posts,0) + " постов · " + fmt(result.networkTrips,1) + " уникальных рейсов в год. Тендерная составляющая - " + money(network.tenderRub) + ".";
      el("tiers").replaceChildren();
      if (portfolio) for (const t of result.tiers) tableRow(el("tiers"),[labels[t.scenario]+" · "+t.posts,bundle(t.mask),fmt(t.networkTrips,1),fmt(t.network.hardNetRub/1e6),fmt(t.network.netRub/1e6)]);
      el("hours").textContent = "После 20:00 пост заканчивает обслуживать очередь. Денежный эффект возникает при сокращении оплачиваемой переработки. Строгое закрытие с переносом рейсов требует отдельной модели.";
      const metrics = [["Срочные подачи","urgentRub"],["Дополнительные плановые подачи","scheduledRub"],["Переработка бригады","overtimeRub"],["Расходы на поздние отправления","otifRub"],["Претензии за простой","detentionRub"],["Снижение базовой цены перевозки","tenderRub"],["Годовое сопровождение","opexRub"],["Разовое подключение поставщика","vendorCapexRub"],["Интеграция у заказчика","integrationRub"],["Полная стоимость владения за 3 года","tco3Rub"],["Результат за 3 года после затрат","net3Rub"]];
      el("drivers").replaceChildren();
      for (const [label, prop] of metrics) tableRow(el("drivers"),[label,money(network[prop]),money(geo[prop])]);
      el("method").textContent = "Простая окупаемость при полной загрузке - " +
        (network.paybackMonths == null ? "не достигается" : fmt(network.paybackMonths,1)+" мес.") +
        ". Стоимость владения включает разовые вложения и три года сопровождения. Время машин показано как операционная метрика.";
      el("output").hidden = false;
    } catch (error) {
      el("output").hidden = true; el("status").textContent = error.message;
    }
  }
  function setShiftInputs() {
    const {study,id} = getSelection();
    const scenario = study.scenarios.find(s=>s.id===id);
    el("shifts").value = Number((study.detention.annualTrips / scenario.trips).toPrecision(12));
    const financial = study.tariffs;
    if (financial) for (const [id, prop] of Object.entries(rates)) if (prop in financial) el(id).value = financial[prop];
  }
  function reset(sync) {
    el("source").value = "portfolio";
    for (const [id, key] of Object.entries(rates)) el(id).value = defaults[key];
    for (const t of tiers) {
      el(t.scenario+"-posts").value = t.posts; el(t.scenario+"-shifts").value = t.shiftsPerYear;
    }
    el("posts").value=defaults.posts; el("shifts").value=defaults.shiftsPerYear;
    coverage.value=String(defaults.coverage); el("profile").value=defaults.profile;
    if (sync) restoreShift();
    draw();
  }
  el("source").addEventListener("change",()=>{
    if (el("source").value==="current") setShiftInputs();
    if (el("source").value==="peak") {el("posts").value=defaults.posts;el("shifts").value=defaults.shiftsPerYear;}
    if (!coverage.value || coverage.selectedOptions[0]?.dataset.custom) coverage.value=String(defaults.coverage);
    draw();
  });
  el("content").addEventListener("input",event=>{if(event.target!==el("source")) draw();});
  el("example").addEventListener("click",()=>reset(true));
  document.getElementById("sim-example").addEventListener("click",()=>reset(true));
  el("content").hidden=false;
  reset(false);
  return (changed=false)=>{
    if (el("source").value==="current") {
      if (changed) setShiftInputs();
      draw();
    }
  };
};
