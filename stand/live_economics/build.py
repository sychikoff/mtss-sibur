"""Rebuild the portable inputs, Russian Excel-compatible CSV and single-file calculator."""
import argparse
import csv
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SHIFT = ROOT.parent / "shift"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def data():
    c, s, ep = read(SHIFT / "config.json"), read(SHIFT / "results/summary.json"), read(ROOT / "episode.json")
    site, prices, det = c["site"], c["prices"], c["detention"]
    fields = []
    def field(key, label, value, unit, group, status, check, lower=0, upper=None, source=""):
        fields.append(dict(id=key, label=label, value=value, unit=unit, group=group, status=status,
                           check=check, min=lower, max=upper, source=source))
    sitegroup = "Поток поста"
    field("tonnes","Отгрузка склада и ангаров", site["tons"], "т/год", sitegroup, "Объём из ТЗ; годовой период принят для сценария",
          "Сверить вес завершённых отгрузок за год; исключить повторную догрузку.",source=site["source"])
    field("roadPct","Доля автотранспорта",site["road_share"]*100,"%",sitegroup,"Допущение",
          "Проверить вид транспорта по каждой отгрузке.",upper=100)
    field("gatePct","Доля рейсов выбранного поста",site["gate_share"]*100,"%",sitegroup,"Допущение",
          "Привязать рейс к фактической рампе.",upper=100)
    field("payload","Вес груза на рейс",site["tons_per_truck"],"т/рейс",sitegroup,"Допущение",
          "Разделить вес по автовесам на число уникальных рейсов.",lower=0.01)
    scan = "Событие последней паллеты"
    field("manualLag","Время до ручного подтверждения A",ep["manualConfirmMinute"]-ep["decisionMinute"],"мин",scan,
          "Условие демонстрации","Замерить от физической комплектности до получения ручного подтверждения диспетчером.",upper=180)
    field("loading","Занятость рампы одной погрузкой",ep["loadingMinute"],"мин",scan,"Условие демонстрации",
          "Замерить обслуживание обеих машин; в этой иллюстрации длительность одинакова.",lower=0.01,upper=180)
    field("eligiblePct","Доля пар, где согласован выбранный договор и разрешён обмен",100,"%",scan,"Граница иллюстрации",
          "100% здесь задаёт однородный тарифный портфель. Указать долю действительно сопоставимых пар.",upper=100)
    field("eventPct","Доля допустимых пар с таким же предотвращённым ожиданием",5,"%",scan,"Проверка чувствительности",
          "Разделить число непересекающихся аналогичных эпизодов на число допустимых пар. Частота для СИБУРа неизвестна.",upper=100)
    field("freeMinutes","Включённое время обработки",det["market"]["free_min"],"мин",scan,"Прайс 20-тонной фуры в Москве и области",
          "Сверить начало договорного срока по заявке. Для примера используется более позднее из окна и прибытия.",upper=1440,source=det["market"]["source"])
    field("claimRate","Ставка сверхнормативного простоя",det["market"]["rate"],"₽/ч",scan,"Прайс BAGAN-AUTO",
          "Проверить тариф для направления, налоговую базу и округление. Здесь расчёт по минутам.",source=det["market"]["source"])
    field("claimPaidPct","Доля подтверждённых и оплаченных требований",det["claim_share"]*100,"%",scan,"Допущение",
          "Прямую экономию даёт изменение счёта заказчика после возмещений.",upper=100)
    group = "Стоимость времени машины"
    field("hourRate","Цена машино-часа",det["resource"]["rate_mid"],"₽/ч",group,"Середина пермского диапазона 2 400-3 500 ₽/ч",
          "20-тонная машина, наличная цена без НДС. Запросить цену за фактически закупаемые часы.",source=det["resource"]["source"])
    field("capturePct","Возвращаемая заказчику доля стоимости часов",det["resource"]["capture"]*100,"%",group,"Допущение",
          "Зафиксировать скидку или отмену оплачиваемого блока. Если договор не меняется, ввести 0%.",upper=100)
    group = "Доплаты за замены в модели полной смены"
    field("urgentRub","Надбавка к обычному тарифу за срочную замену",prices["urgent_rub"],"₽/замена",group,"Допущение",
          "Брать сумму сверх обычной перевозки из счёта.")
    field("advanceRub","Надбавка за заранее вызванную замену",prices["scheduled_rub"],"₽/замена",group,"Допущение",
          "Учесть оплаченные вызовы и отмены за год.")
    field("payerPct","Доля доплат СИБУРа после возмещений",prices["realized_share"]*100,"%",group,"Допущение",
          "Уточнить у закупок, кто в итоге несёт расходы.",upper=100)
    loads = {}
    for level in s["scenarios"]:
        values = {}
        for pivot in ("full","geo"):
            result = level["contrasts"][pivot]
            scale = 1000 / result["annual_trips"]
            values[pivot+"Urgent"] = result["annual_urgent_saved"]*scale
            values[pivot+"Planned"] = result["annual_scheduled_added"]*scale
            values[pivot+"Wait"] = result["wait_saving_min"]
        loads[level["id"]] = values
    for pivot,label in [("full","Весь комплект"),("geo","Прирост геосигнала")]:
        for suffix, title, unit in [
                ("Urgent","предотвращённые срочные замены","на 1 000 рейсов"),
                ("Planned","дополнительные плановые замены","на 1 000 рейсов"),
                ("Wait","сокращение очереди","мин/рейс")]:
            key = pivot+suffix
            field(key,label+" - "+title,loads["site"][key],unit,group,"Разность модельных прогонов",
                  "1 024 одинаковых смены в каждом режиме. Выбор нагрузки подставляет её собственную оценку.",
                  lower=-1000)
    group = "Расходы по модулям"
    for key, short, name in [("warehouse","Warehouse","Готовность груза"),("slot","Slots","Управление окнами"),
                             ("reserve","Reserve","Резерв транспорта"),("geo","Geo","Геосигнал МТС")]:
        field("fee"+short,name+" - сопровождение",prices["annual_fee_rub"][key],"₽/год",group,
              "Сценарная смета","Для сканирования с окнами учитываются первые два модуля. Для полного комплекта все четыре.")
        field("initial"+short,name+" - однократное подключение",prices["initial_cost_rub"][key],"₽",group,
              "Сценарная смета","Подставить стоимость внедрения по КП с интеграцией и пусконаладкой.")
    perm = {**det["perm"], "window_min":det["window_min"],"opening":8*60}
    return {"episode":ep, "fields":fields,"loads":loads,"perm":perm}


HEADINGS = ["Группа","Параметр","Значение","Единица","Статус / основание","Что проверить","Источник","Ключ"]


def files():
    reference = data()
    payload = json.dumps(reference, ensure_ascii=False, separators=(",",":"))
    inputs = "globalThis.MTS_LIVE_INPUTS = " + payload.replace("<","\\u003c") + ";\n"
    csvdata = io.StringIO(newline="")
    writer = csv.writer(csvdata, delimiter=";", lineterminator="\r\n")
    writer.writerow(HEADINGS)
    for f in reference["fields"]:
        writer.writerow([f["group"],f["label"],format(f["value"],".12g").replace(".",","),f["unit"],
                         f["status"],f["check"],f["source"],f["id"]])
    template = (ROOT / "drivers.template.html").read_text(encoding="utf-8")
    html = template.replace("/* $INPUTS */", inputs).replace("/* $CALC */", (ROOT / "live-calc.js").read_text(encoding="utf-8"))
    return {"drivers.html":html.encode(),"drivers.csv":csvdata.getvalue().encode("utf-8-sig"),"live-inputs.js":inputs.encode()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for name, contents in files().items():
        target = ROOT / name
        if args.check:
            if not target.is_file() or target.read_bytes() != contents:
                parser.exit(1, f"Rebuild required for {name}.\n")
        else:
            target.write_bytes(contents)
