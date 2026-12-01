// Regenerate the published portfolio and report with the exact browser pricing kernel.
const fs = require("node:fs");
const path = require("node:path");
global.window = globalThis;
require("./results/web-data.js");
require("./network-data.js");
require("./network.js");
const {defaults, compute, portfolio} = MTS_NETWORK;
const model = MTS_SHIFT;
const primary = portfolio(model);
const peak = compute(model,defaults.scenario);
const n = (x,d=0) => x===null ? "не достигается" : x.toLocaleString("ru-RU",{minimumFractionDigits:d,maximumFractionDigits:d});
const m = x=>n(x/1e6,3);
const table = (headers,rows)=>[headers,headers.map(()=>"---"),...rows].map(r=>"| "+r.join(" | ")+" |").join("\n");
const coverageSensitivity=defaults.coverageGrid.map(coverage=>{
  const p=portfolio(model,{coverage}), h=compute(model,defaults.scenario,{coverage});
  return {coverage,portfolioNetRub:p.network.netRub,portfolioGeoRub:p.geo.netRub,peakNetRub:h.network.netRub,
    peakGeoRub:h.geo.netRub,peakGeoShapleyRub:h.shapley.geo,tierMasks:p.tiers.map(t=>t.mask)};
});
const noTender=portfolio(model,{tenderPct:0});
const noOTIF=portfolio(model,{tenderPct:0,otifRub:0});
const noOvertime=portfolio(model,{tenderPct:0,otifRub:0,crewRate:0});
const value = {config:defaults,portfolio:primary,peak,coverageSensitivity,shapley:peak.shapley,
  sensitivities:{noTenderRub:noTender.network.netRub,noTenderNoOtifRub:noOTIF.network.netRub,
    replacementAndDetentionOnlyRub:noOvertime.network.netRub}};
// Across a fixed set of 16 coalitions the OTIF price enters the Shapley value linearly.
const geoShapleyAt = price => compute(model,defaults.scenario,{otifRub:price,mask:15}).shapley.geo;
const intercept = geoShapleyAt(0);
const slope = geoShapleyAt(1)-intercept;
const thresholds = {
  atZeroOtifRub:intercept,
  networkLateDispatchesShapley:slope,
  otifRubForZeroShapley:slope>0 ? Math.max(0,-intercept/slope) : null,
  geoFeePerPostForZeroShapleyRub:model.tariffs.feesRub.geo+peak.shapley.geo/peak.posts,
  currentGeoFeePerPostRub:model.tariffs.feesRub.geo,
};
const withoutC=portfolio(model,{tiers:defaults.tiers.filter(t=>t.tier!=="C")});
const fixedTiers=primary.tiers.map(t=>({scenario:t.scenario,tier:t.tier,posts:t.posts,shiftsPerYear:t.shiftsPerYear,mask:t.mask}));
const fixedDownside=portfolio(model,{tiers:fixedTiers,tenderPct:0,otifRub:0,crewRate:0});
const installedBaseShapley = ((peak.rows[9].netRub-peak.rows[1].netRub) + (peak.rows[13].netRub-peak.rows[5].netRub))/2;
value.geoShapleyThresholds=thresholds;
value.sensitivities.withoutTierC={posts:withoutC.posts,networkTrips:withoutC.networkTrips,network:withoutC.network};
value.sensitivities.fixedBundleReplacementAndDetentionOnlyRub=fixedDownside.network.netRub;
value.conditionalGeoShapleyRub=installedBaseShapley;
const benchmark=peak.rows[15];
const full95=benchmark.netCI;
const plan = primary.network, geo=primary.geo;
const md=[
  "# Экономика цифровой диспетчерской отгрузки СИБУРа",
  "Расчётный годовой эффект портфеля составляет **"+m(plan.netRub)+" млн ₽**, из них **"+m(plan.hardNetRub)+" млн ₽** при сохранении базовой цены перевозки. Первый полный год с подключением и интеграцией даёт "+m(plan.year1Rub)+" млн ₽. Дополнительный геосигнал МТС в принятом составе даёт "+m(geo.netRub)+" млн ₽ в год после стоимости сервиса.",
  "## Какие посты входят в расчёт",
  table(["Уровень","Посты","Рейсы за смену","Смен на пост","Рейсы сети","Модули","Без изменения тарифа, млн ₽/год","С тендером, млн ₽/год","Из них гео, млн ₽/год"],
    primary.tiers.map(t=>[t.tier,n(t.posts),n(t.tripsPerShift),n(t.shiftsPerYear),n(t.networkTrips),"№ "+t.mask,m(t.network.hardNetRub),m(t.network.netRub),m(t.geo.netRub)])),
  "Всего "+n(primary.networkTrips)+" уникальных рейсов в год. Распределение по постам и сменам - плановый сценарий. Пермский ориентир 4 200 рейсов на пост получен из тоннажа и допущений о долях и загрузке машины. СИБУР сообщает более чем о 300 тыс. отправок автотранспортом в год. По реестру рейсов предстоит проверить, какие посты и отправки относятся к выбранным маршрутам. [Данные СИБУРа]("+defaults.sources.group+")",
  "Вариант № 13 объединяет готовность груза, резерв и геосигнал. На загруженных постах геосигнал добавляется к № 5, когда экономия на подтверждаемых статьях окупает его сопровождение. При низкой плотности предлагаем только электронную готовность № 1. Отрицательное значение в строке означает, что при показанных тарифах самостоятельный коммерческий запуск этого уровня требует дополнительных оснований. Управление окнами входит в № 15. При строгих договорных окнах его проверяют отдельно по цене нарушений на конкретном посту.",
  "Если при отборе разрешить пропустить шесть стандартных постов с отрицательным эффектом № 1, остаются "+n(withoutC.posts)+" постов, "+n(withoutC.networkTrips)+" рейсов, "+m(withoutC.network.netRub)+" млн ₽ в год, из них "+m(withoutC.network.hardNetRub)+" млн ₽ без изменения тендерной цены. Такой отбор экономит "+m(plan.capexRub-withoutC.network.capexRub)+" млн ₽ разовых вложений.",
  "## Годовая экономика и полная стоимость",
  table(["Показатель","Портфель","Из них геосигнал","Пиковая сеть, № 13¹","Пиковая сеть, № 15"],[
    ["Сэкономлено машино-часов, физический показатель","hours",x=>n(x,1)],
    ["Срочные замены предотвращены, шт.","urgentAvoided",x=>n(x,1)],["Дополнительные плановые подачи, шт.","scheduledAdded",x=>n(x,1)],
    ["Доплаты за срочные замены, млн ₽","urgentRub",m],["Доплаты за плановые замены, млн ₽","scheduledRub",m],
    ["Сверхурочные часы бригады, ч","overtimeHours",x=>n(x,1)],["Сокращение сверхурочных, млн ₽","overtimeRub",m],
    ["Предотвращены поздние отправления, шт.","lateAvoided",x=>n(x,1)],["Расходы на опоздания, млн ₽","otifRub",m],
    ["Договорной простой, млн ₽","detentionRub",m],["Сопровождение, млн ₽/год","opexRub",m],
    ["Годовой результат при 0% по тендеру, млн ₽","hardNetRub",m],["Снижение базовой цены по тендеру, млн ₽","tenderRub",m],
    ["Годовой результат после сопровождения, млн ₽","netRub",m],["Подключение модулей, млн ₽","vendorCapexRub",m],
    ["Интеграция заказчика, млн ₽","integrationRub",m],["Первый полный год после вложений, млн ₽","year1Rub",m],
    ["TCO за три года, млн ₽","tco3Rub",m],["Чистая выгода за три года, млн ₽","net3Rub",m],
    ["Простая окупаемость, мес.","paybackMonths",x=>n(x,1)],
  ].map(([label,key,fmt])=>[label,...[plan,geo,peak.rows[13],benchmark].map(r=>fmt(r[key]))])),
  "¹ Пиковая сеть - сравнительный ориентир: 20 одинаковых постов, 250 смен и 44 рейса за смену, всего 220 000 рейсов. Для прежнего полного состава № 15 при 0% тендерной стабилизации получается "+m(benchmark.hardNetRub)+" млн ₽ в год. Модельный 95%-й интервал полного состава с тендером составляет "+full95.map(m).join(" … ")+" млн ₽. Он учитывает парный разброс смен, цены и количество постов заданы отдельно.",
  "## Как перевести события в деньги",
  "Годовой результат без изменения цены рейса = оплаченные срочные доплаты, которых удалось избежать, минус дополнительные плановые доплаты + оплаченные сверхурочные бригады + подтверждённые расходы на опоздания + изменение требований за договорной простой − годовое сопровождение.",
  "Разность берём на одних и тех же заказах и сменах. Цена срочной замены сверх обычного фрахта - "+n(model.tariffs.urgentRub)+" ₽, плановой - "+n(model.tariffs.scheduledRub)+" ₽. Доля затрат СИБУРа по этим доплатам - "+n(100*model.tariffs.realizedShare)+"%. Наименование hard cash означает сценарий без пересмотра фрахта. Ставки и факт оплаты проверяются на площадке.",
  "После конца окна рампа дорабатывает до последней отправки. Разница времени завершения одной смены × число смен × "+n(defaults.crewRate)+" ₽/ч даёт сокращение сверхурочных всей бригады. В расчёт включается только фактически оплачиваемая часть. При обязательном закрытии ворот нужен отдельный режим с переносом остатка на следующий день.",
  "OTIF оценивается по отправлению позже модельного срока. Это показатель опоздания со склада. Чтобы оценить клиентский OTIF, нужны также доставка вовремя и комплектность. "+n(defaults.otifRub)+" ₽ на предотвращённое опоздание - допущение о расходах, остающихся после исключения замены машины, оплаты бригады и простоя. Проверка требует данных претензий и экспедирования.",
  "Договорной простой рассчитывается отдельно по каждому рейсу с учётом применимых условий. Общее условие Перми даёт 0 ₽ в этих сменах. Для сопоставления в калькуляторе доступны профили Нижнекамска и рыночного договора. Используется один профиль на рейс. [Условия перевозки]("+defaults.sources.contract+")",
  "Тендерная надстройка = число уникальных рейсов на подходящих направлениях × базовый фрахт ("+n(defaults.freightRub)+" ₽) × ожидаемая стабилизация ("+n(defaults.tenderPct,1)+"%). Сумма возникает только на загруженном направлении с электронной готовностью после пересмотра цены; в базовом фрахте исключены перечисленные доплаты и претензии. Порог нагрузки - "+n(defaults.tenderMinTrips)+" рейса за смену. Время ожидания остаётся физическим показателем. Нулевой тарифный эффект в портфеле даёт "+m(noTender.network.netRub)+" млн ₽; при нулевой цене опоздания также - "+m(noOTIF.network.netRub)+" млн ₽; если не сокращаются и оплаченные сверхурочные, остаётся "+m(noOvertime.network.netRub)+" млн ₽. При изменении ставок состав проходит повторную проверку окупаемости геосигнала.",
  "TCO за три года = настройка поставщика + интеграция заказчика + 3 × годовое сопровождение. Чистая выгода = 3 × валовая экономия − TCO. Простая окупаемость = 12 × разовые затраты / годовой результат после сопровождения при положительном результате; модель предполагает полный год работы и не дисконтирует денежные потоки. "+defaults.integrationNote,
  "Если фиксировать уже закупленный состав и убрать тендерную надстройку, цену опоздания и оплату сверхурочных одновременно, результат портфеля составит "+m(fixedDownside.network.netRub)+" млн ₽ в год. Разница с пересмотром состава показывает риск затрат на ранее подключённые услуги.",
  "## Сколько даёт геосигнал при разном покрытии",
  "Заново проигрываем те же заказы при трёх уровнях доступности геосигнала. Доля устаревших ETA составляет "+n(100*model.engineParameters.stale_probability)+"%. Разница № 13 и № 5 оценивает решение о покупке геосервиса для действующего контура готовности и резерва. Значение Шепли усредняет прирост по всем порядкам внедрения четырёх модулей.",
  table(["Покрытие","Составы A/B/C","Портфель, млн ₽/год","Вклад гео, портфель","Пиковая сеть, млн ₽/год","Вклад гео, пиковая сеть","Шепли гео, пиковая сеть"],coverageSensitivity.map(s=>[n(100*s.coverage)+"%",s.tierMasks.join("/"),m(s.portfolioNetRub),m(s.portfolioGeoRub),m(s.peakNetRub),m(s.peakGeoRub),m(s.peakGeoShapleyRub)])),
  table(["Шепли на пиковых постах, весь набор 0 → 15","млн ₽/год"],Object.entries(peak.shapley).map(([key,num])=>[model.modules.find(x=>x.id===key).label,m(num)])),
  "При базовых параметрах вклад геосигнала по Шепли по всем 16 вариантам составляет "+m(peak.shapley.geo)+" млн ₽ в год. Если рассматривать все 16 составов независимо от правила закупки, каждый дополнительный рубль расходов на опоздание увеличивает вклад геосигнала на "+n(slope,2)+" ₽/год по пиковой сети. При покрытии "+n(defaults.coverage*100)+"% вклад переходит через ноль при цене опоздания "+n(thresholds.otifRubForZeroShapley,2)+" ₽. При исходных "+n(defaults.otifRub)+" ₽ за опоздание предельная ежегодная плата за гео для нулевого Шепли составляет "+n(thresholds.geoFeePerPostForZeroShapleyRub,2)+" ₽ на пост при заложенных "+n(thresholds.currentGeoFeePerPostRub)+" ₽.",
  "Для площадки, уже купившей электронную готовность, можно отдельно оценить очерёдность подключения резерва и геосигнала без модуля окон. В этой игре двух модулей вклад геосигнала по Шепли составляет "+m(installedBaseShapley)+" млн ₽ в год по пиковой сети. Это среднее приростов № 1 → № 9 и № 5 → № 13. После подключения резерва непосредственно наблюдаемый прирост к № 5 составляет "+m(peak.candidateGeo.netRub)+" млн ₽. Три оценки отвечают на разные решения.",
  "## Как воспроизвести",
  "Из каталога stand выполните `python -B shift/run.py --check`, `python -B shift/network_model.py --check` и `node shift/network-case.cjs --check`. [Настройки портфеля](network-config.json) · [События и цены](config.json) · [Исходные парные прогоны](results/replications.csv) · [Кривые покрытия](results/geo_coverage.json) · [Результат для всех составов](network-case.json)."
].join("\n\n")+"\n";
for (const [file,content] of [["network-case.json",JSON.stringify(value,null,2)+"\n"],["network-report.md",md]]) {
  const dest=path.join(__dirname,file);
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(dest,"utf8").replace(/\r\n/g,"\n")!==content) throw Error(file+" differs");
  } else fs.writeFileSync(dest,content);
}
console.log("Portfolio "+m(plan.netRub)+" million RUB/year; no tender "+m(plan.hardNetRub)+"; geo "+m(geo.netRub)+".");
