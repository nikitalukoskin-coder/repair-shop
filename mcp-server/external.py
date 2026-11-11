"""Р’РЅРµС€РЅРёР№ СЃРµСЂРІРёСЃ: РєСѓСЂСЃС‹ РІР°Р»СЋС‚ СѓС‡РµР±РЅРѕРіРѕ API Р°РєР°РґРµРјРёРё.

РђРґСЂРµСЃ СЃРµСЂРІРёСЃР° Р·Р°РґР°РЅ РѕРґРЅРѕР№ РїРµСЂРµРјРµРЅРЅРѕР№ РѕРєСЂСѓР¶РµРЅРёСЏ, РїСЂРµС„РёРєСЃ API РІС…РѕРґРёС‚ РІ РЅРµС‘.
РћС‚РІРµС‚С‹ РєСЌС€РёСЂСѓСЋС‚СЃСЏ РЅР° С‡Р°СЃ: РєСѓСЂСЃ РѕР±РЅРѕРІР»СЏРµС‚СЃСЏ СЂР°Р· РІ СЃСѓС‚РєРё, Р° РјРѕРґРµР»СЊ СѓРјРµРµС‚
РІС‹Р·С‹РІР°С‚СЊ РёРЅСЃС‚СЂСѓРјРµРЅС‚ РїРѕРґСЂСЏРґ РјРЅРѕРіРѕ СЂР°Р· (Р»РёРјРёС‚ СЃРµСЂРІРёСЃР° вЂ” 1200 Р·Р°РїСЂРѕСЃРѕРІ РІ РјРёРЅСѓС‚Сѓ).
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

# Р—Р°РіРѕР»РѕРІРѕРє User-Agent вЂ” Р»Р°С‚РёРЅРёС†РµР№: СЌС‚РѕРіРѕ С‚СЂРµР±СѓСЋС‚ РїСЂР°РІРёР»Р° СЃРµСЂРІРёСЃР°.
HEADERS = {"User-Agent": USER_AGENT, "Accept": "application/json"}


class ExternalServiceError(RuntimeError):
    """Р’РЅРµС€РЅРёР№ СЃРµСЂРІРёСЃ РЅРµРґРѕСЃС‚СѓРїРµРЅ РёР»Рё РѕС‚РІРµС‚РёР» РѕС€РёР±РєРѕР№."""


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
        raise ExternalServiceError("РЎРµСЂРІРёСЃ РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚ РІРµСЂРЅСѓР» РЅРµ JSON-РѕР±СЉРµРєС‚.")
    if payload.get("result") != "success":
        raise ExternalServiceError("РЎРµСЂРІРёСЃ РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚ РѕС‚РІРµС‚РёР» РѕС‚РєР°Р·РѕРј РІРјРµСЃС‚Рѕ РєСѓСЂСЃР°.")
    rates = payload.get("rates")
    if not isinstance(rates, dict) or "RUB" not in rates:
        raise ExternalServiceError("Р’ РѕС‚РІРµС‚Рµ СЃРµСЂРІРёСЃР° РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚ РЅРµС‚ РєСѓСЂСЃР° СЂСѓР±Р»СЏ.")
    try:
        rub = float(rates["RUB"])
    except (TypeError, ValueError) as exc:
        raise ExternalServiceError("РљСѓСЂСЃ СЂСѓР±Р»СЏ РІ РѕС‚РІРµС‚Рµ СЃРµСЂРІРёСЃР° РЅРµ СЏРІР»СЏРµС‚СЃСЏ С‡РёСЃР»РѕРј.") from exc
    if rub <= 0:
        raise ExternalServiceError("РЎРµСЂРІРёСЃ РІРµСЂРЅСѓР» РЅСѓР»РµРІРѕР№ РєСѓСЂСЃ СЂСѓР±Р»СЏ.")
    return RateSnapshot(
        base=str(payload.get("base_code", "USD")),
        rub_per_unit=rub,
        updated_at=str(payload.get("time_last_update_utc", "РІСЂРµРјСЏ РЅРµ СѓРєР°Р·Р°РЅРѕ")),
        fetched_at=datetime.now(timezone.utc),
    )


async def get_rate(base: str = "USD") -> RateSnapshot:
    """Р’РѕР·РІСЂР°С‰Р°РµС‚ РєСѓСЂСЃ RUB Р·Р° РµРґРёРЅРёС†Сѓ РІР°Р»СЋС‚С‹. РљСЌС€ вЂ” С‡Р°СЃ, РѕС€РёР±РєРё вЂ” ExternalServiceError."""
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
                        "РЎРµСЂРІРёСЃ РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚ РІРµСЂРЅСѓР» РѕР±СЂРµР·Р°РЅРЅС‹Р№ РёР»Рё РёСЃРїРѕСЂС‡РµРЅРЅС‹Р№ JSON."
                    ) from exc
        except httpx2.TimeoutException as exc:
            hint = _stale_hint(base)
            raise ExternalServiceError(
                f"РЎРµСЂРІРёСЃ РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚ РЅРµ РѕС‚РІРµС‚РёР» Р·Р° {TIMEOUT_SECONDS:.0f} СЃ. {hint}"
            ) from exc
        except httpx2.HTTPStatusError as exc:
            code = exc.response.status_code
            hint = _stale_hint(base)
            raise ExternalServiceError(
                f"РЎРµСЂРІРёСЃ РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚ РѕС‚РІРµС‚РёР» РєРѕРґРѕРј {code}. {hint}"
            ) from exc
        except httpx2.RequestError as exc:
            hint = _stale_hint(base)
            raise ExternalServiceError(
                f"РЎРµС‚РµРІР°СЏ РѕС€РёР±РєР° РїСЂРё РѕР±СЂР°С‰РµРЅРёРё Рє СЃРµСЂРІРёСЃСѓ РєСѓСЂСЃРѕРІ РІР°Р»СЋС‚: {exc.__class__.__name__}. {hint}"
            ) from exc

        snapshot = _parse_payload(payload)
        _cache[base] = snapshot
        return snapshot


def _stale_hint(base: str) -> str:
    cached = _cache.get(base)
    if not cached:
        return "РљСЌС€Р° РєСѓСЂСЃР° РµС‰С‘ РЅРµС‚, РїРѕРІС‚РѕСЂРёС‚Рµ Р·Р°РїСЂРѕСЃ РїРѕР·Р¶Рµ."
    moment = cached.fetched_at.astimezone(shop_now().tzinfo).strftime("%d.%m %H:%M")
    return (
        f"РџРѕСЃР»РµРґРЅРёР№ РёР·РІРµСЃС‚РЅС‹Р№ РєСѓСЂСЃ: {cached.rub_per_unit:.2f} в‚Ѕ Р·Р° 1 {cached.base} "
        f"(РїРѕР»СѓС‡РµРЅ {moment}), РЅРѕ РёСЃРїРѕР»СЊР·РѕРІР°С‚СЊ РµРіРѕ РєР°Рє СЃРІРµР¶РёР№ РЅРµР»СЊР·СЏ."
    )


def cached_rate(base: str = "USD") -> RateSnapshot | None:
    return _cache.get(base)

