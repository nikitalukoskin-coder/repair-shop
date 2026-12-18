"""Внешний сервис: курсы валют учебного API академии.

Адрес сервиса задан одной переменной окружения, префикс API входит в неё.
Ответы кэшируются на час: курс обновляется раз в сутки, а модель умеет
вызывать инструмент подряд много раз (лимит сервиса — 1200 запросов в минуту).
"""

from __future__ import annotations

import asyncio
import json
import os
from dataclasses import dataclass, replace
from datetime import datetime, timezone

import httpx2

from domain import shop_now

API_BASE = os.getenv("EXTERNAL_API_BASE", "https://mocks.academy.sharapov.biz/er-api")
TIMEOUT_SECONDS = float(os.getenv("EXTERNAL_API_TIMEOUT", "8"))
CACHE_TTL_SECONDS = int(os.getenv("EXTERNAL_CACHE_TTL", "3600"))
USER_AGENT = "repair-shop-mcp/1.0 (student practice project; +https://github.com/lukoshkin-nv/repair-shop)"

# Заголовок User-Agent — латиницей: этого требуют правила сервиса.
HEADERS = {"User-Agent": USER_AGENT, "Accept": "application/json"}


class ExternalServiceError(RuntimeError):
    """Внешний сервис недоступен или ответил ошибкой."""


@dataclass(slots=True)
class RateSnapshot:
    base: str
    rub_per_unit: float
    updated_at: str
    fetched_at: datetime
    from_cache: bool = False

    def age_minutes(self) -> int:
        return int((datetime.now(timezone.utc) - self.fetched_at).total_seconds() // 60)


_cache: dict[str, RateSnapshot] = {}
_lock = asyncio.Lock()


def _parse_payload(payload: object) -> RateSnapshot:
    if not isinstance(payload, dict):
        raise ExternalServiceError("Сервис курсов валют вернул не JSON-объект.")
    if payload.get("result") != "success":
        raise ExternalServiceError("Сервис курсов валют ответил отказом вместо курса.")
    rates = payload.get("rates")
    if not isinstance(rates, dict) or "RUB" not in rates:
        raise ExternalServiceError("В ответе сервиса курсов валют нет курса рубля.")
    try:
        rub = float(rates["RUB"])
    except (TypeError, ValueError) as exc:
        raise ExternalServiceError("Курс рубля в ответе сервиса не является числом.") from exc
    if rub <= 0:
        raise ExternalServiceError("Сервис вернул нулевой курс рубля.")
    return RateSnapshot(
        base=str(payload.get("base_code", "USD")),
        rub_per_unit=rub,
        updated_at=str(payload.get("time_last_update_utc", "время не указано")),
        fetched_at=datetime.now(timezone.utc),
    )


async def get_rate(base: str = "USD") -> RateSnapshot:
    """Возвращает курс RUB за единицу валюты. Кэш — час, ошибки — ExternalServiceError."""
    base = base.upper().strip()
    cached = _cache.get(base)
    if cached and (datetime.now(timezone.utc) - cached.fetched_at).total_seconds() < CACHE_TTL_SECONDS:
        return replace(cached, from_cache=True)

    async with _lock:
        cached = _cache.get(base)
        if cached and (datetime.now(timezone.utc) - cached.fetched_at).total_seconds() < CACHE_TTL_SECONDS:
            return replace(cached, from_cache=True)

        url = f"{API_BASE}/v6/latest/{base}"
        timeout = httpx2.Timeout(TIMEOUT_SECONDS)
        try:
            async with httpx2.AsyncClient(headers=HEADERS, timeout=timeout, trust_env=True) as client:
                response = await client.get(url)
                response.raise_for_status()
                try:
                    payload = response.json()
                except (json.JSONDecodeError, ValueError) as exc:
                    raise ExternalServiceError(
                        "Сервис курсов валют вернул обрезанный или испорченный JSON."
                    ) from exc
        except httpx2.TimeoutException as exc:
            hint = _stale_hint(base)
            raise ExternalServiceError(
                f"Сервис курсов валют не ответил за {TIMEOUT_SECONDS:.0f} с. {hint}"
            ) from exc
        except httpx2.HTTPStatusError as exc:
            code = exc.response.status_code
            hint = _stale_hint(base)
            raise ExternalServiceError(
                f"Сервис курсов валют ответил кодом {code}. {hint}"
            ) from exc
        except httpx2.RequestError as exc:
            hint = _stale_hint(base)
            raise ExternalServiceError(
                f"Сетевая ошибка при обращении к сервису курсов валют: {exc.__class__.__name__}. {hint}"
            ) from exc

        snapshot = _parse_payload(payload)
        _cache[base] = snapshot
        return snapshot


def _stale_hint(base: str) -> str:
    cached = _cache.get(base)
    if not cached:
        return "Кэша курса ещё нет, повторите запрос позже."
    moment = cached.fetched_at.astimezone(shop_now().tzinfo).strftime("%d.%m %H:%M")
    return (
        f"Последний известный курс: {cached.rub_per_unit:.2f} ₽ за 1 {cached.base} "
        f"(получен {moment}), но использовать его как свежий нельзя."
    )


def cached_rate(base: str = "USD") -> RateSnapshot | None:
    return _cache.get(base)

