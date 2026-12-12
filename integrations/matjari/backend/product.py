"""Odoo 20 product.template draft validation (no ORM writes)."""
from dataclasses import dataclass
from decimal import Decimal
import re
from typing import Callable, Literal, Mapping

@dataclass(frozen=True)
class Session:
    user_id: int
    company_id: int
    mode: Literal["training", "live"]

def prepare_product(payload: Mapping[str, object], session: Session,
                    can_create: Callable[[Session], bool]) -> dict:
    # Only the trusted host supplies session and authorization.
    if session.mode not in ("training", "live"):
        raise ValueError("invalid mode")
    required = {"name", "list_price", "type", "sale_ok", "purchase_ok"}
    optional = {"default_code", "barcode", "is_storable"}
    if not isinstance(payload, Mapping) or not required <= set(payload) or set(payload) - required - optional:
        raise ValueError("unexpected product fields")
    name = payload["name"]
    if not isinstance(name, str) or not name.strip() or len(name) > 128:
        raise ValueError("invalid name")
    raw = payload["list_price"]
    if not isinstance(raw, str) or not re.fullmatch(r"[0-9]{1,9}(?:\.[0-9]{1,6})?", raw):
        raise ValueError("invalid price")
    price = Decimal(raw)
    if price > Decimal("999999999"):
        raise ValueError("invalid price")
    # Combo requires combo_ids; this limited editor does not implement combos.
    if payload["type"] not in ("consu", "service"):
        raise ValueError("unsupported product type")
    for key in ("sale_ok", "purchase_ok", "is_storable"):
        if key in payload and type(payload[key]) is not bool:
            raise ValueError("invalid boolean")
    if payload["type"] != "consu" and ("barcode" in payload or "is_storable" in payload):
        raise ValueError("goods-only fields")
    for key in ("default_code", "barcode"):
        if key in payload and (not isinstance(payload[key], str) or len(payload[key]) > 128):
            raise ValueError("invalid reference")
    if session.mode == "live" and not can_create(session):
        raise PermissionError("product creation not allowed")
    vals = dict(payload, name=name.strip(), list_price=float(price))
    return {"model": "product.template", "vals": vals,
            "status": "simulated" if session.mode == "training" else "draft_only",
            "persisted": False}
