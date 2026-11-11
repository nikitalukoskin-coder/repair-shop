"""Предметная область: ремонт техники в мастерской.

Здесь собраны справочники, правила переходов статусов и проверки аргументов.
Модуль не знает ни про MCP, ни про HTTP — его использует server.py.
"""

from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

# Часовой пояс мастерской: по нему считаются «сегодня» и печатаются даты.
SHOP_TZ = ZoneInfo("Asia/Omsk")

# Статусы заказа. Код хранится в базе, подпись видит человек.
STATUS_LABELS: dict[str, str] = {
    "accepted": "Принят",
    "diagnostics": "Диагностика",
    "waiting_parts": "Ожидает запчасти",
    "repair": "В ремонте",
    "ready": "Готов к выдаче",
    "issued": "Выдан",
    "cancelled": "Отменён",
}

# Разрешённые переходы: из статуса — в какие можно.
TRANSITIONS: dict[str, set[str]] = {
    "accepted": {"diagnostics", "cancelled"},
    "diagnostics": {"waiting_parts", "repair", "cancelled"},
    "waiting_parts": {"repair", "cancelled"},
    "repair": {"ready", "waiting_parts", "cancelled"},
    "ready": {"issued", "repair", "cancelled"},
    "issued": set(),
    "cancelled": set(),
}

FINAL_STATUSES = {"issued", "cancelled"}
ACTIVE_STATUSES = {"accepted", "diagnostics", "waiting_parts", "repair", "ready"}

PRIORITY_LABELS: dict[str, str] = {
    "normal": "обычный",
    "urgent": "срочный",
}

# Специализации мастеров: код — подпись.
SPECIALIZATIONS: dict[str, str] = {
    "laptops": "Ноутбуки и ПК",
    "phones": "Смартфоны и планшеты",
    "appliances": "Бытовая техника",
    "tv": "Телевизоры и аудио",
    "consoles": "Игровые консоли",
}

# Надбавка за срочность к стоимости работы, доля от цены услуги.
URGENT_SURCHARGE = 0.25
# Срочный заказ идёт быстрее: срок работы умножается на этот коэффициент.
URGENT_DURATION_FACTOR = 0.6

MAX_TEXT_RESULT = 4000
MAX_LIMIT = 50

PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-()]{9,19}$")


class ValidationError(ValueError):
    """Аргумент не прошёл проверку. Текст пишется для человека и для модели."""


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def to_iso(moment: datetime) -> str:
    return moment.astimezone(timezone.utc).isoformat(timespec="seconds")


def from_iso(value: str) -> datetime:
    return datetime.fromisoformat(value)


def shop_now() -> datetime:
    return now_utc().astimezone(SHOP_TZ)


def format_moment(value: str | None) -> str:
    if not value:
        return "—"
    return from_iso(value).astimezone(SHOP_TZ).strftime("%d.%m.%Y %H:%M")


def format_date(value: str | None) -> str:
    if not value:
        return "—"
    return from_iso(value).astimezone(SHOP_TZ).strftime("%d.%m.%Y")


def format_money(amount: int | float | None) -> str:
    if amount is None:
        return "—"
    return f"{int(round(amount)):,}".replace(",", " ") + " ₽"


def clean_text(value: str, field: str, min_len: int = 1, max_len: int = 200) -> str:
    """Обрезает пробелы и проверяет длину. Переводы строк заменяются пробелом."""
    if value is None:
        raise ValidationError(f"Поле «{field}» обязательно.")
    text = " ".join(str(value).split())
    if len(text) < min_len:
        raise ValidationError(f"Поле «{field}» короче {min_len} символов.")
    if len(text) > max_len:
        raise ValidationError(f"Поле «{field}» длиннее {max_len} символов.")
    return text


def normalize_phone(value: str) -> str:
    """Приводит телефон к виду +7 913 555-01-01 или сообщает, что он неверный."""
    raw = (value or "").strip()
    if not PHONE_RE.match(raw):
        raise ValidationError(
            "Телефон должен содержать 10–11 цифр, например +7 913 555-01-01."
        )
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 11 and digits[0] in ("7", "8"):
        digits = digits[1:]
    if len(digits) != 10:
        raise ValidationError(
            "В телефоне должно быть 10 цифр после кода страны, например +7 913 555-01-01."
        )
    return f"+7 {digits[0:3]} {digits[3:6]}-{digits[6:8]}-{digits[8:10]}"


def check_status(value: str) -> str:
    code = clean_text(value, "status", 1, 20).lower()
    if code not in STATUS_LABELS:
        known = ", ".join(STATUS_LABELS)
        raise ValidationError(f"Неизвестный статус «{code}». Допустимые коды: {known}.")
    return code


def check_priority(value: str) -> str:
    code = clean_text(value, "priority", 1, 10).lower()
    if code not in PRIORITY_LABELS:
        raise ValidationError("Приоритет должен быть normal или urgent.")
    return code


def check_limit(value: int) -> int:
    try:
        limit = int(value)
    except (TypeError, ValueError) as exc:
        raise ValidationError("limit должен быть целым числом от 1 до 50.") from exc
    if limit < 1:
        raise ValidationError("limit должен быть не меньше 1.")
    return min(limit, MAX_LIMIT)


def check_amount(value: int | float, field: str, maximum: int = 1_000_000) -> int:
    try:
        amount = int(round(float(value)))
    except (TypeError, ValueError) as exc:
        raise ValidationError(f"Поле «{field}» должно быть числом.") from exc
    if amount < 0:
        raise ValidationError(f"Поле «{field}» не может быть отрицательным.")
    if amount > maximum:
        raise ValidationError(f"Поле «{field}» больше допустимого значения {maximum}.")
    return amount


def check_date(value: str | None) -> datetime:
    """Разбирает дату ГГГГ-ММ-ДД; пустая строка означает сегодня."""
    if not value:
        return shop_now()
    text = str(value).strip()
    try:
        parsed = datetime.strptime(text, "%Y-%m-%d")
    except ValueError as exc:
        raise ValidationError("Дата должна быть в формате ГГГГ-ММ-ДД.") from exc
    return parsed.replace(tzinfo=SHOP_TZ)


def day_bounds(value: str | None) -> tuple[datetime, datetime]:
    """Границы суток в часовом поясе мастерской, переведённые в UTC."""
    start = check_date(value).replace(hour=0, minute=0, second=0, microsecond=0)
    end = start + timedelta(days=1)
    return start.astimezone(timezone.utc), end.astimezone(timezone.utc)


def allowed_transitions(status: str) -> str:
    targets = TRANSITIONS.get(status, set())
    if not targets:
        return "нет: заказ в конечном статусе"
    return ", ".join(f"{code} ({STATUS_LABELS[code]})" for code in sorted(targets))


def truncate(text: str, limit: int = MAX_TEXT_RESULT) -> str:
    if len(text) <= limit:
        return text
    return text[: limit - 20].rstrip() + "\n… (ответ сокращён)"
