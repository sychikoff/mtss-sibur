"use strict";

window.mountShiftSettings = function ({trips, onResult, onReset}) {
  const el = id => document.getElementById(id);
  const panel = el("gate-advanced"), form = el("gate-advanced-form");
  const inputs = el("gate-engine-inputs"), status = el("gate-advanced-status");
  const submit = el("gate-advanced-run"), host = el("gate-advanced-host"), retry = el("gate-advanced-retry");
  const mode = window.shiftCalculationMode;
  const controls = new Map();
  let baseTrips = trips, schema = null, loading = false, pending = null, applied = null;
  const element = (tag,parent,text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };
  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle("gate-input-error", error);
  }
  function readable(field, value) {
    if (value === null || value === undefined) return "";
    return field.display === "percent" ? String(Number((value*100).toPrecision(12))) : String(value);
  }
  function buildField(field, parent) {
    const box = element("div",parent);
    box.className = "gate-entry";
    const id = "gate-param-" + field.path.replace(/\./g,"-");
    const label = element("label",box,field.label);
    label.id=id+"-label"; label.htmlFor=id;
    if (field.unit) element("span",label,field.unit);
    const values = element("div",box);
    const entries = [];
    if (field.type === "select" || field.type === "boolean") {
      const inp = element("select",values);
      const options = field.type === "boolean" ? [{value:true,label:"Да"},{value:false,label:"Нет"}] : field.options;
      for (const opt of options) inp.add(new Option(opt.label,String(opt.value)));
      entries.push(inp);
    } else if (field.type === "weights") {
      const inp = element("input",values);
      inp.type="text"; inp.autocomplete="off"; inp.placeholder="Например, 1 2 3 2";
      entries.push(inp);
    } else {
      const count = field.type === "range" ? 2 : 1;
      for (let index=0; index<count; index++) {
        const inp=element("input",values);
        inp.type="number"; inp.inputMode=field.type==="integer"?"numeric":"decimal";
        inp.step=field.type==="integer"?"1":"any"; inp.required=!field.nullable;
        if (field.min!=null) inp.min=readable(field,field.min);
        if (field.max!=null) inp.max=readable(field,field.max);
        if (field.nullable) inp.placeholder=field.path==="annual_trips"?"Расчёт по тоннажу":"Без ограничения";
        if(count>1) inp.setAttribute("aria-label",field.label+(index===0?", от":", до"));
        entries.push(inp);
      }
      if(count===2) values.className="gate-range-pair";
    }
    entries.forEach((inp,i)=>{inp.id=i?id+"-"+i:id;});
    let help=field.help || "";
    if(field.type==="weights") help+=(help?" ":"")+"Укажите веса через пробел. Пустое поле задаёт равномерное расписание.";
    if(field.type==="range") help+=(help?" ":"")+"От меньшего к большему.";
    if(help) {
      const note=element("small",box,help);note.id=id+"-note";
      entries.forEach(inp=>inp.setAttribute("aria-describedby",note.id));
    }
    return {field,entries};
  }
  function write(values) {
    for (const [path,{field,entries}] of controls) {
      const value = values && Object.hasOwn(values,path) ? values[path] : path==="trips" ? baseTrips : field.value;
      entries.forEach((inp,i)=>{
        inp.setCustomValidity("");
        if (field.type==="weights") inp.value=(value || []).join(" ");
        else inp.value=readable(field,field.type==="range"?value[i]:value);
      });
    }
  }
  function focusInput(input) {
    const group=input.closest("details.gate-entry-group");
    if(group) group.open=true;
    panel.open=true;
    input.focus();
  }
  function read() {
    const result={};
    for(const [path,{field,entries}] of controls) {
      for(const inp of entries) {
        inp.setCustomValidity("");
        if(!inp.checkValidity()){focusInput(inp);inp.reportValidity();return null;}
      }
      const values=entries.map(inp=>inp.value);
      const number=raw=>raw===""?null:Number(raw)/(field.display==="percent"?100:1);
      switch(field.type) {
        case "weights":
          result[path]=values[0].trim()?values[0].trim().split(/[;\s]+/).map(s=>Number(s.replace(",","."))):[];
          if(result[path].some(n=>!Number.isFinite(n)||n<0)) {
            const inp=entries[0]; inp.setCustomValidity("Введите неотрицательные числа через пробел.");focusInput(inp);inp.reportValidity();return null;
          }
          break;
        case "range":
          result[path]=values.map(number);
          if(result[path][0]>result[path][1]) {
            const inp=entries[1];inp.setCustomValidity("Верхняя граница должна быть не меньше нижней.");focusInput(inp);inp.reportValidity();return null;
          }
          break;
        case "boolean": result[path]=values[0]==="true";break;
        case "select": result[path]=field.options.find(o=>String(o.value)===values[0]).value;break;
        default: result[path]=number(values[0]);
      }
    }
    return result;
  }
  function render() {
    const groups=new Map();
    const primary=new Set(["trips","annual_trips","replications","first_seed"]);
    const top=element("div",inputs); top.className="gate-fields gate-field-primary";
    for(const field of schema.fields.filter(f=>primary.has(f.path))) controls.set(field.path,buildField(field,top));
    for(const field of schema.fields.filter(f=>!primary.has(f.path))) {
      if(!groups.has(field.group)) {
        const section=element("details",inputs);
        section.className="gate-entry-group"; element("summary",section,field.group);
        const grid=element("div",section);grid.className="gate-fields";groups.set(field.group,grid);
      }
      controls.set(field.path,buildField(field,groups.get(field.group)));
    }
    write(applied);
    form.hidden=false;
    message("");
  }
  async function load() {
    if (loading || schema) return;
    if (mode==="file") {
      message("Готовые смены доступны в этом файле. Для пересчёта своих рейсов запустите MTS-Dispatch-Live.exe и откройте локальные настройки.");
      host.hidden=false;return;
    }
    loading=true;retry.hidden=true;host.hidden=true;
    message(mode==="browser"?"Загружаем модель для расчёта в браузере…":"Загружаем вводные расчётного стенда…");
    try {
      const r=await window.shiftRequest("/api/shift/parameters",{cache:"no-store"});
      if(!r.ok) throw Error();
      const data=await r.json();
      if(!data.fields?.some(f=>f.path==="trips")) throw Error();
      schema=data;render();
    } catch {
      message(mode==="browser"?"Модель не загрузилась. Проверьте подключение к интернету и повторите. Также доступен локальный запуск.":"Расчётный сервис недоступен. Запустите обновлённый MTS-Dispatch-Live.exe, затем повторите подключение.",true);
      retry.hidden=false;host.hidden=location.origin==="http://127.0.0.1:18185";
    } finally { loading=false; }
  }
  function cancel() {
    if(pending) pending.abort();
    pending=null; inputs.disabled=false; submit.disabled=false; form.removeAttribute("aria-busy");
  }
  form.addEventListener("input",event=>{
    if(event.target.setCustomValidity) event.target.setCustomValidity("");
    message("Вводные изменены. Нажмите «Рассчитать свою смену», чтобы обновить результаты.");
  });
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(pending || !schema) return;
    const values=read();
    if(!values) return;
    const controller=new AbortController();
    pending=controller;inputs.disabled=true;submit.disabled=true;form.setAttribute("aria-busy","true");
    message("Рассчитываем 16 наборов модулей на одинаковых рейсах. До завершения показан предыдущий расчёт.");
    try {
      const r=await window.shiftRequest("/api/shift/simulate",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
        signal:controller.signal,body:JSON.stringify({values})});
      const data=await r.json();
      if(controller!==pending) return;
      if(!r.ok) {
        inputs.disabled=false;
        if(data.field && controls.has(data.field)) focusInput(controls.get(data.field).entries[0]);
        message(data.error || "Не удалось пересчитать смену. Проверьте вводные и повторите.",true);return;
      }
      if(data.primaryScenario!=="custom" || !data.examples?.custom || !data.scenarios?.[0]?.rows) throw Error();
      applied=values;
      onResult(data,values);
      message("Расчёт готов. Ниже показаны очередь, экономика и вклад модулей для вашей смены.");
    } catch {
      if(controller===pending) message(mode==="browser"?"Браузер не завершил расчёт. Проверьте соединение и повторите.":"Ответ от расчётного сервиса не получен. Проверьте, что локальный стенд работает, и повторите.",true);
    } finally { if(controller===pending) cancel(); }
  });
  retry.addEventListener("click",load);
  el("gate-advanced-reset").addEventListener("click",onReset);
  panel.addEventListener("toggle",()=>{if(panel.open) void load();});
  const open=()=>{panel.open=true;void load();panel.querySelector("summary").focus();};
  if(new URLSearchParams(location.search).get("advanced")==="1") open();
  return {
    open,
    setPreset(trips) {
      cancel();baseTrips=trips;applied=null;if(schema){write(null);message("");}
    },
    restore(values) {
      cancel();applied=values;if(schema){write(values);message("В форме показаны вводные последнего расчёта вашей смены.");}
    }
  };
};
