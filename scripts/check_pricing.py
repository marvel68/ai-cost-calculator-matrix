from __future__ import annotations

import json
import re
from html import unescape
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data" / "providers"
USER_AGENT = "Mozilla/5.0 (compatible; ai-cost-calculator-matrix/0.1; +https://example.com)"


@dataclass(frozen=True)
class Price:
    input_per_million: float
    cached_input_per_million: float | None
    output_per_million: float


def fetch(url: str) -> str:
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=25) as response:
        return response.read().decode("utf-8", errors="replace")


def load_provider(file_name: str) -> dict:
    with (DATA_DIR / file_name).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def save_provider(file_name: str, payload: dict) -> None:
    with (DATA_DIR / file_name).open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2)
        handle.write("\n")


def normalize_number(value: str) -> float:
    return float(value.replace(",", ""))


def parse_openai_prices(html: str) -> dict[str, Price]:
    prices: dict[str, Price] = {}
    pattern = re.compile(
        r"(gpt-5\.[45](?:-mini|-nano)?)\$(\d+(?:\.\d+)?)\$(\d+(?:\.\d+)?)\$(\d+(?:\.\d+)?)"
    )
    for model, input_price, cached_price, output_price in pattern.findall(html):
        prices.setdefault(
            model,
            Price(
                input_per_million=normalize_number(input_price),
                cached_input_per_million=normalize_number(cached_price),
                output_per_million=normalize_number(output_price),
            ),
        )
    return prices


def parse_anthropic_prices(html: str) -> dict[str, Price]:
    display_to_id = {
        "Claude Sonnet 4": "claude-sonnet-4-20250514",
        "Claude Opus 4": "claude-opus-4-20250514",
        "Claude Haiku 3.5": "claude-haiku-3-5-20241022",
    }
    prices: dict[str, Price] = {}
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", html, flags=re.DOTALL | re.IGNORECASE)
    for row in rows:
        text = unescape(re.sub(r"<[^>]+>", " ", row))
        text = re.sub(r"\s+", " ", text).strip()
        display_name = re.sub(r"\s*\(\s*deprecated\s*\)", "", text.split("$", 1)[0]).strip()
        model_id = display_to_id.get(display_name)
        if not model_id:
            continue

        values = re.findall(r"\$(\d+(?:\.\d+)?)\s*/\s*MTok", text)
        if len(values) < 5:
            continue

        input_price, _cache_5m, _cache_1h, cache_hit, output_price = values[:5]
        prices[model_id] = Price(
            input_per_million=normalize_number(input_price),
            cached_input_per_million=normalize_number(cache_hit),
            output_per_million=normalize_number(output_price),
        )
    return prices


def update_provider(payload: dict, prices: dict[str, Price]) -> bool:
    changed = False
    today = date.today().isoformat()
    for model in payload["models"]:
        price = prices.get(model["id"])
        if not price:
            continue

        model_changed = False
        current = model["pricing"]
        updates = {
            "input_per_million": price.input_per_million,
            "output_per_million": price.output_per_million,
        }
        if price.cached_input_per_million is not None:
            updates["cached_input_per_million"] = price.cached_input_per_million

        for key, value in updates.items():
            if current.get(key) != value:
                current[key] = value
                model_changed = True
                changed = True

        if model_changed:
            model["updated_at"] = today

    return changed


def check_provider(file_name: str, parser) -> bool:
    payload = load_provider(file_name)
    html = fetch(payload["source_url"])
    prices = parser(html)
    if not prices:
        raise RuntimeError(f"No prices parsed for {payload['provider']}")

    changed = update_provider(payload, prices)
    if changed:
        save_provider(file_name, payload)
    return changed


def main() -> int:
    checks = [
        ("openai.json", parse_openai_prices),
        ("anthropic.json", parse_anthropic_prices),
    ]
    changed_any = False

    for file_name, parser in checks:
        try:
            changed_any = check_provider(file_name, parser) or changed_any
        except (URLError, TimeoutError, RuntimeError) as exc:
            print(f"Skipping {file_name}: {exc}")

    print("Pricing data changed." if changed_any else "No pricing changes detected.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
