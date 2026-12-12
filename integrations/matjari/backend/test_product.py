import unittest
from product import Session, prepare_product

class ProductBoundaryTests(unittest.TestCase):
    def setUp(self):
        self.payload = {"name": "سكر", "list_price": "1200.50", "type": "consu",
                        "sale_ok": True, "purchase_ok": True, "is_storable": True}
        self.training = Session(1, 1, "training")
        self.live = Session(1, 1, "live")

    def test_native_fields(self):
        result = prepare_product(self.payload, self.training, lambda _: self.fail("live auth"))
        self.assertEqual(result["model"], "product.template")
        self.assertEqual(result["vals"]["list_price"], 1200.5)
        self.assertFalse(result["persisted"])

    def test_live_denied(self):
        with self.assertRaises(PermissionError):
            prepare_product(self.payload, self.live, lambda _: False)

    def test_live_draft_only(self):
        self.assertEqual(prepare_product(self.payload, self.live, lambda _: True)["status"], "draft_only")

    def test_reject_extra_fields(self):
        for key in ("company_id", "qty_available", "sale_price"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                prepare_product(dict(self.payload, **{key: 2}), self.training, lambda _: True)

    def test_invalid_prices(self):
        for price in ("NaN", "-1", "1e100", "1e-999999999", "", 123):
            with self.subTest(price=price), self.assertRaises(ValueError):
                prepare_product(dict(self.payload, list_price=price), self.training, lambda _: True)

    def test_service_goods_fields(self):
        with self.assertRaises(ValueError):
            prepare_product(dict(self.payload, type="service"), self.training, lambda _: True)

    def test_combo_not_implemented(self):
        with self.assertRaises(ValueError):
            prepare_product(dict(self.payload, type="combo"), self.training, lambda _: True)
