"""Приёмочный клиент MCP-сервера мастерской.

Запускается против работающего сервера:
    $env:MCP_TOKEN="..."; python check.py

Проверяет то, что требует задание: число инструментов, ресурсы и шаблон,
промпт с аргументом, отказ без токена, отказы инструментов с русским текстом,
создание и отмену заказа, внешний сервис и отчёты.

Код возврата 0 — все проверки прошли, 1 — есть ошибки.
"""

from __future__ import annotations

import asyncio
import json
import os
import sys

import httpx2
from mcp import Client
from mcp.client.streamable_http import streamable_http_client

URL = os.getenv("MCP_URL", "http://127.0.0.1:8000/mcp")
TOKEN = (os.getenv("MCP_TOKEN") or "").strip()
TIMEOUT = float(os.getenv("CHECK_TIMEOUT", "30"))

passed = 0
failed: list[str] = []


def ok(name: str) -> None:
    global passed
    passed += 1
    print(f"  ✓ {name}")


def fail(name: str, detail: str = "") -> None:
    failed.append(f"{name}: {detail}" if detail else name)
    print(f"  ✗ {name}" + (f" — {detail}" if detail else ""))


def expect(condition: bool, name: str, detail: str = "") -> None:
    if condition:
        ok(name)
    else:
        fail(name, detail)


def text_of(result) -> str:
    parts = [item.text for item in (result.content or []) if getattr(item, "text", None)]
    return "\n".join(parts)


async def check_no_token() -> None:
    print("Проверка доступа без токена")
    body = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "initialize",
        "params": {
            "protocolVersion": "2025-06-18",
            "capabilities": {},
            "clientInfo": {"name": "check", "version": "1.0"},
        },
    }
    headers = {"Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
    async with httpx2.AsyncClient(timeout=10) as client:
        response = await client.post(URL, json=body, headers=headers)
    expect(response.status_code == 401, "запрос без токена получает 401", f"код {response.status_code}")


async def check_token_accepted() -> bool:
    """Проверяет токен до подключения: иначе MCP-клиент отдаёт только -32603."""
    print("Проверка доступа с токеном")
    body = {
        "jsonrpc": "2.0",
        "id": 2,
        "method": "initialize",
        "params": {
            "protocolVersion": "2025-06-18",
            "capabilities": {},
            "clientInfo": {"name": "check", "version": "1.0"},
        },
    }
    headers = {
        "Accept": "application/json, text/event-stream",
        "Content-Type": "application/json",
        "Authorization": f"Bearer {TOKEN}",
    }
    try:
        async with httpx2.AsyncClient(timeout=15) as client:
            response = await client.post(URL, json=body, headers=headers)
    except Exception as exc:  # noqa: BLE001
        fail("подключение к серверу", repr(exc))
        print("  Сервер не отвечает. Запустите его: mcp-server\\run-server.cmd")
        return False

    if response.status_code == 401:
        masked = f"{TOKEN[:6]}…{TOKEN[-4:]}"
        fail("сервер не принял токен", f"401 при токене {masked}, длина {len(TOKEN)}")
        print("  Ответ 401 на запрос с токеном означает одно из двух:")
        print("    1) на этом порту работает другая копия сервера с другим токеном")
        print("       (старое окно; проверьте: netstat -ano | findstr :8000);")
        print("    2) токен сервера и токен в этом окне различаются:")
        print("       сервер: set MCP_TOKEN=... перед запуском;")
        print("       веб-часть: строка MCP_TOKEN= в web\\.env.local.")
        return False

    if response.status_code >= 400:
        fail("сервер отклонил initialize", f"код {response.status_code}: {response.text[:200]}")
        return False

    ok("сервер принял токен")
    return True


async def check_surface(client: Client) -> None:
    print("Проверка состава сервера")
    tools = (await client.list_tools()).tools
    names = {tool.name for tool in tools}
    expect(
        sorted(names)
        == sorted(
            [
                "search_orders", "create_order", "assign_master", "change_status",
                "issue_order", "cancel_order", "estimate_repair_cost",
                "master_workload", "daily_report",
            ]
        ),
        "набор из девяти инструментов",
        f"получено {sorted(names)}",
    )
    expect(all(tool.description for tool in tools), "у каждого инструмента есть описание")

    resources = (await client.list_resources()).resources
    expect(len(resources) >= 2, "ресурсов не меньше двух", f"получено {len(resources)}")
    templates = (await client.list_resource_templates()).resource_templates
    expect(len(templates) >= 1, "есть шаблон ресурса с параметром", f"получено {len(templates)}")

    prompts = (await client.list_prompts()).prompts
    with_args = [p for p in prompts if p.arguments]
    expect(bool(with_args), "есть промпт с аргументом", f"промптов {len(prompts)}")


async def check_resources(client: Client) -> None:
    print("Проверка ресурсов")
    listed = await client.read_resource("repair://orders")
    payload = json.loads(listed.contents[0].text)
    expect(isinstance(payload.get("orders"), list), "repair://orders отдаёт список заказов")
    expect(payload.get("count", 0) > 0, "в списке есть заказы")

    services = json.loads((await client.read_resource("repair://services")).contents[0].text)
    expect(len(services.get("services", [])) >= 6, "прайс содержит услуги")
    masters = json.loads((await client.read_resource("repair://masters")).contents[0].text)
    expect(len(masters.get("masters", [])) >= 3, "список мастеров заполнен")

    first = payload["orders"][0]
    card = await client.read_resource(f"repair://orders/{first['id']}")
    card_payload = json.loads(card.contents[0].text)
    expect(card_payload["order"]["number"] == first["number"], "карточка заказа открывается по id")


async def check_tools(client: Client) -> None:
    print("Проверка инструментов")
    created = await client.call_tool(
        "create_order",
        {
            "client_name": "Проверка Приёмки",
            "client_phone": "+7 913 000-00-01",
            "device": "Ноутбук проверочный",
            "issue": "Проверка приёмочного клиента, не для клиента",
            "service_code": "SCREEN",
            "priority": "normal",
            "master_id": 1,
        },
    )
    expect(not created.is_error, "create_order создаёт заказ", text_of(created)[:200])
    body = text_of(created)
    number = ""
    for token in body.replace("·", " ").split():
        if token.startswith("R-") and token.count("-") == 2:
            number = token.strip(".,")
            break
    expect(bool(number), "в ответе есть номер заказа", body[:120])

    found = text_of(await client.call_tool("search_orders", {"query": "Проверка Приёмки"}))
    expect(number in found if number else False, "search_orders находит созданный заказ")

    empty = await client.call_tool("search_orders", {"query": "заказ-которого-нет-12345"})
    expect(
        not empty.is_error and "не найдены" in text_of(empty).lower(),
        "пустой поиск отвечает текстом, а не пустотой",
    )

    bad_phone = await client.call_tool(
        "create_order",
        {
            "client_name": "Проверка Телефона",
            "client_phone": "123",
            "device": "Ноутбук",
            "issue": "Проверка неверного телефона",
            "service_code": "DIAG",
        },
    )
    expect(bad_phone.is_error, "неверный телефон отклоняется")

    wrong_master = await client.call_tool(
        "assign_master", {"order_number": number, "master_id": 2}
    )
    expect(
        wrong_master.is_error and "специализ" in text_of(wrong_master).lower(),
        "мастер с чужой специализацией отклоняется",
        text_of(wrong_master)[:200],
    )

    wrong_transition = await client.call_tool(
        "change_status", {"order_number": number, "status": "ready"}
    )
    expect(wrong_transition.is_error, "недопустимый переход статуса отклоняется")

    moved = await client.call_tool(
        "change_status", {"order_number": number, "status": "diagnostics"}
    )
    expect(not moved.is_error, "переход accepted → diagnostics работает")

    not_ready = await client.call_tool(
        "issue_order", {"order_number": number, "payment_method": "Карта", "paid_rub": 0}
    )
    expect(not_ready.is_error, "выдача неготового заказа отклоняется")

    cancelled = await client.call_tool(
        "cancel_order", {"order_number": number, "reason": "Проверка приёмки завершена"}
    )
    expect(not cancelled.is_error, "cancel_order отменяет заказ")
    again = await client.call_tool(
        "cancel_order", {"order_number": number, "reason": "Повторная отмена"}
    )
    expect(again.is_error, "повторная отмена отклоняется")

    short_reason = await client.call_tool(
        "cancel_order", {"order_number": "R-2026-0002", "reason": "ок"}
    )
    expect(short_reason.is_error, "короткая причина отмены отклоняется")


async def check_external_and_reports(client: Client) -> None:
    print("Проверка внешнего сервиса и отчётов")
    estimate = await client.call_tool(
        "estimate_repair_cost", {"service_code": "SCREEN", "parts_usd": 100, "parts_markup_percent": 10}
    )
    if estimate.is_error:
        body = text_of(estimate)
        expect("курс" in body.lower(), "отказ внешнего сервиса объяснён по-русски", body[:200])
    else:
        body = text_of(estimate)
        expect("₽" in body and "USD" in body, "расчёт стоимости содержит курс и рубли", body[:200])

    report = await client.call_tool("daily_report", {})
    expect(not report.is_error and "Отчёт" in text_of(report), "daily_report отдаёт отчёт")

    load = await client.call_tool("master_workload", {})
    expect(not load.is_error and "Загрузка" in text_of(load), "master_workload отдаёт загрузку")

    bad_date = await client.call_tool("daily_report", {"date": "11.11.2026"})
    expect(bad_date.is_error, "неверный формат даты отклоняется")


async def check_prompt(client: Client) -> None:
    print("Проверка промпта")
    result = await client.get_prompt("diagnose_order", {"order_number": "R-2026-0002"})
    text = result.messages[0].content.text
    expect("R-2026-0002" in text, "промпт подставляет номер заказа")


def report() -> int:
    print(f"\nПройдено: {passed}, ошибок: {len(failed)}")
    if failed:
        for item in failed:
            print(f"  — {item}")
        return 1
    print("Приёмка пройдена.")
    return 0


async def main() -> int:
    if not TOKEN:
        print("Ошибка: задайте MCP_TOKEN — тот же, что у сервера.", file=sys.stderr)
        return 2
    print(f"Сервер: {URL}")
    try:
        await check_no_token()
    except Exception as exc:  # noqa: BLE001
        fail("проверка доступа без токена", repr(exc))

    # Без этой проверки MCP-клиент на неверный токен отдаёт только «-32603».
    try:
        accepted = await check_token_accepted()
    except Exception as exc:  # noqa: BLE001
        fail("проверка доступа с токеном", repr(exc))
        accepted = False
    if not accepted:
        return report()

    http_client = httpx2.AsyncClient(
        headers={"Authorization": f"Bearer {TOKEN}"}, timeout=TIMEOUT
    )
    transport = streamable_http_client(URL, http_client=http_client)
    try:
        async with Client(transport) as client:
            await check_surface(client)
            await check_resources(client)
            await check_prompt(client)
            await check_tools(client)
            await check_external_and_reports(client)
    except Exception as exc:  # noqa: BLE001
        fail("подключение к серверу", repr(exc))
    finally:
        await http_client.aclose()

    return report()


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
