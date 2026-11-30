// Build the saved network case with the same calculator displayed on screen.
const fs = require("node:fs");
const path = require("node:path");
global.window = globalThis;
require("./results/web-data.js");
require("./network-data.js");
require("./network.js");
const {defaults,compute} = MTS_NETWORK;
const r = compute(MTS_SHIFT,defaults.scenario);
const network = r.network;
const geo = r.geo;
const cost = MTS_SHIFT.tariffs;
const base = MTS_SHIFT.engineParameters;
const curve = [0,.10,.20,.25,.30,.50].map(capture => {
  const x = compute(MTS_SHIFT,defaults.scenario,{capture});
  return {capture,netRub:x.network.netRub,geoRub:x.geo.netRub};
});
const loads = MTS_SHIFT.scenarios.map(s=>{
  const x = compute(MTS_SHIFT,s.id);
  return {id:s.id,trips:s.trips,networkTrips:x.networkTrips,netRub:x.network.netRub,geoRub:x.geo.netRub};
});
const n = (v,places=0)=>new Intl.NumberFormat("ru-RU",{minimumFractionDigits:places,maximumFractionDigits:places}).format(v);
const m = x=>n(x/1e6,3);
const d = r.thresholds;
const fmtCI = limits=>limits.map(m).join(" … ");
const best = r.rows.reduce((a,b)=>a.netRub>=b.netRub?a:b);
const bestModules = MTS_SHIFT.modules.filter(module=>module.bit&best.mask)
  .map(module=>module.label.charAt(0).toLowerCase()+module.label.slice(1));
const result = {config:defaults,result:r,sensitivity:{capture:curve,loads}};
const markdown = `# Диспетчеризация отгрузки для СИБУРа

**Расчётный эффект для СИБУРа - ${n(network.netRub/1e6,2)} млн ₽ за полный год после сопровождения.** Из этой суммы ${n(geo.netRub/1e6,2)} млн ₽ даёт геосигнал МТС. На один пост приходится ${n(r.perPost.netRub/1e6,2)} млн ₽ в год. В первый год при запуске всех ${r.posts} постов и разовых затратах ${n(network.capexRub/1e6,2)} млн ₽ эффект составляет ${n(network.year1Rub/1e6,2)} млн ₽.

## Сеть постов отгрузки

Проект рассчитан на ${r.posts} постов. На каждом диспетчер назначает ${r.tripsPerShift} окна за ${MTS_SHIFT.examples[defaults.scenario].shiftMinutes/60} часов, а склад обслуживает машины до отправления последней. При ${r.shiftsPerYear} таких сменах один пост принимает ${n(r.tripsPerPost)} уникальных рейсов за год, вся сеть - ${n(r.networkTrips)}. У каждого поста своя очередь, транспортный резерв и смета подключения и сопровождения. Смена окна или повторный въезд одной машины сохраняют номер рейса.

СИБУР сообщает о более чем 300 тыс. грузов, которые компания ежегодно отправляет автотранспортом. Если одному рейсу соответствует одна отправка, проектный поток составляет ${n(100*r.referenceShare,1)}% от ориентира в 300 тыс. отправок группы. Пермская площадка задаёт исходный процесс. Для развёртывания сети СИБУР и МТС смогут отобрать сопоставимые посты по журналам ворот, числу уникальных рейсов и условиям оплаты перевозок. [Статистика СИБУРа](${defaults.sources.group})

## Эксперимент

Использован опубликованный сценарий пиковой смены. На каждом из ${n(r.replications)} начальных чисел сгенерированы общие для 16 составов модулей машины, окна, грузы, события на дороге и доступность замен. Четыре модуля отвечают за готовность груза, окна, резерв транспорта и геосигнал. Сравнение 0 → 15 оценивает полный комплект. Сравнение 7 → 15 оценивает добавление геосигнала к трём работающим модулям. Порядок и ограничения обслуживания сохранены. Годовой поток задан числом смен на пост. График показательной смены воспроизводит один из этих повторов.

Среднее ожидание до начала обслуживания составляет ${n(r.beforeWaitMin,2)} мин/рейс в исходном режиме и ${n(r.afterWaitMin,2)} мин/рейс с полным комплектом. На каждую машину высвобождается ${n(r.beforeWaitMin-r.afterWaitMin,2)} минуты. Физическая погрузка в обоих режимах занимает ${base.loading_range_min.join("–")} мин. Проверка у ворот занимает ${base.paper_check_range_min.join("–")} мин в исходном режиме и ${base.digital_check_range_min.join("–")} мин при электронной сверке. На пике несколько минут ускорения обслуживания меняют очередь следующих машин.

В исходном режиме рампа завершает работу позже последнего планового часа в ${n(r.overtime.before.shiftsLate)} из ${n(r.replications)} смен. Среднее время до окончания обслуживания сверх 12-часового окна составляет ${n(r.overtime.before.meanMinutes,2)} мин, 95-й процентиль - ${n(r.overtime.before.p95Minutes,2)} мин. У полного комплекта соответствующие показатели - ${n(r.overtime.after.shiftsLate)} смен, ${n(r.overtime.after.meanMinutes,2)} и ${n(r.overtime.after.p95Minutes,2)} мин. При одном блоке окон в сутки максимальная задержка закрытия ${n(Math.max(r.overtime.before.maxMinutes,r.overtime.after.maxMinutes),2)} мин укладывается в перерыв до следующего блока. При обязательном закрытии в 20:00 нужно заново смоделировать перенос незавершённых заявок. Сокращение оплачиваемой переработки сотрудников в экономике не учитывается.

## Из чего складывается эффект для СИБУРа

Меньшее ожидание у ворот высвобождает ${n(network.hours)} машино-часа в год. Если ${n(r.capture*100)}% их стоимости возвращается СИБУРу через тариф или сокращение оплачиваемых часов, транспортные расходы снижаются на ${n(network.capturedRub/1e6,2)} млн ₽. Изменение срочных и плановых подач добавляет ${n((network.urgentRub+network.scheduledRub)/1e6,2)} млн ₽. Сопровождение всех постов стоит ${n(network.opexRub/1e6,2)} млн ₽ в год.

| Показатель | Один пост, весь комплект | Сеть, весь комплект | Сеть, прирост только геосигнала |
|---|---:|---:|---:|
${[
  ["Высвобождено машино-часов", "hours",x=>n(x,1)],
  ["Стоимость часов до возврата заказчику, млн ₽","fullHoursValueRub",m],
  ["Возвращается заказчику, млн ₽","capturedRub",m],
  ["Предотвращено срочных замен, в среднем за год","urgentAvoided",x=>n(x,1)],
  ["Дополнительные плановые замены, в среднем за год","scheduledAdded",x=>n(x,1)],
  ["Экономия на срочных подачах, млн ₽","urgentRub",m],
  ["Изменение расходов на плановые замены, млн ₽","scheduledRub",m],
  ["Валовой эффект, млн ₽","grossRub",m],
  ["Сопровождение, млн ₽/год","opexRub",m],
  ["Годовой результат, млн ₽","netRub",m],
  ["95%-й интервал среднего модельного результата, млн ₽","netCI",fmtCI],
  ["Разовое подключение, млн ₽","capexRub",m],
  ["Первый год с подключением, млн ₽","year1Rub",m],
].map(([label,key,fmt])=>"| "+[label,...[r.perPost,network,geo].map(x=>fmt(x[key]))].join(" | ")+" |").join("\n")}

Стоимость машино-часа в расчёте - ${n(r.hourRate)} ₽. Это середина опубликованного пермским перевозчиком диапазона от 2 400 до 3 500 ₽/ч для машины грузоподъёмностью 20 т при оплате наличными без НДС. Для каждого поста размер возврата определяют по условиям договора и фактически оплаченным часам. Выплаты за простой и ФОТ исключены из суммы, чтобы одни часы учитывались один раз. [Прайс перевозчика](${defaults.sources.hourRate})

Срочная замена стоит ${n(cost.urgentRub)} ₽ сверх обычной перевозки, плановая - ${n(cost.scheduledRub)} ₽. Принятая доля расходов заказчика после возмещений - ${n(100*cost.realizedShare)}%. Надбавки и расходы на модули - сценарная смета. Геосигнал даёт ${m(geo.netRub)} млн ₽ в год после оплаты сервиса, его вклад уже включён в общий результат. Порог цены геосервиса - ${n(d.geoFeePerPostRub)} ₽ за пост в год. В модели предусмотрено ${n(cost.feesRub.geo)} ₽ в год на пост и ${n(cost.initialRub.geo)} ₽ на подключение геомодуля. При той же плотности смен геосигнал покрывает собственное ежегодное сопровождение начиная с ${n(d.geoTripsPerPostForPositive)} рейсов на пост. Модель предполагает ${n(base.stale_probability*100)}% устаревших прогнозов перевозчика и ${n(base.geo_coverage*100)}% доступности дополнительного сигнала. Для площадки с уже действующим мониторингом нужны наблюдения фактического запаздывания и покрытия.

## При каком потоке эффект превышает ${n(r.targetRub/1e6)} млн ₽

Для достижения ${n(r.targetRub/1e6)} млн ₽ по средней оценке требуется минимум ${d.posts} целых постов при заданном годовом потоке на пост, либо ${n(d.volumeTrips)} уникальных рейсов на ${r.posts} постах с той же плотностью смен. При ${n(r.networkTrips)} рейсах требуется вернуть заказчику минимум ${n(100*d.capture,3)}% стоимости высвобождённого времени. Расчётный запас до цели - ${m(network.netRub-r.targetRub)} млн ₽. Нижняя граница модельного интервала ${m(network.netCI[0])} млн ₽. Среди 16 составов наивысший средний денежный результат имеет набор с кодом ${best.mask} (${m(best.netRub)} млн ₽/год). Состав этого набора - ${bestModules.join(", ") || "исходный процесс"}.

| Доля возврата стоимости часов | Вся сеть, млн ₽/год | В том числе геосигнал, млн ₽/год |
|---|---:|---:|
${curve.map(x=>"| "+[n(100*x.capture)+"%",m(x.netRub),m(x.geoRub)].join(" | ")+" |").join("\n")}

При тех же ${r.posts} постах и ${r.shiftsPerYear} сменах меняется и годовой объём, если часто встречаются смены меньшей плотности.

| Рейсов за смену | Уникальных рейсов сети | Полный комплект, млн ₽/год | Из них геосигнал, млн ₽/год |
|---:|---:|---:|---:|
${loads.map(x=>"| "+[x.trips,n(x.networkTrips),m(x.netRub),m(x.geoRub)].join(" | ")+" |").join("\n")}

Интервалы учитывают разброс результатов на парных синтетических сменах и совместное изменение времени и расходов на замены. При переходе от поста к сети обе границы линейно увеличиваются. Предположения о переносимости процесса, доступности транспорта, нагрузке и цене остаются общими. Для проверки нужны часы ворот, идентификаторы уникальных рейсов, изменения платных подач и реальные взаиморасчёты.

## Воспроизведение

В папке прототипа выполните \`python -B shift/run.py --check\`, затем \`python -B shift/network_model.py --check\` и \`node shift/network-case.cjs --check\`. Параметры сети заданы в [конфигурации](network-config.json). В [машиночитаемом расчёте](network-case.json) сохранены все 16 составов и чувствительность к возврату и нагрузке. Для пересчёта после изменения конфигурации запустите две последние команды без \`--check\`.
`;
for (const [filename,content] of [["network-case.json",JSON.stringify(result,null,2)+"\n"],["network-report.md",markdown]]) {
  const dest = path.join(__dirname, filename);
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(dest,"utf8").replace(/\r\n/g,"\n") !== content) throw Error(filename+" differs");
  } else fs.writeFileSync(dest,content);
}
console.log("Network scenario: "+m(network.netRub)+" million RUB/year; paired geo contribution "+m(geo.netRub)+".");
