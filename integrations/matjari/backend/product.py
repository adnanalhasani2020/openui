"""Pure draft boundary; no Odoo writes or networking."""
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import re
from typing import Callable, Literal, Mapping

Mode = Literal["training", "live"]

@dataclass(frozen=True)
class Session:
    user_id: int
    company_id: int
    mode: Mode

def prepare_product(payload: Mapping[str, object], session: Session,
                    can_create: Callable[[Session], bool]) -> dict:
    """Session and authorization callback must come from the trusted host."""
    if session.mode not in ("training", "live"):
        raise ValueError("invalid mode")
    if not isinstance(payload, Mapping) or set(payload) != {"name", "sale_price"}:
        raise ValueError("unexpected product fields")
    name = payload["name"]
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 128:
        raise ValueError("invalid product name")
    raw = payload["sale_price"]
    if not isinstance(raw, str) or not re.fullmatch(r"[0-9]{1,9}(?:\.[0-9]{1,6})?", raw):
        raise ValueError("invalid price")
    try:
        price = Decimal(raw)
    except InvalidOperation as exc:
        raise ValueError("invalid price") from exc
    if not price.is_finite() or not Decimal("0") <= price <= Decimal("999999999"):
        raise ValueError("invalid price")
    if session.mode == "live" and not can_create(session):
        raise PermissionError("product creation not allowed")
    return {
        "status": "simulated" if session.mode == "training" else "draft_only",
        "product": {"name": name.strip(), "sale_price": format(price, "f")},
        "persisted": False,
    }
