"use strict";

(() => {
  const el = id => document.getElementById(id);
  const text = (id, value) => {
    if (el(id).textContent !== value) el(id).textContent = value;
  };
  const fragment = () => document.createDocumentFragment();
  function add(parent, tag, content, cls) {
    const node = document.createElement(tag);
    if (content !== undefined) node.textContent = content;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  const isHttp = ["http:", "https:"].includes(location.protocol) && ["127.0.0.1","localhost","[::1]"].includes(location.hostname);
  const onScreen = () => el("live").open && !el("simulation").hidden && !document.hidden;
  let state = null;
  let busy = false;
  let starting = null;
  let fingerprint = "";
  let generation = 0;
  let timer = null;
  let activeRead = null;
  const amount = value => new Intl.NumberFormat("ru-RU",{maximumFractionDigits:2}).format(value);
  const rub = value => amount(value) + " ₽";
  function clock(minute) {
    const value = Math.round(minute);
    return String(Math.floor(value/60)).padStart(2,"0") + ":" + String(value%60).padStart(2,"0");
  }
  function status(head, note, kind) {
    text("live-status",head);
    text("live-substatus",note);
    el("live-status").dataset.state=kind;
  }
  // GS1-128 uses Code Set C with FNC1 immediately after Start C.
  // AI 00 is fixed length: two digits followed by the complete 18-digit SSCC.
  const widths = ("212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 " +
    "112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 " +
    "321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 " +
    "132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 " +
    "213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 " +
    "111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 " +
    "413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
    "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 " +
    "211412 211214 211232 2331112").split(" ");
  function barcode(value) {
    const canvas=el("live-barcode");
    const bodySum=Array.from(value.slice(0,17),Number).reduce((sum,d,i)=>sum+d*(i%2===0?3:1),0);
    canvas.hidden=!/^\d{18}$/.test(value) || (10-bodySum%10)%10!==Number(value[17]);
    el("live-print").hidden=canvas.hidden;
    text("live-sscc",value);
    text("live-hri",canvas.hidden?"":"(00)"+value);
    text("live-copy","Скопировать 18 цифр");
    if(canvas.hidden) return;
    const words=[102,0,...value.match(/../g).map(Number)];
    const check=words.reduce((sum,w,index)=>sum+(index+1)*w,105)%103;
    const pattern=[105,...words,check,106].map(word=>widths[word]).join("");
    const scale=3, quiet=12;
    canvas.width=(Array.from(pattern,Number).reduce((a,b)=>a+b,0)+2*quiet)*scale;
    canvas.height=90;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
    let position=quiet*scale;
    Array.from(pattern,Number).forEach((w,i)=>{
      if(i%2===0) {ctx.fillStyle="#111";ctx.fillRect(position,0,w*scale,canvas.height);}
      position+=w*scale;
    });
  }
  el("live-print").addEventListener("click",()=>window.print());
  window.addEventListener("beforeprint",()=>{
    if(onScreen() && !el("live-label-card").hidden && !el("live-barcode").hidden)
      document.body.classList.add("print-live-label");
  });
  window.addEventListener("afterprint",()=>document.body.classList.remove("print-live-label"));
  el("live-copy").addEventListener("click",async()=>{
    try {
      await navigator.clipboard.writeText(el("live-sscc").textContent);
      text("live-copy","Скопировано");
    } catch {
      const selected=document.createRange();
      selected.selectNodeContents(el("live-sscc"));
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(selected);
      text("live-copy","Код выделен. Нажмите Ctrl+C");
    }
  });
  function empty() {
    state=null;fingerprint="";
    el("live-new").hidden=true;
    el("live-tsd").hidden=true;
    el("live-tsd").removeAttribute("href");
    el("live-label-card").hidden=true;
    el("live-calculated").hidden=true;
    el("live-compare-order").hidden=true;
    el("live-order-list").replaceChildren();
    add(el("live-order-list"),"p","После подключения здесь появятся подтверждения склада.","live-placeholder");
    text("live-gate","Ожидаем данные");
    text("live-reason","Решение появится после подготовки заказов.");
    text("live-cost-note","После подтверждения груза сравним вызов А с порядком, доступным диспетчеру без сообщения.");
    el("live-event-list").replaceChildren();
    add(el("live-event-list"),"li","Нет подтверждённых событий для отображения.");
  }
  function orders(snapshot) {
    const list=fragment();
    for (const order of snapshot.orders) {
      const row=add(list,"div",undefined,"live-order-row");
      const name=add(row,"div");
      add(name,"span",order.truck,"token "+(order.id==="A"?"a":"b"));
      const title=add(name,"div");
      add(title,"strong","Заказ "+order.truck);
      add(title,"small",order.ready?"Груз готов к подаче":"Ждём подтверждения склада");
      const count=add(row,"div",undefined,"live-tally");
      add(count,"span",order.confirmed+" / "+order.required+" паллет");
      const meter=add(count,"div",undefined,"live-meter");
      meter.setAttribute("aria-hidden","true");
      for (let i=0;i<Math.min(order.required,20);i++) add(meter,"i",undefined,i<order.confirmed?"confirmed":"");
    }
    el("live-order-list").replaceChildren(list);
  }
  function events(snapshot) {
    const items=fragment();
    const records=Array.isArray(snapshot.events)?snapshot.events.slice().reverse():[];
    for (const item of records) {
      const li=add(items,"li");
      const received=item.mqtt_received_at || item.received_at;
      const date=new Date(received);
      if(received && !Number.isNaN(date.valueOf())){
        const time=add(li,"time",date.toLocaleTimeString("ru-RU",{hour12:false}));
        time.dateTime=date.toISOString();
      }
      const title=item.type==="pallet_staged"?"Паллета подтверждена со склада":
        item.type==="run_started"?"Заказы подготовлены к показу":"Событие склада";
      add(li,"b",title);
      const details=[];
      if(item.barcode) details.push(item.barcode);
      if(item.picking_id) details.push("документ Odoo № "+item.picking_id);
      if(item.audit_id) details.push("запись № "+item.audit_id);
      if(details.length) add(li,"span"," · "+details.join(" · "));
    }
    if(!records.length) add(items,"li","Ожидаем первое сообщение MQTT.");
    el("live-event-list").replaceChildren(items);
  }
  function money(title,value) {
    const box=add(el("live-money"),"div");
    add(box,"small",title);add(box,"b",value);
  }
  function showEconomics(snapshot,complete) {
    el("live-calculated").hidden=true;
    if(!complete) {
      text("live-cost-note","Эффект этого эпизода появится, когда Odoo подтвердит последнюю паллету и сообщение дойдёт до диспетчера.");
      return;
    }
    const model=window.MTS_LIVE_ECON;
    if(!model || typeof model.evaluate!=="function") {
      text("live-cost-note","Подтверждение склада получено. Модуль расчёта недоступен.");
      return;
    }
    const result=model.evaluate();
    if(result.after.first!==snapshot.decision.order_id) {
      text("live-cost-note","Полученный вызов отличается от условий расчётного эпизода. Требуется отдельный расчёт.");
      return;
    }
    text("live-cost-note","Скан и подтверждение получены со стенда. Время подач, альтернативный порядок и суммы ниже рассчитаны на часах демонстрационной смены.");
    el("live-calculated").hidden=false;
    el("live-money").replaceChildren();
    money("Сокращение ожидания двух машин",amount(result.waitSavedMin)+" машино-мин");
    money("Экономия по рыночному тарифу",rub(result.marketSavedRub));
    money("По общим условиям Перми",rub(result.permSavedRub));
    const table=fragment();
    for(const id of ["A","B"]) {
      const row=add(table,"tr");
      add(row,"td",id==="A"?"А":"Б");
      const before=result.before.trucks[id],after=result.after.trucks[id];
      add(row,"td",clock(before.start)+" - "+clock(before.end));
      add(row,"td",clock(after.start)+" - "+clock(after.end));
      add(row,"td",rub(before.claim));add(row,"td",rub(after.claim));
    }
    el("live-cost-rows").replaceChildren(table);
    const p=result.parameters;
    text("live-finance-scope","Машина А приехала в "+clock(result.before.trucks.A.arrival)+", машина Б - в "+clock(result.before.trucks.B.arrival)+". Условный расчёт по рыночному тарифу включает "+amount(p.freeMinutes)+" бесплатных минут, затем "+rub(p.claimRate)+"/ч с оплатой по минутам. В альтернативном договоре, где заказчику передают "+amount(p.capturePct)+" % стоимости высвобождённых часов, те же минуты стоят "+rub(result.capturedRub)+".");
    const annual=result.annual;
    text("live-annual","Годовой сценарий учитывает "+amount(annual.affectedPairs)+" подобных эпизодов при "+amount(annual.trips)+" рейсах. При рыночном тарифе эффект от подтверждения готовности и назначения окон за вычетом ежегодного сопровождения составит "+rub(annual.marketNetRub)+". Чтобы покрыть сопровождение и выйти в плюс, нужно "+amount(annual.minPositiveEvents)+" таких эпизодов за год. Частоту и плату можно изменить в таблице драйверов.");
  }
  function render(snapshot) {
    const liveRun=Boolean(snapshot.run_id) && Array.isArray(snapshot.orders) && snapshot.orders.length>0;
    const stale=snapshot.bridge?.healthy===false || snapshot.bridge?.mqtt_connected===false;
    const key=JSON.stringify([snapshot.run_id,snapshot.revision,snapshot.decision,snapshot.orders,snapshot.events,stale]);
    if(key!==fingerprint) {
      if(!liveRun) empty();
      state=snapshot;fingerprint=key;
      if(liveRun) {
        const orderA=snapshot.orders.find(item=>item.id==="A");
        const complete=orderA?.ready===true && snapshot.events?.some(event=>
          event.type==="pallet_staged" && event.order_id==="A" && event.barcode===snapshot.scan_barcode &&
          event.audit_id && event.picking_id);
        orders(snapshot);events(snapshot);
        const d=snapshot.decision;
        text("live-gate",d?.truck?"Машина "+d.truck:"Ожидаем решение");
        const slot=Number.isFinite(d?.start_minute)?" Погрузка по расчёту начнётся в "+clock(d.start_minute)+".":"";
        const reasons={
          cargo_confirmed:"Склад подтвердил последнюю паллету А. Машина А уже у ворот.",
          awaiting_last_pallet:"Склад подтвердил груз Б. Для заказа А ожидается последняя паллета."
        };
        text("live-reason",(reasons[d?.reason] || "Проверяем готовность машин и грузов.")+slot);
        el("live-compare-order").hidden=!d?.truck;
        text("live-compare-order",complete?"После подтверждения первой идёт машина А. При ручном уточнении первой пошла бы Б.":"Диспетчер обновит порядок подачи, когда поступит скан последней паллеты А.");
        el("live-label-card").hidden=!snapshot.scan_barcode;
        if(snapshot.scan_barcode) barcode(snapshot.scan_barcode);
        const tsd=new URL("/tsd",location.origin);
        tsd.searchParams.set("run_id",snapshot.run_id);
        el("live-tsd").setAttribute("href",tsd.href);
        el("live-tsd").hidden=stale;
        showEconomics(snapshot,complete && Boolean(d));
      }
    }
    el("live-open-host").hidden=true;
    el("live-refresh").hidden=!stale;
    el("live-new").hidden=stale||Boolean(starting);
    el("live-new").disabled=busy;
    text("live-new",liveRun?"Начать новый показ":"Подготовить заказы");
    if(stale) {
      const offline=snapshot.bridge?.mqtt_connected===false?"MQTT":snapshot.bridge?.odoo_connected===false?"Odoo":"локальным стендом";
      status("Нет связи с "+offline,"Экран показывает последнее полученное состояние. Новое подтверждение появится после восстановления связи.","waiting");
    } else if(starting && snapshot.run_id!==starting) {
      status("Готовим новый показ","Ожидаем его первое подтверждение из Odoo через MQTT.","waiting");
    } else if(liveRun) {
      status("Стенд подключён","Данные Odoo через MQTT · показ "+snapshot.run_id,"ok");
    } else {
      status("Готов к запуску","Подготовьте два учебных заказа. ТСД и диспетчер будут работать с одним показом.","ok");
    }
  }
  function later(ms) {
    clearTimeout(timer);
    if(onScreen()&&isHttp) timer=setTimeout(read,ms);
  }
  async function read() {
    if(!onScreen() || !isHttp || busy) return;
    activeRead?.abort();
    const request=new AbortController();
    activeRead=request;
    const myGeneration=generation;
    const timeout=setTimeout(()=>request.abort(),4000);
    try {
      const res=await fetch("/api/live/state",{signal:request.signal,cache:"no-store"});
      if(!res.ok) throw Error();
      const data=await res.json();
      if(!Object.hasOwn(data,"run_id") || !Array.isArray(data.orders)) throw Error();
      if(myGeneration!==generation || activeRead!==request || !onScreen()) return;
      if(starting===data.run_id && data.orders.length) starting=null;
      if(starting && starting!==data.run_id && data.run_id!==null && data.run_id!==state?.run_id) starting=null;
      render(data);
      later(600);
    } catch {
      if(myGeneration!==generation || activeRead!==request || !onScreen()) return;
      empty();el("live-refresh").hidden=false;
      el("live-open-host").hidden=location.hostname==="127.0.0.1" && location.port==="18185";
      status("Нет связи с локальным стендом","Запустите комплект Odoo + MQTT. Экран подключится при восстановлении сервиса.","waiting");
      later(2500);
    } finally {clearTimeout(timeout);}
  }
  function navigate() {
    generation++;
    activeRead?.abort();clearTimeout(timer);
    if(!onScreen()) return;
    if(!isHttp) {
      empty();
      el("live-open-host").hidden=false;
      status("Требуется локальный стенд","Запустите стенд из комплекта, затем откройте его по кнопке. Графики смены и таблица драйверов доступны в этом файле.","waiting");
    } else {void read();}
  }
  el("live-new").addEventListener("click",async()=>{
    if(busy || !state) return;
    busy=true;generation++;clearTimeout(timer);activeRead?.abort();
    el("live-new").disabled=true;
    el("live-action-error").hidden=true;
    status("Готовим заказы","Создаём отдельную сессию показа в Odoo.","waiting");
    try {
      const res=await fetch("/api/live/session",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({previous_run_id:state.run_id}),signal:AbortSignal.timeout(75000)});
      if(!res.ok) throw Error(res.status===409?"Другой экран уже открыл новый показ. Данные обновлены.":"Подготовить заказы пока не удалось. Проверьте соединение и повторите.");
      const data=await res.json();
      starting=data.run_id || null;
    } catch(err) {
      text("live-action-error",err.message && !["TimeoutError","AbortError","TypeError"].includes(err.name)?err.message:"Стенд не подтвердил запрос. Проверьте состояние перед повтором.");
      el("live-action-error").hidden=false;
    } finally {
      busy=false; el("live-new").disabled=false;
      if(onScreen()) void read();
    }
  });
  el("live-refresh").addEventListener("click",()=>void read());
  window.addEventListener("hashchange",navigate);
  el("live").addEventListener("toggle",navigate);
  document.addEventListener("visibilitychange",navigate);
  navigate();
})();
