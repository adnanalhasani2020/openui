from odoo import http
from odoo.http import request
from odoo.tools import file_open


class MatjariAssistant(http.Controller):
    @http.route("/matjari/assistant", type="http", auth="user", methods=["GET"])
    def assistant(self):
        if request.env.user._is_internal():
            return request.redirect("/odoo/matjari-chat")
        with file_open("matjari_assistant/static/dist/index.html", "rb") as page:
            return request.make_response(page.read(), headers=[
                ("Content-Type", "text/html; charset=utf-8"), ("Cache-Control", "no-store"),
            ])

    @http.route("/matjari/assistant/features", type="jsonrpc", auth="user", methods=["POST"])
    def features(self):
        env = request.env
        return {
            "product": env.user._is_internal() and env["product.template"].has_access("create"),
            "family": "matjari.family" in env,
            "commerce": "matjari.family.grant" in env,
            "merchant": "matjari.merchant.account" in env,
            "voucher": "matjari.voucher.request" in env,
            "identity": "matjari.phone.identity" in env,
        }
