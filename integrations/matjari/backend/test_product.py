import unittest
from product import Session, prepare_product

class ProductBoundaryTests(unittest.TestCase):
    def setUp(self):
        self.payload = {"name": "سكر", "sale_price": "1200.50"}
        self.training = Session(1, 1, "training")
        self.live = Session(1, 1, "live")

    def test_training_never_calls_live_permission(self):
        result = prepare_product(self.payload, self.training,
                                 lambda _: self.fail("training called live auth"))
        self.assertEqual(result["status"], "simulated")
        self.assertFalse(result["persisted"])

    def test_live_denied(self):
        with self.assertRaises(PermissionError):
            prepare_product(self.payload, self.live, lambda _: False)

    def test_live_is_only_draft(self):
        result = prepare_product(self.payload, self.live, lambda s: s.company_id == 1)
        self.assertEqual(result["status"], "draft_only")
        self.assertFalse(result["persisted"])

    def test_reject_extra_fields(self):
        with self.assertRaises(ValueError):
            prepare_product(dict(self.payload, company_id=2), self.training, lambda _: True)

    def test_invalid_prices(self):
        for price in ("NaN", "Infinity", "-1", "1e100", "1e-999999999", "1.1234567", "", 123):
            with self.subTest(price=price), self.assertRaises(ValueError):
                prepare_product(dict(self.payload, sale_price=price), self.training, lambda _: True)

    def test_empty_name(self):
        with self.assertRaises(ValueError):
            prepare_product(dict(self.payload, name=" "), self.training, lambda _: True)
