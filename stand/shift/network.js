// All monetary amounts are RUB. Every delta compares identical simulated shifts.
(() => {
  "use strict";
  const data = globalThis.MTS_NETWORK_DATA;
  const defaults = Object.freeze(data.defaults);
  const drivers = ["urgentAvoided","scheduledAdded","overtimeHours","lateAvoided","hours",
    "urgentRub","scheduledRub","overtimeRub","otifRub","detentionRub","tenderRub",
    "opexRub","vendorCapexRub","integrationRub"];
  const modules = ["warehouse","slot","reserve","geo"];
  function amount(value, label, max=Infinity, integer=false) {
    if (!Number.isFinite(value) || value < 0 || value > max || (integer && !Number.isInteger(value)))
      throw new RangeError("Проверьте поле «"+label+"».");
    return value;
  }
  function finish(row) {
    row.capexRub = row.vendorCapexRub+row.integrationRub;
    row.hardGrossRub = row.urgentRub+row.scheduledRub+row.overtimeRub+row.otifRub+row.detentionRub;
    row.hardNetRub = row.hardGrossRub-row.opexRub;
    row.grossRub = row.hardGrossRub+row.tenderRub;
    row.netRub = row.hardNetRub+row.tenderRub;
    row.year1Rub = row.netRub-row.capexRub;
    row.tco3Rub = row.capexRub+3*row.opexRub;
    row.net3Rub = 3*row.grossRub-row.tco3Rub;
    row.paybackMonths = row.netRub>0 ? 12*row.capexRub/row.netRub : null;
    return row;
  }
  function compute(study, scenarioId, inputs={}) {
    const scenario = study.scenarios.find(s=>s.id===scenarioId);
    if (!scenario) throw new RangeError("Выберите рассчитанную смену.");
    const costs = study.tariffs;
    const localPrices = Object.fromEntries(["crewRate","otifRub","tenderPct","freightRub","tenderMinTrips","eligibleFreightShare"]
      .filter(k=>costs[k]!==undefined).map(k=>[k,costs[k]]));
    const p = {...defaults,...localPrices,claimShare:study.detention.claim_share,
      urgentRub:costs.urgentRub, scheduledRub:costs.scheduledRub, realizedShare:costs.realizedShare,
      annualFeeRub:costs.feesRub, initialCostRub:costs.initialRub,...inputs};
    const coverage = amount(inputs.coverage ?? study.engineParameters.geo_coverage,"Покрытие",1);
    const custom = study.networkMoments?.[scenarioId];
    if (custom && coverage!==study.engineParameters.geo_coverage)
      throw new RangeError("Измените покрытие в параметрах пользовательской смены и повторите прогон.");
    const stats = custom || (coverage===defaults.coverage ? data.scenarios[scenarioId] : data.coverage[coverage]?.[scenarioId]);
    if (!stats) throw new RangeError("Для заданного покрытия не проводился парный прогон.");
    const posts = amount(p.posts,"Число постов",100000,true);
    if (!posts) throw new RangeError("Укажите хотя бы один пост.");
    const shifts = amount(p.shiftsPerYear,"Смен на пост в год",366*24*60/study.examples[scenarioId].shiftMinutes);
    const trips = scenario.trips, tripsPerPost = shifts*trips, networkTrips = posts*tripsPerPost;
    const threshold = amount(p.geoMinTrips,"Порог загрузки для геосигнала");
    const congestion = trips >= amount(p.tenderMinTrips,"Порог тендерного тарифа");
    const contractIndex = ["perm","nknh","market"].indexOf(p.profile);
    if (contractIndex<0) throw new RangeError("Неизвестный профиль договора.");
    const weights = [amount(p.urgentRub??costs.urgentRub,"Срочная подача"),-amount(p.scheduledRub??costs.scheduledRub,"Плановая подача"),
      amount(p.crewRate,"Ставка бригады"),amount(p.otifRub,"Затраты на опоздание"),0,0,0];
    const share = amount(p.realizedShare??costs.realizedShare,"Доля затрат на подачи",1);
    weights[0]*=share; weights[1]*=share;
    weights[4+contractIndex] = amount(p.claimShare,"Оплаченная доля требований",1);
    const tenderPerTrip = congestion ? amount(p.eligibleFreightShare,"Доля применимых линий",1)*
      amount(p.freightRub,"Базовый тариф")*amount(p.tenderPct,"Изменение тендерной цены",100)/100 : 0;
    const integrationShared = amount(p.integrationSharedRub,"Общая интеграция");
    const integrationPerPost = amount(p.integrationPerPostRub,"Интеграция на посту");
    const fees = {...costs.feesRub,...p.annualFeeRub}, setup = {...costs.initialRub,...p.initialCostRub};
    function moduleCost(table,before,after) {
      return modules.reduce((sum,key,i)=>sum+((after>>i&1)-(before>>i&1))*amount(table[key],key),0);
    }
    function subtotal(before, after, moment, count) {
      const f = shifts*count;
      const x = moment.mean.map(v=>v*f);
      const fee = moduleCost(fees,before,after)*count;
      const row = finish({before, mask:after, urgentAvoided:x[0],scheduledAdded:x[1],overtimeHours:x[2],lateAvoided:x[3],hours:x[7],
        urgentRub:x[0]*weights[0], scheduledRub:x[1]*weights[1], overtimeRub:x[2]*weights[2],
        otifRub:x[3]*weights[3], detentionRub:x[4+contractIndex]*weights[4+contractIndex],
        tenderRub:((after&1)-(before&1))*tenderPerTrip*trips*f, opexRub:fee,
        vendorCapexRub:moduleCost(setup,before,after)*count,
        integrationRub:((after>0)-(before>0))*(integrationShared+integrationPerPost*count)});
      let variance=0, k=0;
      for (let i=0;i<weights.length;i++) for(let j=0;j<=i;j++)
        variance += (i===j?1:2)*weights[i]*weights[j]*moment.marginCov[k++];
      const radius=f*Math.sqrt(Math.max(0,variance));
      row.netCI=[row.netRub-radius,row.netRub+radius];
      return row;
    }
    const rows = Array.from({length:16},(_,mask)=>subtotal(0,mask,stats.byMask[mask],posts));
    const candidateGeo = subtotal(5,13,stats.geoByMask[13],posts);
    const recommendedMask = trips<threshold ? 1 : candidateGeo.hardNetRub>0 ? 13 : 5;
    const mask = amount(p.mask??recommendedMask,"Набор модулей",15,true);
    const geo = (mask&8) ? subtotal(mask-8,mask,stats.geoByMask[mask],posts) : subtotal(0,0,stats.byMask[0],posts);
    const metrics = scenario.rows;
    const wait0=metrics.find(r=>r.mask===0).wait_min_per_trip;
    const zeroHours=stats.byMask[0].mean[7];
    const afterWaitMin=wait0-(stats.byMask[mask].mean[7]-zeroHours)*60/trips;
    const geoPerPostGross= candidateGeo.hardGrossRub/posts;
    return {scenario:scenarioId,mask,recommendedMask,posts,coverage,tripsPerShift:trips,shiftsPerYear:shifts,tripsPerPost,networkTrips,
      beforeWaitMin:wait0,afterWaitMin,replications:stats.replications,profile:p.profile,
      rows,network:rows[mask],perPost:subtotal(0,mask,stats.byMask[mask],1),geo,candidateGeo,
      overtime:{before:stats.overtimeByMask[0],after:stats.overtimeByMask[mask]},
      thresholds:{geoTripsPerPostForPositive:geoPerPostGross>0 ? Math.floor(tripsPerPost*(candidateGeo.opexRub/posts)/geoPerPostGross)+1:null},
      shapley:shapley(rows)};
  }
  function shapley(rows) {
    // Across 4! orderings a coalition of size 0/1/2/3 gets weight 1/4,1/12,1/12,1/4.
    const values = {};
    for (const [i,key] of modules.entries()) {
      const bit=1<<i;
      let value=0;
      for (let mask=0;mask<16;mask++) if (!(mask&bit)) {
        const size=modules.reduce((n,_,j)=>n+(mask>>j&1),0);
        value+=(rows[mask|bit].netRub-rows[mask].netRub)*[1/4,1/12,1/12,1/4][size];
      }
      values[key]=value;
    }
    return values;
  }
  function portfolio(study, inputs={}) {
    const p = {...defaults,...inputs};
    if (!Array.isArray(p.tiers) || !p.tiers.length) throw new RangeError("Добавьте хотя бы один тип поста.");
    const tiers=[];
    for(const item of p.tiers) {
      if (amount(item.posts,"Число постов уровня",100000,true)===0) continue;
      const result=compute(study,item.scenario,{...inputs,...item,integrationSharedRub:0});
      tiers.push({tier:item.tier,...result});
    }
    if (!tiers.length) throw new RangeError("Укажите хотя бы один пост.");
    function total(field) {
      const sum=Object.fromEntries(drivers.map(key=>[key,tiers.reduce((s,t)=>s+t[field][key],0)]));
      const active = tiers.some(t=>t.mask);
      const firstDeployment = field==="network" ? active : active && tiers.every(t=>(t.mask&7)===0);
      if (firstDeployment) sum.integrationRub+=amount(p.integrationSharedRub,"Общая интеграция");
      return finish(sum);
    }
    return {tiers,network:total("network"),geo:total("geo"),posts:tiers.reduce((s,t)=>s+t.posts,0),
      networkTrips:tiers.reduce((s,t)=>s+t.networkTrips,0)};
  }
  globalThis.MTS_NETWORK=Object.freeze({defaults,compute,portfolio});
})();
