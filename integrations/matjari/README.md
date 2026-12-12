# Matjari OpenUI integration

Isolated prototype based on actual sources in the connected Odoo repositories. No upstream OpenUI runtime modifications.

## What is implemented

- Limited product training editor using Odoo 20 `product.template` fields. It shows a payload preview, never saves.
- Pure Python validation for the same draft field names. It is not an HTTP service and is not wired into the browser demo.
- `contracts/odoo-surfaces.json`: source-reviewed route and field inventory for identity, family, merchant accounts and vouchers; **not an executable endpoint registry**.
- Product editor deliberately omits combos, relational choices, tax/cost editing, and group-dependent tracking controls until the authenticated Odoo host can supply the effective view.

```sh
cd integrations/matjari
python -m unittest discover -s backend -p 'test_*.py'
cd web
npm install
npm run dev
```

No hosted OpenUI service is required for this static demo.

## Architecture requirements before live mode

Fetch resolved Odoo views and field metadata with the current user's access rights, default_get, relational choices and onchange behavior. Static XML alone is not the effective runtime view. Never invent IDs, currencies, choices, permissions or model methods. Do not forward arbitrary model-generated routes or ORM calls. Use existing controllers for family, merchant accounts, vouchers. Identity stays in the existing CSRF-protected browser flow, not the LLM.

For voucher approval use the existing options and confirmation endpoints, which call the native accounting implementation atomically. Never create a second payment or payment ledger in OpenUI.

No live Odoo connection, user session bridge, agent streaming, Flutter renderer or production deployment is implemented yet. Source branches are recorded in the contract; their deployed versions still need verification.
