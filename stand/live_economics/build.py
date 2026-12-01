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
    c, ep = read(SHIFT / "config.json"), read(ROOT / "episode.json")
    network_js = (SHIFT / "network-data.js").read_text(encoding="utf-8")
    defaults = json.loads(network_js.partition("=")[2].strip().removesuffix(";"))["defaults"]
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
    loads_by_id = {item["id"]:item["trips"] for item in c["scenarios"]}
    group = "Состав сети"
    for tier in defaults["tiers"]:
        label = f'Группа {tier["tier"]} ({loads_by_id[tier["scenario"]]} за смену)'
        field("posts" + tier["tier"], label + " - число постов", tier["posts"], "постов", group,
              "Допущение", "Включать посты с самостоятельным потоком. Каждая машина учитывается один раз.", upper=100000)
        field("shifts" + tier["tier"], label + " - смен на пост", tier["shiftsPerYear"], "смен/год", group,
              "Допущение", "Сверить частоту смен этой плотности с журналом рампы.")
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
    group = "Экономика смены"
    field("urgentRub", "Доплата за срочную замену", prices["urgent_rub"], "₽/замена", group, "Допущение",
          "Сверить доплату сверх базовой перевозки с оплаченными счетами.")
    field("advanceRub", "Доплата за плановую замену", prices["scheduled_rub"], "₽/замена", group, "Допущение",
          "Учесть оплаченные вызовы и отмены в реестре замен.")
    field("payerPct", "Доля доплат за замены, которую несёт СИБУР", prices["realized_share"] * 100, "%", group,
          "Допущение", "Учитывать суммы после возмещений перевозчика.", upper=100)
    field("shiftClaimPct", "Доля оплачиваемых требований по выбранному договору", det["claim_share"] * 100,
          "%", group, "Допущение", "Сверить подтверждённые претензии с фактическими выплатами. При общем профиле Перми в рассчитанных сменах выставляемого простоя нет.", upper=100)
    field("crewRate", "Час сверхурочной работы всей бригады", defaults["crewRate"], "₽/ч", group,
          "Допущение", "Сверить дополнительную оплату погрузчиков и персонала ворот по табелям. При фиксированной оплате ввести 0.")
    field("otifRub", "Отдельные расходы на одно позднее отправление", defaults["otifRub"], "₽/отправление", group,
          "Оценка риска SLA", "Ввести среднюю сумму по всем опозданиям с учётом оплачиваемой доли. Исключить доплаты за замену, простой и сверхурочные. При отсутствии расходов ввести 0.")
    group = "Условия будущего тендера"
    field("freightRub", "Базовая ставка рейса", defaults["freightRub"], "₽/рейс", group,
          "Допущение", "Использовать тариф без отдельно учтённых доплат, простоя и штрафов.")
    field("tenderPct", "Снижение базовой ставки при новом тендере", defaults["tenderPct"], "%", group,
          "Допущение", "Сверить с сопоставимыми тендерными предложениями. При действующей ставке указать 0.", upper=100)
    field("eligibleFreightPct", "Доля рейсов подходящего направления в тендере", defaults["eligibleFreightShare"] * 100,
          "%", group, "Допущение", "Сверить перечень загруженных направлений и исключить повторы одного рейса.", upper=100)
    group = "Затраты СИБУРа на внедрение"
    field("integrationSharedRub", "Общая интеграция для сети", defaults["integrationSharedRub"], "₽ однократно",
          group, "Допущение", "SAP EWM / AXELOT YMS, проверка событий ZIIoT и электронные документы. Уточнить со службами ИТ и закупок.")
    field("integrationPerPostRub", "Настройка интеграции и обучение на посту", defaults["integrationPerPostRub"], "₽/пост",
          group, "Допущение", "Сверить трудоёмкость привязки ворот, приёмочных испытаний и обучения.")
    group = "Расходы по модулям"
    for key, short, name in [("warehouse","Warehouse","Готовность груза"),("slot","Slots","Управление окнами"),
                             ("reserve","Reserve","Резерв транспорта"),("geo","Geo","Геосигнал МТС")]:
        field("fee"+short,name+" - сопровождение",prices["annual_fee_rub"][key],"₽/год",group,
              "Сценарная смета","Ежегодная плата за один пост с этим модулем.")
        field("initial"+short,name+" - однократное подключение",prices["initial_cost_rub"][key],"₽",group,
              "Сценарная смета","Уточнить стоимость подключения поставщиком. Внутренние расходы заказчика учтены отдельно.")
    perm = {**det["perm"], "window_min":det["window_min"],"opening":8*60}
    return {"episode":ep, "fields":fields, "perm":perm, "scenarios":c["scenarios"]}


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
    study = read(SHIFT / "results/summary.json")
    # A pricing worksheet needs all paired measurements but none of the replay frames.
    study.pop("example", None)
    study["examples"] = {key: {k:v for k,v in sample.items() if k != "variants"}
                         for key, sample in study["examples"].items()}
    study_script = "globalThis.MTS_SHIFT=" + json.dumps(study, ensure_ascii=False, separators=(",",":")).replace("<","\\u003c") + ";"
    scripts = {"INPUTS": inputs, "CALC": (ROOT / "live-calc.js").read_text(encoding="utf-8"),
               "STUDY": study_script, "DATA": (SHIFT / "network-data.js").read_text(encoding="utf-8"),
               "NETWORK": (SHIFT / "network.js").read_text(encoding="utf-8")}
    html = template
    for key, script in scripts.items():
        html = html.replace("/* $" + key + " */", script)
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
