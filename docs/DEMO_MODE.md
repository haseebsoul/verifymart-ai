# VerifyMart AI — Local demo mode

This branch provides a complete local prototype mode so the five stakeholder workspaces can be explored without MongoDB Atlas, database users, invitation keys, external APIs or production credentials.

## Start the demo

Requirements: Node.js 20.19 or newer and npm.

```powershell
npm install
npm run dev
```

Open **http://localhost:5173**. The default `npm run dev` command starts the browser-local demo. It does not start the Atlas backend.

## Demo accounts

Use the Quick Demo Evaluator Access buttons on the sign-in page, or sign in with the email and shared password below.

| Workspace | Email |
|---|---|
| System Administrator | `admin@verifymart.ai` |
| Merchant / Supplier | `merchant@verifymart.ai` |
| Inventory Manager | `inventory@verifymart.ai` |
| Operations Auditor | `auditor@verifymart.ai` |
| Shopper / Buyer | `shopper@verifymart.ai` |

**Shared demo password:** `Demo@12345`

These are public evaluation credentials for the local prototype only. Do not use this password for any other account or environment.

## What is included

- Public landing page, product catalogue, search, filters, product cards and local product photography links.
- Batch lookup with sample batch hashes and custody checkpoints.
- Pakistan landed-cost calculator with visibly disclosed illustrative duty, tax and USD/PKR assumptions.
- Shopper cart, quote and simulated checkout with a sample escrow receipt.
- Five role-specific dashboard workspaces.
- Merchant profile, listing creation/edit/archive, pending approval and sample trust ledger.
- Inventory review, stock adjustment, restock and low-stock signals.
- Operator scenario controls, sample telemetry stream, order/escrow state review and audit CSV export.
- Administrator user directory, role changes, account disable, merchant approvals, listing moderation, hub settings and tariff-rule settings.

## Data and simulation boundaries

- Demo data is created in the browser and stored in localStorage under `verifymart.demo.state.v1`. Changes stay in that browser profile; they are not written to MongoDB Atlas.
- The five preset demo users and their shared password are deliberately public. This is not production authentication.
- Batch fingerprints are deterministic demo identifiers, not cryptographic SHA-256 proofs, manufacturer signatures or independent authenticity checks.
- Product photographs are illustrative Unsplash catalogue images, with local category-art fallbacks when the photo host is unavailable. They do not prove the pictured item is the exact product in a batch record.
- Customs, duty, taxes, carrier charges and USD/PKR conversion are illustrative placeholders, not FBR/customs assessments or market FX.
- Checkout and escrow changes only update local demo records. No payment, escrow funds transfer, shipment, carrier booking or delivery confirmation occurs.
- Hubs, queue depth, latency, threat alerts and activity events are simulated. No live partner, courier, customs, telemetry or threat-intelligence service is connected.
- Browser-local demo role checks are for demonstrating the interface only. They are not a secure server-side authorization boundary.

## Reset the demo

To restore all sample users, product listings, orders, hub records and activity, open the browser's developer tools on the demo site and run:

```js
localStorage.removeItem('verifymart.demo.state.v1');
localStorage.removeItem('verifymart.demo.session.v1');
location.reload();
```

This only resets the current browser profile.

## Run the Atlas development path instead

The Atlas backend remains available as a separate path. It requires the dedicated application, audit-writer and audit-reader development connection strings, pre-provisioned indexes and local JWT configuration described in [WINDOWS_LOCAL_SETUP.md](./WINDOWS_LOCAL_SETUP.md).

```powershell
npm run dev:atlas
```

That command intentionally does not use the browser-local demo API. Do not run the Atlas seed or migration for the purpose of evaluating this local demo.
