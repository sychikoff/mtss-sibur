"""Editable inputs for the live shift experiment, backed by the published study engine."""
import json
from copy import deepcopy
from pathlib import Path

from engine import DEFAULTS, MODULES
from run import run_study


BASE = json.loads((Path(__file__).parent / "config.json").read_text(encoding="utf-8"))
MAX_WORK = 8_000_000  # The event policy scans the outstanding appointments at each decision.
MAX_WEIGHTS = 24
MONEY = 1_000_000_000_000
TIME = 10_080


class InvalidField(ValueError):
    def __init__(self, field, reason):
        self.field = field
        super().__init__(reason)


def input_fields():
    fields = []
    def add(key, label, value, kind="number", unit="", low=0, high=None, **extra):
        field = dict(path=key, label=label, group=group, type=kind, value=value, unit=unit, **extra)
        if kind in {"number", "integer", "range", "weights"}:
            field.update(min=low, max=high, step=1 if kind == "integer" else "any")
        fields.append(field)

    def number(key, label, unit, low, high, **extra):
        node = BASE
        for component in key.split("."):
            node = node[component]
        add(key, label, node, unit=unit, low=low, high=high, **extra)

    def ratio(key, label):
        number(key, label, "%", 0, 1, display="percent")

    def choice(key, label, default, options):
        add(key, label, default, "select", options=[{"value":v, "label":s} for v,s in options])

    group = "Нагрузка и смена"
    add("trips", "Рейсов в смену", BASE["scenarios"][0]["trips"], "integer", "рейсов", 1, 1000)
    add("opening_hour", "Начало смены по местному времени", 8, "integer", "ч", 0, 23)
    add("engine.shift_minutes", "Длительность смены", DEFAULTS["shift_minutes"], unit="мин", low=1, high=1440)
    add("engine.slot_period_weights", "Распределение рейсов по равным частям смены", [],
        "weights", "веса", 0, 1_000_000,
        help="Пустое поле - равномерный поток. Веса 1, 3 делят смену пополам и распределяют рейсы в пропорции один к трём.")
    add("replications", "Независимые смены для сравнения", 30, "integer", "повторов", 2, 1024,
        help="Все 16 наборов модулей получают одинаковые рейсы внутри повтора. График показывает первый повтор.")
    add("first_seed", "Начальное число генератора", BASE["first_seed"], "integer", "", 0, 2**32-1)
    group = "Годовой поток"
    add("annual_trips", "Готовое число рейсов в год", None, "integer", "рейсов/год", 0, 1_000_000_000,
        nullable=True, help="Оставьте пустым для расчёта по тоннажу, долям и загрузке машины.")
    number("site.tons", "Годовая масса отгрузки", "т/год", 0, MONEY)
    ratio("site.road_share", "Доля автотранспорта")
    ratio("site.gate_share", "Доля автомобильных рейсов через выбранный пост")
    number("site.tons_per_truck", "Средняя масса груза в машине", "т/рейс", 0.001, 1000)

    def engine_group(group_name, items):
        nonlocal group
        group = group_name
        for key,label in items.items():
            path = "engine." + key
            value = BASE["engine_overrides"].get(key, DEFAULTS[key])
            fraction = key.endswith(("probability", "coverage", "availability", "fraction"))
            if fraction:
                add(path, label, value, unit="%", high=1, display="percent")
            elif isinstance(value,list):
                signed = key in {"regular_offset_range_min", "future_noise_range_min", "carrier_eta_error_range_min",
                                 "geo_eta_error_range_min", "callback_error_range_min", "backup_noise_range_min"}
                add(path, label, value, "range", "мин", -TIME if signed else 0, TIME)
            else:
                add(path, label, value, unit="мин", high=TIME)

    engine_group("Груз, погрузка и оформление", {
        "loading_range_min":"Физическая погрузка",
        "paper_check_range_min":"Ручная проверка у ворот", "digital_check_range_min":"Электронная проверка у ворот",
        "manual_release_lag_range_min":"Задержка ручного подтверждения готовности",
        "digital_release_lag_range_min":"Задержка электронного подтверждения готовности",
        "pack_lead_range_min":"За сколько минут до окна начинается комплектация",
        "cargo_clearance_range_min":"Допуск груза к отгрузке после размещения"})
    choice("engine.warehouse_variant", "Складской процесс для исходного прогноза", DEFAULTS["warehouse_variant"],
           [("asis","Исходный склад"),("v4","Вариант № 4"),("v5","Вариант № 5")])
    engine_group("Окна и диспетчеризация", {
        "flex_probability":"Доля рейсов с переставляемым окном",
        "slot_grace_min":"Сколько времени сохраняется приоритет опоздавшего",
        "early_service_min":"Допустимое опережение окна",
        "min_swap_gain_min":"Минимальный выигрыш для обмена окнами",
        "departure_grace_min":"Порог опоздания отправления от начала окна",
        "late_arrival_grace_min":"Порог опоздания прибытия от начала окна",
        "free_wait_min":"Включённое время для справочного показателя простоя",
        "billing_late_grace_min":"Допуск опоздания для справочного показателя простоя"})
    engine_group("Дорога и прогноз прибытия", {
        "regular_offset_range_min":"Обычное отклонение прибытия от окна",
        "future_noise_range_min":"Дополнительное отклонение в пути",
        "major_delay_probability":"Вероятность крупного опоздания",
        "major_delay_range_min":"Длительность крупного опоздания",
        "road_shock_probability":"Вероятность общей дорожной задержки в смене",
        "road_shock_fraction":"Доля смены, охваченная дорожной задержкой",
        "road_shock_range_min":"Величина общей дорожной задержки",
        "stale_probability":"Доля устаревших прогнозов перевозчика",
        "geo_coverage":"Доля рейсов с доступным геосигналом МТС",
        "carrier_eta_error_range_min":"Ошибка прогноза перевозчика",
        "geo_eta_error_range_min":"Ошибка прогноза с геосигналом",
        "callback_error_range_min":"Ошибка прогноза после звонка водителю"})
    engine_group("Резерв транспорта", {
        "sensitive_probability":"Доля заказов, для которых рассматривается замена",
        "reserve_availability":"Доступность плановой замены", "spot_availability":"Доступность срочной замены",
        "reserve_lead_min":"За сколько минут до окна проверяют резерв",
        "callback_delay_min":"Интервал от окна до звонка перевозчику",
        "min_replacement_gain_min":"Минимальный выигрыш для замены",
        "rescue_threshold_min":"Ожидаемое опоздание для решения о замене",
        "scheduled_offset_range_min":"Отклонение плановой замены от окна",
        "spot_lead_range_min":"Время подачи срочной замены после звонка",
        "backup_noise_range_min":"Отклонение прибытия замены от прогноза"})
    group = "Доплаты и стоимость модулей"
    number("prices.urgent_rub","Доплата за срочную замену","₽/рейс",0,MONEY)
    number("prices.scheduled_rub","Доплата за плановую замену","₽/рейс",0,MONEY)
    ratio("prices.realized_share","Доля доплат, которую несёт СИБУР")
    number("prices.crew_overtime_rate_rub_per_h","Стоимость часа переработки всей бригады","₽/ч",0,MONEY)
    number("prices.otif_penalty_rub","Отдельный расход на позднюю отправку","₽/рейс",0,MONEY)
    number("prices.avg_trip_freight_rub","Базовый тариф без доплат и претензий","₽/рейс",0,MONEY)
    number("prices.tender_compression_pct","Снижение цены при новом тендере","%",0,100)
    ratio("prices.eligible_freight_share","Доля рейсов, включённых в тендер")
    number("prices.tender_min_trips_per_shift","Порог загрузки для тендера","рейсов/смену",1,1000,kind="integer")
    for module, label in zip(MODULES, ("готовность груза","управление окнами","резерв транспорта","геосигнал")):
        number("prices.annual_fee_rub."+module, "Сопровождение - "+label, "₽/год", 0, MONEY)
        number("prices.initial_cost_rub."+module, "Подключение - "+label, "₽", 0, MONEY)
    group = "Расчёт оплачиваемого простоя"
    for key,label in [("window_min","Ширина окна подачи"),("unmodeled_min","Дополнительное учитываемое пребывание"),
                      ("market_extra_min","Дополнительное время в стресс-тесте тарифа")]:
        number("detention."+key,label,"мин",0,TIME)
    ratio("detention.claim_share","Доля подтверждённых и оплаченных требований")
    for profile,title in [("perm","Профиль Перми"),("nknh","Профиль Нижнекамска"),("market","Рыночный профиль")]:
        group = title
        prefix = "detention."+profile+"."
        rule = BASE["detention"][profile]
        number(prefix+"free_min","Время до начисления простоя","мин",0,10*TIME)
        number(prefix+"rate","Ставка за оплачиваемый простой","₽/сут" if profile=="perm" else "₽/ч",0,MONEY)
        number(prefix+"late_grace_min","Допустимое опоздание после конца окна","мин",0,TIME,
               nullable=True, help="Пустое значение допускает расчёт при любом опоздании.")
        if profile == "perm":
            number(prefix+"extra_min","Сверхнормативное время для начала начисления","мин",0,10*TIME)
            number(prefix+"open_minutes","Время работы места погрузки в сутки","мин",1,1440)
            add(prefix+"exclude_closed","Исключать нерабочее время из норматива",rule["exclude_closed"],"boolean")
        else:
            choice(prefix+"clock","Начало договорного срока",rule["clock"],
                   [("arrival","Прибытие"),("window_end","Позднее из прибытия и конца окна"),
                    ("later_of_slot_and_arrival","Позднее из прибытия и начала окна")])
        if profile == "nknh":
            number(prefix+"order_price","Цена заявки","₽",0,MONEY)
            ratio(prefix+"cap_share","Предельная доля цены заявки для начисления")
        if profile == "market":
            number(prefix+"billing_step_min","Шаг начисления","мин",0.001,TIME)
            choice(prefix+"rounding","Округление до шага начисления",rule["rounding"],
                   [("pro_rata","Пропорционально времени"),("half_up","До ближайшего шага"),
                    ("ceil","Вверх"),("floor","Вниз")])
    return fields


FIELDS = {field["path"]: field for field in input_fields()}


def parameters():
    return {"fields": list(FIELDS.values()), "limits": {"maxTripSquaredRepeats": MAX_WORK, "maxWeights": MAX_WEIGHTS}}


def validate(field, value):
    kind = field["type"]
    def fail(reason):
        raise InvalidField(field["path"], field["label"] + ". " + reason)
    if value is None and field.get("nullable"):
        return value
    if kind == "boolean":
        if type(value) is not bool:
            fail("Выберите значение переключателя.")
    elif kind == "select":
        if value not in [option["value"] for option in field["options"]]:
            fail("Выберите значение из списка.")
    else:
        if kind in ("range","weights"):
            if not isinstance(value,list) or (kind == "range" and len(value) != 2):
                fail("Введите допустимый набор значений.")
            if kind == "weights" and len(value) > MAX_WEIGHTS:
                fail(f"Допустимо до {MAX_WEIGHTS} весов.")
            numbers = value
        else:
            numbers = [value]
        for x in numbers:
            if type(x) not in (int,float) or not field["min"] <= x <= field["max"]:
                fail("Значение вне допустимого диапазона.")
        if kind == "integer":
            if value != int(value):
                fail("Требуется целое число.")
            return int(value)
        if kind == "range" and value[0] > value[1]:
            fail("Нижняя граница должна быть меньше или равна верхней.")
        if kind == "weights" and value and not sum(value) > 0:
            fail("Хотя бы один вес должен быть положительным.")
    return value


def calculate(payload):
    if not isinstance(payload,dict) or set(payload) != {"values"} or not isinstance(payload["values"],dict):
        raise InvalidField(None,"Передайте объект values со значениями параметров.")
    values = {key: f["value"] for key,f in FIELDS.items()}
    for key,value in payload["values"].items():
        # Presets exported by v1.1.1 may contain the retired truck-hour pricing fields.
        if key in {"detention.resource.capture", "detention.resource.rate_low",
                   "detention.resource.rate_mid", "detention.resource.rate_high"}:
            continue
        if key not in FIELDS:
            raise InvalidField(key,"Неизвестный параметр.")
        values[key] = validate(FIELDS[key],value)
    trips, repeats = values["trips"], values["replications"]
    if repeats * trips**2 > MAX_WORK:
        max_repeats = MAX_WORK // trips**2
        raise InvalidField("replications",f"Для {trips} рейсов доступно до {max_repeats} повторов в интерактивном расчёте.")
    config = deepcopy(BASE)
    config.update(replications=repeats, first_seed=values["first_seed"], annual_trips_override=values["annual_trips"],
                  opening_hour=values["opening_hour"], primary_scenario="custom", example_scenario="custom",
                  scenarios=[{"id":"custom","label":f"Своя смена, рейсов - {trips}","trips":trips}],
                  controls=[], sensitivity_prices=[], equal_check_scenario_ids=[], sensitivity_scenario_ids=[],
                  geo_coverage_sensitivity=[])
    for key,value in values.items():
        path = key.split(".")
        if len(path)==1:
            continue
        if path[0]=="engine":
            path[0]="engine_overrides"
        parent = config
        for step in path[:-1]:
            parent = parent[step]
        parent[path[-1]]=value
    changed = {key for key,v in values.items() if v != FIELDS[key]["value"]}
    for profile in ("perm","market","nknh"):
        rule = config["detention"][profile]
        if any(key.startswith("detention."+profile+".") for key in changed):
            rule.pop("source", None)
            rule["note"]=(f"Пользовательские условия. Включено {rule['free_min']:g} мин, "
                          f"ставка {rule['rate']:g} ₽/{'сут' if profile=='perm' else 'ч'}.")
    if any(key.startswith("site.") for key in changed) or values["annual_trips"] is not None:
        config["site"].pop("source", None)
        config["site"]["note"]="Годовой поток задан в расширенных настройках."
    result = run_study(config,summary_only=True)
    result["engineParameters"]["trips_per_shift"]=trips
    result["customValues"]=values
    return result
