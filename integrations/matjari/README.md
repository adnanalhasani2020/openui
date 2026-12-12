# Matjari interactive UI integration

Independent integration, not a fork of the OpenUI runtime. Keep upstream packages unchanged. This directory is intentionally outside the pnpm workspace.

## First vertical slice
A model emits `root = ProductForm("إضافة صنف", "أدخل بيانات الصنف")`. The React renderer displays a real Arabic RTL form. User input stays local until an explicit click. The sample runs in training mode; it does not write to Odoo.

```sh
cd integrations/matjari
python -m unittest discover -s backend -p 'test_*.py'
cd web
npm install
npm run dev
```

The web example pins OpenUI React Lang 1.3.0 (the version in the upstream tree). It uses no hosted OpenUI service or model API. The example is a static OpenUI Lang response, not an AI connection yet.

## Boundaries
- OpenUI renders allowlisted components; it never receives Odoo credentials or arbitrary ORM/SQL tools.
- An authenticated host selects training or live mode, never the model or a client field.
- The Python boundary validates product-draft data. Training has no side effects. Live returns a validated draft only after a server-provided authorization check. No live write is implemented.
- A future Odoo adapter must enforce company context, record rules, ACLs, idempotency and atomic confirmation at the server. Use native product models, not duplicate tables.
- Flutter integration: initially evaluate an embedded web renderer with a narrow message bridge. A native Dart renderer is a later option. Never expose arbitrary JavaScript or native commands through the bridge.
- Other agents (sales, purchases, accounting, stock) register their own schemas and explicit server-side operations. They share the UI transport, not each other's write permissions.

## Status
Training form and backend draft validation implemented. No live Odoo connection, Flutter bridge, agent streaming, durable action audit, or deployment yet. The backend module is a contract, not an HTTP service.
