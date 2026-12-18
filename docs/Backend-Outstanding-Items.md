# ZifIQ backend: outstanding fixes and features

18 December 2026 (updated) · Milestone 2 sign-off

Items are in priority order. The two bugs among other fixes block sign-off.

**Update, 18 Dec:** the new API docs cover most of section 3 and both commission gaps (2a, 2b). The frontend now uses all of them; see section 0. What is still open is marked **Open** below.

---

## 0. Shipped since the last version: thank you

These are live and the frontend now uses them. They haven't been tested end to end yet: writes are still untested on the live server.

| Item | Endpoint / field | Frontend |
|---|---|---|
| 2a. Accrued commission before a run | `GET /communication/reports/accrued` | New page: Process Guide › Commission › Accrued Commission |
| 2b. Run the current month for testing | `allowOpenPeriod` on `POST /communication/runs` | Admin/testing switch on "New allocation run" |
| 3.1 `createdAt` | Factories, suppliers, manufacturers | Registered/Created columns and Excel export |
| 3.2 Supplier / manufacturer update | `PUT /factory/setup/suppliers/{id}`, `PUT /factory/setup/manufacturers/{id}` | Edit dialogs now save to the server |
| 3.3 `contactPerson` | Suppliers and manufacturers (create, update, list) | Form, bulk upload and list |
| 3.4 Supplier archive / restore | `POST /factory/setup/suppliers/{id}/archive` and `/restore` with `reason` | Archive / Restore buttons; archived suppliers hidden from deliveries |
| 3.6 `depositorName` | Petty-cash funding | "Deposited by" field and column |
| 3.7 (part) Sale contributors | `contributors[]` on `POST /cashier/sales/{id}/complete` | Optional "Sales credit" panel at checkout |

---

## 1. BUG: sales fail at a showroom once it receives a finished product from a factory

**Severity:** blocker. Selling is impossible at any affected showroom.

**Error** returned by `POST /cashier/sales/{id}/complete` (completing the sale):

```json
{ "error": { "code": "INSUFFICIENT_STOCK_AT_AREA",
             "message": "Not enough stock at Showroom Lag to release from",
             "details": { "area": "Showroom Lag" } } }
```

**Steps to reproduce**
1. Factory A has a finished product (e.g. Sprite).
2. Transfer some of it (e.g. 5 crates) from Factory A to Showroom A, and receive it.
3. Set its showroom price list (regular price and dealer price).
4. At Showroom A, start a sale and add **any** product. This includes direct-entry or outsourced items that have nothing to do with the transfer.
5. The sale fails with the error above.

**Real case:** Showroom Lag.
- Catalogue: Cocoa butter (ITM-2, direct entry), Shea Butter (OS-333, outsourced), and cOCA COLA 2.0 (ZF-250121322, finished product transferred from the factory).
- The cart held only **Cocoa butter × 2**, and the sale still failed.

![Showroom Lag: cart holds only Cocoa butter, and completing the sale returns INSUFFICIENT_STOCK_AT_AREA](img/bug1-showroom-lag-insufficient-stock.png)

*Screenshot: Cashier › Sales Management, Showroom Lag. The cart holds only Cocoa butter (direct entry), and the `complete` request returns the error.*

**What we know**
- Stock is on hand for every product involved.
- Showrooms that have never received a finished product sell normally.
- From the first finished-product transfer onwards, every sale in that showroom fails.
- This points at the showroom's stock-release / area logic. The likely cause is that the transferred finished product isn't placed in a showroom area, or its stock lands in a different area, and the release check then fails for the whole showroom. Please check how the transfer receipt assigns the area, and how the sale picks the area to release from.

**Done when** a showroom that has received a factory transfer can sell both the transferred product and its own direct-entry and outsourced products.

---

## 2. BUG / GAP: correspondent commission can't be seen or tested

**Status:** 2a and 2b are shipped (see section 0). Only the 2c confirmation and a small follow-up (2d) remain. The original report is kept below for reference.

**Setup:**
- A rate of ₦1,100 on Chivita (OS-250).
- Customer linked to the correspondent Chidi Correspondent (CR-1).
- That customer bought Chivita.

**Expected:** Chidi shows ₦1,100 earned, and it can be paid.

**2a. No view of what a correspondent has earned so far.** *(Shipped: `reports/accrued`.)*
- `GET /communication/reports/correspondents` returns the customers a rep brought in and what those customers spent, not the rep's commission.
- `GET /communication/reports/commissions` only shows amounts once a monthly run exists.
- **Need:** commission accrued per correspondent (and per dealer) for the current period, before any run. Break it down per sale and per product, with a total. Either add a new endpoint or extend the correspondents report.

**2b. A run can't be created for the current month.** *(Shipped: `allowOpenPeriod`.)*
`POST /communication/runs` with `{"beneficiaryType":"CORRESPONDENT","periodMonth":"2026-12"}` returns:
```json
409 { "error": { "code": "PERIOD_NOT_CLOSED", "message": "That period hasn't ended yet; run it once the month is over" } }
```
**Need:** a way to run the current month for testing. Any of these works:
- a non-production flag;
- a tenant setting;
- an Administrator-only `allowOpenPeriod: true`.

Without one, the run → approve → pay flow can't be signed off until January.

**2c. Payout (Open, confirmation only):** `POST /communication/payments` and `POST /runs/{id}/pay-all` exist but only work on a run. Please confirm this is the intended way to pay a correspondent.

**2d. Follow-ups (Open):**
- Who may send `allowOpenPeriod: true`? The frontend shows it as an admin/testing switch. Please confirm it is rejected in production, or for non-admins, as intended.
- `GET /communication/reports/commissions?status=…`: the allowed `status` values aren't documented. Please list them so the report can filter by paid / part-paid / unpaid on the server.
- `GET /communication/runs?status=…`: please confirm the values. The frontend sends `DRAFT`, `APPROVED`, `PART_PAID`, `PAID` and `CANCELLED`, but the list returns them as "Draft", "Cancelled" and so on.

---

## 3. Remaining items from the Milestone 2 checklist

3.1–3.4 and 3.6 are shipped (section 0). These are still open:

| # | What to ship | Why it's needed |
|---|---|---|
| 3.5 | **Supplier (and factory-setup) events in the activity log** (`/audit/activity`), including the new update, archive and restore actions | The Activity Log still returns nothing for suppliers or manufacturers, so supplier history (who changed or archived what, and why) is empty. |
| 3.7 | **Sales-rep performance report** | Contributors can now be sent on sale completion, but no endpoint reports on them: who sold or introduced what, and their share. Is there a report that reads contributors, or does one need to be added? |
| 3.8 | **Commission for staff sales reps** (users, not only correspondents and dealers) | Deferred until the business agrees how staff rates and splits work. Needs that decision first. |
| 3.9 | **Manufacturer archive / status** | Suppliers can be archived; manufacturers can't. `ManufacturerRequest` also no longer accepts `status`, so a manufacturer's status can't be changed at all. |

---

## 4. Smaller points found while building the frontend

- **Permissions on the test account** (`rcabiodun03@gmail.com`): `GET /history/expenses`, `/history/stock-movements` and `/history/wallet-withdrawals` (and their `/filters`) return `FORBIDDEN`.
  - Please grant these to the admin test user so the pages can be tested.
  - Full RBAC is deferred and not part of this request.
- **Violation `linkedRefs[].type`** (`POST /history/violations`): the allowed values aren't documented. Please list them; the frontend sends `OTHER` for now.
- **Boolean renames are only partly live.** The new swagger renames `isPrimary`→`primary`, `isTemporary`→`temporary`, `isService`→`service`, `isDefault`→`default` and `isActive`→`active`. The live server still returns `isTemporary` on customers. Please confirm when the renames will be deployed and that they ship together. The frontend reads both names for now.
- **Sale contributors rules:** please confirm whether shares must add up to exactly 100% (10,000 bps) or may be less, and whether one user may appear twice in different roles. The frontend allows a total up to 100% and each person only once.

---

*Not in scope for this list (later milestone): OTP / 2FA, supplier emails, registration emails and full RBAC.*
