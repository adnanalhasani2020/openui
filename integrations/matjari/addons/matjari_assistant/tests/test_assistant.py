from odoo.tests import HttpCase, tagged
from odoo.tests.common import new_test_user


@tagged("post_install", "-at_install")
class TestAssistant(HttpCase):
    def test_portal_entry(self):
        new_test_user(self.env, login="assistant_portal", groups="base.group_portal")
        self.authenticate("assistant_portal", "assistant_portal")
        features = self.make_jsonrpc_request("/matjari/assistant/features")
        self.assertFalse(features["product"])
        self.assertEqual(features["family"], "matjari.family" in self.env)
        page = self.url_open("/matjari/assistant")
        self.assertEqual(page.status_code, 200)
        self.assertIn("<matjari-chat>", page.text)
        bundle = self.url_open("/matjari_assistant/static/dist/assistant.js")
        self.assertEqual(bundle.status_code, 200)
        self.assertIn("matjari-chat", bundle.text)

    def test_native_entry(self):
        new_test_user(self.env, login="assistant_editor", groups="product.group_product_manager,base.group_user")
        self.authenticate("assistant_editor", "assistant_editor")
        self.assertTrue(self.make_jsonrpc_request("/matjari/assistant/features")["product"])
        page = self.url_open("/matjari/assistant", allow_redirects=False)
        self.assertEqual(page.status_code, 303)
        self.assertTrue(page.headers["Location"].endswith("/odoo/matjari-chat"))
