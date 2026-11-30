"use strict";

window.mountNetworkCase=function(getSelection,applyExampleShift){
  const el=id=>document.getElementById("network-"+id);
  const api=window.MTS_NETWORK;
  if(!api || !window.MTS_SHIFT) {el("error").hidden=false;return ()=>{};}
  const numeric=id=>el(id).valueAsNumber;
  const fmt=(n,d=0)=>n.toLocaleString("ru-RU",{maximumFractionDigits:d});
  const money=(n,d=2)=>fmt(n/1e6,d)+" млн ₽";
  const limits=api.defaults;
  const card=(parent,label,value,details)=>{
    const box=document.createElement("div");box.className="gate-fin-card";
    for(const [tag,text] of [["small",label],["strong",value],["span",details]]){
      const item=document.createElement(tag);item.textContent=text;box.append(item);
    }
    parent.append(box);
  };
  const data=()=>el("source").value==="current"?getSelection():{study:window.MTS_SHIFT,id:limits.scenario};
  function selectInputs(template){
    const {study,id}=data();
    const sc=study.scenarios.find(s=>s.id===id);
    if(template){
      el("posts").value=limits.posts;el("target").value=limits.targetRub/1e6;
      el("shifts").value=limits.shiftsPerYear;
    }else{
      el("shifts").value=String(Number((study.detention.annualTrips/sc.trips).toPrecision(12)));
    }
    el("capture").value=String(Number((study.detention.resource.capture*100).toPrecision(12)));
    el("rate").value=study.detention.resource.rate_mid;
  }
  function draw(){
    const {study,id}=data();
    const p={posts:numeric("posts"),shiftsPerYear:numeric("shifts"),targetRub:numeric("target")*1e6,
      hourRate:numeric("rate"),capture:numeric("capture")/100,referenceShipments:limits.referenceShipments};
    const bad=["posts","shifts","target","rate","capture"].find(key=>!el(key).validity.valid);
    el("output").hidden=Boolean(bad);
    if(bad){el("status").textContent="Проверьте поле «"+el(bad).labels[0].textContent+"».";return;}
    let result;
    try {result=api.compute(study,id,p);} catch(e){
      el("status").textContent=e.message;el("output").hidden=true;return;
    }
    if(!Number.isFinite(result.network.netRub)){el("status").textContent="Экономика сети недоступна для этих вводных.";el("output").hidden=true;return;}
    const base=study.scenarios.find(s=>s.id===id);
    el("status").textContent="Нагрузка - "+base.label+". В расчёте час машины стоит "+fmt(result.hourRate)+" ₽. В экономию СИБУРа включено "+fmt(result.capture*100,2)+"% стоимости высвобождённых часов.";
    const {perPost,network,geo,thresholds}=result;
    const cards=document.createDocumentFragment();
    card(cards,"Расчётный эффект после сопровождения",money(network.netRub),"Первый год с учётом подключения - "+money(network.year1Rub)+".");
    card(cards,"Экономия до расходов на сопровождение",money(network.grossRub),"Сопровождение всех постов - "+money(network.opexRub)+" в год.");
    card(cards,"В том числе вклад геосигнала МТС",money(geo.netRub),"Прирост к трём складским и диспетчерским модулям с учётом платы за геосигнал.");
    el("cards").replaceChildren(cards);
    const count=thresholds.posts;
    el("threshold").textContent=(network.netRub>=p.targetRub?"Расчётный эффект достигает цели ":"До цели ")+money(p.targetRub)+
      (network.netRub>=p.targetRub?" в год.":" в год не хватает "+money(p.targetRub-network.netRub)+".")+
      (count==null?" При этих условиях увеличение числа постов не даёт целевого результата.":" Минимум постов с таким потоком - "+fmt(count)+".");
    el("volume").textContent=fmt(result.tripsPerShift)+" рейсов за смену × "+fmt(result.shiftsPerYear,3)+" смен × "+
      fmt(result.posts)+" постов = "+fmt(result.networkTrips,1)+" рейсов в год. Это "+fmt(result.referenceShare*100,1)+
      "% относительно ориентира в "+fmt(limits.referenceShipments)+" автомобильных отправок группы. Охват проектных постов сверяется по уникальным номерам рейсов.";
    if(result.referenceShare>1) el("volume").textContent+=" Введённый объём превышает этот ориентир.";
    const example=study.examples[id];
    const clock=minutes=>{
      const m=Math.round(minutes);
      return String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0")+(m>=1440?" (+1)":"");
    };
    const start=example.openingHour*60;
    el("hours").textContent="Окон в смене - "+fmt(base.trips)+", с "+clock(start)+" до "+clock(start+example.shiftMinutes)+
      ". Пост обслуживает очередь до конца. В исходной модели последняя машина уезжает в среднем позже закрытия на "+
      fmt(base.rows.find(r=>r.mask===0).overtime_min)+" мин, с полным комплектом - на "+fmt(base.rows.find(r=>r.mask===15).overtime_min)+
      " мин. Если ворота закрываются строго в "+clock(start+example.shiftMinutes)+", требуется расчёт с переносом рейсов.";
    const metrics=[
      ["Сокращение очереди, машино-ч/год","hours",v=>fmt(v,1)],
      ["Стоимость высвобождённых часов до возврата","fullHoursValueRub",money],
      ["Из неё учтено у СИБУРа","capturedRub",money],
      ["Предотвращённые срочные подачи, в год","urgentAvoided",v=>fmt(v,1)],
      ["Экономия доплат за срочные подачи","urgentRub",money],
      ["Дополнительные плановые замены, в год","scheduledAdded",v=>fmt(v,1)],
      ["Изменение расходов на плановые замены","scheduledRub",money],
      ["Эксплуатация в год","opexRub",money],["Разовое подключение","capexRub",money]
    ];
    const rows=document.createDocumentFragment();
    for(const [label,key,format] of metrics){
      const tr=document.createElement("tr");
      for(const value of [label,...[perPost,network,geo].map(r=>format(r[key]))]){
        const td=document.createElement("td");td.textContent=value;tr.append(td);
      }
      rows.append(tr);
    }
    el("drivers").replaceChildren(rows);
    el("method").textContent="Среднее ожидание в одной смене "+fmt(result.beforeWaitMin,2)+" → "+fmt(result.afterWaitMin,2)+
      " мин/рейс по серии из "+fmt(result.replications)+" смен. Вклад геосигнала уже входит в результат сети. 95%-й интервал расчётного годового эффекта - "+
      network.netCI.map(v=>money(v)).join(" … ")+".";
    if(thresholds.capture!==null) el("method").textContent+=" Для достижения цели при выбранном числе постов нужно вернуть "+
      fmt(thresholds.capture*100,2)+"% стоимости высвобождённых часов.";
  }
  function example(synchronize){
    el("source").value="example";
    if(synchronize) applyExampleShift();
    selectInputs(true);draw();
  }
  el("source").addEventListener("change",()=>{
    if(el("source").value==="example"){example(true);return;}
    selectInputs(false);draw();
  });
  el("example").addEventListener("click",()=>example(true));
  document.getElementById("sim-example").addEventListener("click",()=>example(true));
  for(const key of ["posts","shifts","target","capture","rate"]) el(key).addEventListener("input",draw);
  el("content").hidden=false;
  example(false);
  return ()=>{
    if(getSelection().id!==limits.scenario) el("source").value="current";
    if(el("source").value==="current"){selectInputs(false);draw();}
  };
};
