"""Build the shift report from the same simulation and network ledger as the service."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def fmt(value, digits=2):
    if value is None:
        return "н/д"
    return f"{value:,.{digits}f}".replace(",", " ").replace(".", ",").replace("-", "−")


def table(headers, rows):
    return "\n".join("| " + " | ".join(row) + " |" for row in
                     [headers, ["---"] * len(headers), *rows])


def make_report():
    data = json.loads((ROOT / "results/summary.json").read_text(encoding="utf-8"))
    model = json.loads((ROOT / "network-case.json").read_text(encoding="utf-8"))
    portfolio, peak = model["portfolio"], model["peak"]
    net = portfolio["network"]
    prices = data["tariffs"]
    def mr(value):
        return fmt(value / 1e6, 3)

    kit = peak["rows"][15]
    sections = [
        "## Расчёт для закупки",
        f"Основной сценарий охватывает {portfolio['posts']} постов и {fmt(portfolio['networkTrips'],0)} рейсов в год. "
        f"Экономия после сопровождения составляет **{mr(net['hardNetRub'])} млн ₽ в год при прежних тарифах**. "
        f"С учётом тендерного снижения базового фрахта получается {mr(net['netRub'])} млн ₽. "
        f"Вклад подключения геосигнала к уже действующим готовности и резерву равен {mr(portfolio['geo']['netRub'])} млн ₽ в год.",
        table(["Посты", "Рейсов в смену", "Смен на пост в год", "Постов", "Набор", "Без тендера, млн ₽/год", "С тендером, млн ₽/год"],
              [[t["tier"], str(t["tripsPerShift"]), str(t["shiftsPerYear"]), str(t["posts"]),
                "№ " + str(t["mask"]), mr(t["network"]["hardNetRub"]), mr(t["network"]["netRub"])]
               for t in portfolio["tiers"]]),
        f"Интеграция и подготовка предприятия входят в первоначальные расходы вместе с подключением модулей. "
        f"Совокупные расходы за три года - {mr(net['tco3Rub'])} млн ₽, результат после всех расходов - "
        f"{mr(net['net3Rub'])} млн ₽. Простой срок окупаемости при полном годовом охвате - {fmt(net['paybackMonths'],1)} мес.",
        f"Отдельный стресс-тест охватывает {peak['posts']} постов по {peak['tripsPerShift']} рейса в каждую из "
        f"{peak['shiftsPerYear']} смен. Четыре модуля № 15 дают {mr(kit['hardNetRub'])} млн ₽ в год без нового тарифа "
        f"и {mr(kit['netRub'])} млн ₽ с тендером. Это верхняя плотность потока. "
        "Годовой расчёт для сети использует распределение по постам из таблицы. "
        "[Полная экономика сети](network-report.md) · [Результаты сетевого расчёта](network-case.json)",
        "## Что изменилось в смене",
        f"Каждую нагрузку прогнали на {fmt(data['replications'],0)} общих наборах рейсов для всех 16 составов. "
        "Для сравнения ниже показаны исходный процесс и комплектация, принятая для этого уровня в сети. "
        "Поздняя отправка - окончание обслуживания после окна плюс согласованный допуск. "
        f"В опыте допуск {fmt(data['engineParameters']['departure_grace_min'],0)} минут. Это показатель выезда с поста. "
        "Для клиентского OTIF нужны также время доставки и документ о полном составе груза."
    ]
    physical, per_post, sla = [], [], []
    scenarios_by_trips = {s["trips"]: s for s in data["scenarios"]}
    for tier in portfolio["tiers"]:
        scenario = scenarios_by_trips[tier["tripsPerShift"]]
        mask = tier["mask"]
        old, new = scenario["rows"][0], scenario["rows"][mask]
        for name, row in [("Исходно", old), (f"№ {mask}", new)]:
            physical.append([str(scenario["trips"]), name, fmt(row["wait_min_per_trip"]),
                             fmt(row["p95_wait_min"]), fmt(row["late_trips"]), fmt(row["overtime_min"])])
        per_post.append([str(scenario["trips"]), str(mask), fmt(new["annual_urgent_m"] + new["annual_scheduled_m"],3),
                         fmt(new["annual_overtime_m"],3), fmt(new["annual_otif_m"],3),
                         fmt(new["annual_hours_m"],3), fmt(new["running_cost_m"],3),
                         fmt(new["hard_cash_net_m"],3), fmt(new["annual_tender_m"],3)])
        geo = next(a for a in scenario["attribution"] if a["id"] == "geo")
        periods = tier["shiftsPerYear"]
        # Recover the gross money per shift from the annualised site sample; apply this tier's utilisation.
        shapley_net = geo["shapley_m"] * 1e6 * periods / new["equivalent_shifts"] - prices["feesRub"]["geo"]
        avoided = geo["shapley_late_trips_per_shift"] * periods
        threshold = max(0, prices["otifRub"] - shapley_net/avoided) if avoided > 0 else None
        sla.append([str(scenario["trips"]), str(periods), fmt(geo["shapley_late_trips_per_shift"],3),
                    fmt(shapley_net/1000,1), fmt(threshold,0)])

    sections.extend([
        table(["Рейсов", "Состав", "Ожидание, мин/рейс", "Средний P95 смены, мин", "Поздние отправки, шт./смену", "После 20:00, мин/смену"],physical),
        "## Отдельные статьи на одном посту",
        f"Для сопоставления плотности каждая строка ниже приведена к одинаковым {fmt(prices['annualTrips'],0)} рейсам в год. "
        "В сетевой таблице выше у каждого уровня собственное количество смен.",
        table(["Рейсов/смену", "Набор", "Срочные минус плановые", "Переработка", "Поздние отправки",
               "Простой", "Сопровождение", "Итого без тендера", "Тендер дополнительно"], per_post),
        "Все суммы в млн ₽ за год. Статьи расходов проверяются по своим документам. "
        f"Модель оценивает час всей бригады после окончания смены в {fmt(prices['crewRate'],0)} ₽. "
        f"На одну предотвращённую позднюю отправку приняты отдельные расходы в {fmt(prices['otifRub'],0)} ₽. "
        "Если соответствующих выплат нет, их цену выставляют равной нулю. "
        "Для статьи OTIF исключают суммы, уже учтённые как замены, оплата бригады или простой.",
        f"Тендер действует на базовый фрахт по применимым маршрутам при электронной готовности и загрузке от "
        f"{fmt(prices['tenderMinTrips'],0)} рейсов. Приняты {fmt(prices['freightRub'],0)} ₽ за рейс и снижение на "
        f"{fmt(prices['tenderPct'],1)}%. При 0% результат совпадает с колонкой без тендера. "
        "Машино-часы остаются физическим показателем.",
        "## Вклад геосигнала",
        "При заблаговременном решении диспетчер сравнивает ожидаемое окончание обслуживания со сроком отправки. "
        "Он проверяет доступность резерва, согласие на освобождение гибкого окна и ожидаемый выигрыш по времени. "
        "Одинаковые правила применяются к прогнозу перевозчика и к своевременно полученному уточнению МТС. "
        "Сигнал увеличивает денежный результат только через изменение фактических решений и их последствий в модели.",
        "Предельная выгода 5 → 13 отвечает на вопрос о покупке геосигнала при уже подключённых готовности и резерве. "
        "Шепли усредняет вклад по всем 24 порядкам подключения четырёх модулей, включая составы с ограниченными возможностями вмешательства. "
        "Ниже показан чистый Шепли после годовой стоимости геосигнала и ставка за позднюю отправку, при которой он достигает нуля "
        "при тех же решениях и остальных ценах. Ставка служит ориентиром для проверки договора.",
        table(["Рейсов/смену", "Смен в год", "Шепли предотвращённых опозданий/смену", "Чистый Шепли гео, тыс. ₽/пост в год",
               "Безубыточная цена поздней отправки, ₽"], sla),
        table(["Своевременное покрытие", "Составы на постах A / B / C",
               "Предельный вклад гео в портфеле, млн ₽/год", "Чистый Шепли гео на пиковой сети, млн ₽/год"],
              [[fmt(r["coverage"]*100,0)+"%", " / ".join("№ "+str(mask) for mask in r["tierMasks"]),
                mr(r["portfolioGeoRub"]), mr(r["peakGeoShapleyRub"])] for r in model["coverageSensitivity"]]),
        "## Счёт перевозчика",
        "Претензии считаются для каждого рейса по его прибытии, границе окна и завершении обслуживания. "
        "Сценарий Перми учитывает 1 440 включённых минут и рабочий календарь площадки. "
        "Нижнекамский и рыночный профили дают альтернативную оценку этого же рейса. "
        "В годовую экономию интегрируют один применимый профиль по каждому рейсу. "
        "[Модельные счета по всем профилям](results/detention.csv)",
        table(["Профиль", "Экономия на претензиях по комплектации пика при потоке одного поста, млн ₽/год"],
              [[key, fmt(data["detention"]["scenarios"]["peak"]["byMask"][str(peak["mask"])]["profiles"][key]["saving_m"],4)]
               for key in ["perm", "nknh", "market", "market_extra"]]),
        "Для проверочного прогона одинаковая длительность ручной и электронной сверки выделяет вклад ускорения регистрации. "
        "При нулевом покрытии или всегда свежем исходном прогнозе смены с геосигналом и без него совпадают. "
        "[Контроль длительности](results/process_sensitivity.csv) · [Нулевые контроли](results/controls.csv) · "
        "[Все сочетания](results/coalitions.csv) · [Шепли](results/attribution.csv) · [Журнал рейсов](results/example_trips.csv)",
    ])
    return (ROOT / "narrative.md").read_text(encoding="utf-8").replace("{{results}}", "\n\n".join(sections))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = ROOT / "REPORT.md"
    content = make_report()
    if args.check:
        if output.read_text(encoding="utf-8") != content:
            parser.exit(1, "Shift report differs from the published results.\n")
    else:
        output.write_text(content, encoding="utf-8", newline="\n")
