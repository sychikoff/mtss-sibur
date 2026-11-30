// A network consists of distinct loading posts handling disjoint trips.
// Each post incurs its own full annual and one-time module costs.
(() => {
  "use strict";
  const data = globalThis.MTS_NETWORK_DATA;
  const defaults = Object.freeze({...data.defaults});
  function amount(v, label, {positive=false, integer=false, max=Infinity}={}) {
    if (!Number.isFinite(v) || (positive ? v <= 0 : v < 0) || v > max || (integer && !Number.isInteger(v))) {
      throw new RangeError("Проверьте поле «"+label+"».");
    }
    return v;
  }
  function compute(study, scenarioId, inputs={}) {
    const scenario = study.scenarios.find(s=>s.id===scenarioId);
    if (!scenario) throw new RangeError("Выберите рассчитанную смену.");
    const stats = study.networkMoments?.[scenarioId] || data.scenarios[scenarioId];
    if (!stats) throw new RangeError("Для этой смены отсутствуют парные результаты.");
    const p = {...defaults,...inputs};
    const posts = amount(p.posts,"Число постов",{positive:true,integer:true,max:100000});
    const shifts = amount(p.shiftsPerYear,"Смен на пост в год",{max:366*24*60/study.examples[scenarioId].shiftMinutes});
    const target = amount(p.targetRub,"Целевой результат",{positive:true});
    const reference = amount(p.referenceShipments,"Ориентир отправок группы",{positive:true});
    const res = study.detention.resource;
    const rate = amount(p.hourRate ?? res.rate_mid,"Стоимость машино-часа");
    const capture = amount(p.capture ?? res.capture,"Доля возврата",{max:1});
    const costs = study.tariffs;
    const byMask = Object.fromEntries(scenario.rows.map(row=>[row.mask,row]));
    function subtotal(before,after,m,numberOfPosts) {
      const factor = shifts*numberOfPosts;
      const hours = m.hours*factor;
      const urgentAvoided = m.urgent*factor, scheduledAdded = m.planned*factor;
      const urgentRub = urgentAvoided*costs.urgentRub*costs.realizedShare;
      const scheduledRub = -scheduledAdded*costs.scheduledRub*costs.realizedShare;
      const fullHoursValueRub = hours*rate, capturedRub = fullHoursValueRub*capture;
      const grossRub = capturedRub + urgentRub + scheduledRub;
      const opexRub = (byMask[after].running_cost_m-byMask[before].running_cost_m)*1e6*numberOfPosts;
      const capexRub = (byMask[after].initial_cost_m-byMask[before].initial_cost_m)*1e6*numberOfPosts;
      const netRub = grossRub - opexRub;
      const k = rate*capture;
      const margin = factor * Math.sqrt(Math.max(0, k*k*m.hoursMargin2 + 2*k*m.jointMargin + m.moneyMargin2));
      return {mask:after, before, hours, fullHoursValueRub,capturedRub,urgentAvoided,scheduledAdded,urgentRub,scheduledRub,
        grossRub,opexRub,capexRub,netRub,year1Rub:netRub-capexRub,netCI:[netRub-margin,netRub+margin]};
    }
    const rows = scenario.rows.map(r=>subtotal(0,r.mask,stats.byMask[r.mask],posts));
    const network = rows.find(row=>row.mask===15);
    const perPost = subtotal(0,15,stats.byMask[15],1);
    const geo = subtotal(7,15,stats.geo,posts);
    const perPostGeo = subtotal(7,15,stats.geo,1);
    const trips = scenario.trips;
    const tripsPerPost = shifts*trips;
    const networkTrips = posts*tripsPerPost;
    const grossPerTrip = networkTrips ? network.grossRub/networkTrips : null;
    function minCapture(result, goal) {
      const remainder = goal + result.opexRub-result.urgentRub-result.scheduledRub;
      if (remainder<=0) return 0;
      const threshold = remainder/result.fullHoursValueRub;
      return result.fullHoursValueRub>0 && threshold<=1 ? threshold : null;
    }
    return {
      tripsPerShift:trips, tripsPerPost,networkTrips,posts,shiftsPerYear:shifts,referenceShare:networkTrips/reference,
      referenceShipments:reference,replications:stats.replications,hourRate:rate,capture,targetRub:target,
      beforeWaitMin:byMask[0].wait_min_per_trip,afterWaitMin:byMask[15].wait_min_per_trip,
      overtime:stats.overtime,
      rows,perPost,network,geo,
      thresholds:{
        posts:perPost.netRub>0?Math.ceil(target/perPost.netRub):null,
        postsForPositive:perPost.netRub>0?1:null,
        volumeTrips:grossPerTrip>0?Math.ceil((target+network.opexRub)/grossPerTrip):null,
        capture:minCapture(network,target),captureForPositive:minCapture(network,0),
        geoFeePerPostRub:perPostGeo.grossRub,geoCaptureForPositive:minCapture(geo,0),
        geoTripsPerPostForPositive:perPostGeo.grossRub>0 ? Math.floor(perPostGeo.opexRub*tripsPerPost/perPostGeo.grossRub)+1 : null,
      },
    };
  }
  globalThis.MTS_NETWORK=Object.freeze({defaults,compute});
})();
