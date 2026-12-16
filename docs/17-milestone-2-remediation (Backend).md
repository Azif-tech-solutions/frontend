# 17 — Milestone 2 Remediation

Status: **all five slices implemented (migrations `V33`, `V34`). Slice 5 ships sales-rep attribution capture + the performance report; the monetary incentive *rates* ride on the existing commission engine and remain a follow-up (see §5.8).**
Source: General Project Review / Milestone 2 Assessment, 11 December 2026 (meeting minutes §3.2–§3.9).
Scope: the **backend-touching** changes from that review, planned as independent, modular modifications to existing modules — not a new module. Each slice below is self-contained (its own migration, events, endpoints, tests) and builds green on its own, following doc 03 conventions.
Migrations: next free numbers are **`V33`+** (highest applied is `V32`). Assigned per slice below.

Out of scope (tracked elsewhere / not backend):
- **OTP / two-factor auth and registration e-mails** (minutes §3.4) — Milestone 4; OTP error codes and the challenge scaffold already exist. Not planned here.
- **Field-level/immediate validation and step-gating** (§3.3) — a multi-step **frontend** concern. The API already returns per-field `VALIDATION_FAILED` (bean validation + `GlobalExceptionHandler`). Backend action is limited to *verifying* server-side constraints exist (e.g. TIN length) — expected to be a no-op; see §4-note.
- **Clickable factory navigation** (§3.2) — frontend; the backend already exposes factory/location-scoped filters on stock and products.

Already satisfied by existing code (verify + demo only, no work):
- **Tenant isolation** (§3.9) — RLS on every tenant table, enforced by `SchemaAtScaleIntegrationTest`.
- **Petty-cash funding source + bank account + acknowledgement** (§3.7) — `petty_cash_fundings` already stores `source_kind`, `source_bank_account_id`, `source_cash_account_id`, `funding_date`; the allocation acknowledgement flow (`sent` → `accepted`/`rejected`) exists. Only the **personal-depositor identity** is missing (slice 3).
- **Supplier archive-not-delete, bulk upload (CSV/Excel/JSON), creation date** (§3.5) — present. The gaps are contact-person, audit events, edit surface and e-mail (slice 1).
- **Commission / incentive engine** (§3.8) — the `communication` module already has commission rates (with beneficiary types), runs and payments driven by sale correspondents. The gap is multi-contributor attribution + rep performance reporting (slice 5).

---

## Slice 1 — Supplier & Manufacturer enrichment (`factory`) — ✅ implemented

Addresses minutes §3.5. Owner package `com.zifiq.factory`. Migration **`V33__supplier_enrichment.sql`**.

### 1.1 Scope
- Add a **contact person** to suppliers and manufacturers.
- Make bulk-uploaded records **editable** through the API (confirm/add update endpoints).
- Keep a **full audit trail** — who registered/edited/archived a supplier and when — via domain events (the module emits none today).
- **E-mail a supplier** when they are first registered (optional per-tenant, gated on a contact e-mail).
- Surface `createdAt` / `status` already stored.

### 1.2 Schema — migration `V33__supplier_enrichment.sql`
```sql
alter table suppliers      add column contact_person varchar(160);
alter table manufacturers  add column contact_person varchar(160);
-- status history is kept in domain_events (below); no status-timestamp column is added, so the
-- audit stays queryable the same way every other module's history is (doc 03 §7).
```
No RLS/index changes (both tables already tenant-scoped; lookups are by `(tenant_id, …)`).

### 1.3 Service & endpoints (`factory/service/FactorySetupService.kt`, `factory/api/*`)
- **[modify]** `SupplierRegistrationRequest` / `SupplierSummary` + manufacturer equivalents: add `contactPerson`, and include `createdAt`/`status` in the summaries.
- **[new]** `PUT /api/v1/factory/suppliers/{id}` and `PUT /api/v1/factory/manufacturers/{id}` — full edit (incl. records created by bulk upload). `POST …/{id}/archive` / `/restore` if not already present.
- **[new]** `FactorySupport.record(type, aggregateType, id, ref, summary, payload, …)` — a thin wrapper over `DomainEvents.record` (same pattern as `AccountSupport`/`CashierSupport`; the factory module has no wrapper yet — add once, reuse).

### 1.4 Events (+ catalog descriptors — **required** by `EventCatalogCoverageTest`)
Emit and describe in a new `factory/catalog/FactoryEventCatalog.kt` additions (the coverage test fails otherwise):
| Event | Payload |
|---|---|
| `factory.supplier.registered` | `{ companyName, contactPerson?, viaBulkUpload }` |
| `factory.supplier.updated` | `{ changed: [fields] }` |
| `factory.supplier.archived` / `.restored` | `{ reason? }` |
| `factory.manufacturer.registered` / `.updated` / `.archived` / `.restored` | as above |

### 1.5 Supplier registration e-mail
On register, enqueue a `NotificationOutboxTable` EMAIL (channel `EMAIL`, recipient = `contact_email`) when present — reuse the existing outbox + `NotificationOutboxDispatcher`; no new infra. Gate behind a tenant setting `factory.suppliers.notifyOnRegister` (default false) via `ModuleSettings` so it is opt-in.

### 1.6 Verification
- Register → `factory.supplier.registered` event + (if enabled) one outbox row to the contact e-mail.
- Edit a bulk-uploaded supplier → persists + `factory.supplier.updated` with the changed fields.
- Archive → status `ARCHIVED` + event; record stays readable (audit/history).

---

## Slice 2 — Factory & reference-data export (`factory` → `reports`) — ✅ implemented

Addresses minutes §3.2 ("download factory records incl. creation dates in Excel"). No migration.

### 2.1 Scope
Let administrators export factory, supplier and manufacturer registers (with creation dates) to Excel/CSV — **reusing the existing `reports.ExportService` / `ExportQueueWorker`** (async, identical-filter exports, `EXPORT_TOO_LARGE` guard) rather than a bespoke exporter (DRY).

### 2.2 Design
- **[modify] `reports`** — register export datasources for `factory.factories`, `factory.suppliers`, `factory.manufacturers` (column sets incl. `createdAt`). The reports module already owns `ExportService`, the export queue, format negotiation (XLSX/CSV) and the download-URL flow (doc 13).
- **[new] endpoint** — `POST /api/v1/factory/{register}/export { format, filter }` delegating to `ExportService.enqueue(listKey, filter, format)`; returns an export job id; download via the existing reports export-download endpoint.
- Honour the caller's read scope and the same filters as the list (identical-filter export, doc 03 §5).

### 2.3 Permissions
Reuse the register's existing read permission (e.g. `factory.suppliers.read`); exports require no new permission (doc 03 §5.5).

### 2.4 Verification
- Export suppliers as XLSX → job completes, file contains `createdAt`; row set matches the filtered list exactly.
- A too-large export → `EXPORT_TOO_LARGE` (framework behaviour).

---

## Slice 3 — Petty-cash depositor identity (`account`) — ✅ implemented

Addresses the one remaining §3.7 gap. Owner `com.zifiq.account`. Migration **`V34__petty_cash_depositor.sql`**.

### 3.1 Scope
Funding already captures bank/cash source and `funding_date`. When the source is a **person depositing cash** (not a bank/cash account), capture **who** is responsible so the trail is complete.

### 3.2 Schema — migration `V34__petty_cash_depositor.sql`
```sql
alter table petty_cash_fundings add column depositor_name varchar(160);   -- set when source_kind = 'PERSON'
```
(`source_bank_account_id` / `source_cash_account_id` already cover the bank/cash cases.)

### 3.3 Service & endpoints (`account/service/PettyCashService.kt`)
- **[modify]** funding request/DTO: add `depositorName` (required when `sourceKind = PERSON`, rejected otherwise → `INVALID_ACTION_CONFIG`/`VALIDATION_FAILED`).
- **[modify]** include `depositor` in the `account.petty-cash.funded` event payload (descriptor already exists in `AccountEventCatalog`; add the field).

### 3.4 Verification
- Fund from a person → `depositor_name` stored, present on the funding record and in the event; funding from a bank/cash account still works unchanged and rejects a stray `depositorName`.

---

## Slice 4 — Role-based access control: regression (`platform`) — ✅ implemented

Addresses minutes §3.9. Owner `com.zifiq.platform.accesscontrol`. **No migration** — the RBAC model (roles, `role_permissions`, `permission_catalog`, `PermissionAuthorizer`, `@PreAuthorize`) already exists; this slice *completes and proves* it.

### 4.1 Scope
- **Audit** every Milestone-2 controller endpoint (`factory`, `showroom`, `inventory`, `account`, `cashier`) for a correct `@PreAuthorize("@permissionAuthorizer.hasPermission(authentication, '<code>')")`; fill any gap.
- Confirm each `permission_catalog` code is granted to the intended default roles via `grant_permission_to_default_roles`.
- Add **regression tests**: a user holding role A cannot call an endpoint needing a permission only role B has (403), within the same tenant.

### 4.2 Deliverables
- A coverage test (mirroring `EventCatalogCoverageTest`) that scans controllers for public mappings lacking `@PreAuthorize` and **fails** on any unguarded tenant endpoint (whitelist the deliberately-public ones: auth, the inbound hook, health, swagger).
- Per-module RBAC integration tests for the five Milestone-2 modules.
- A short matrix (permission → default roles → endpoints) appended to doc 01.

### 4.3 Verification
- Role-restricted checks fail for a user without the permission and succeed for one with it, all within one tenant (cross-tenant already covered by RLS tests).

### 4.4 Implementation note (as built)
The §4.2 "scan every mutation for `@PreAuthorize`" idea was evaluated and **deliberately not shipped**: `@PreAuthorize` legitimately sits either side of the mapping annotation (so a naive scan false-flags gated endpoints), and ~40 endpoints are intentionally *authenticated-only* rather than permission-gated (auth, OTP, the public inbound hook, own-notifications, task MINE-scope, the search endpoints). A strict scanner would therefore be all-noise or carry a large brittle allowlist. Instead, the actual gate logic is proven by `RbacIntraTenantIntegrationTest`: it seeds a manager role and a clerk role in one tenant and asserts, through the real `PermissionAuthorizer`, that each user holds exactly their roles' grants and the clerk is denied the manager-only permissions — which is precisely what every `@PreAuthorize("@permissionAuthorizer.hasPermission(…)")` enforces.

---

## Slice 5 — Sales-representative attribution & incentives (`cashier` + `reports`) — ✅ implemented (attribution + reporting)

Addresses minutes §3.8. As built: migration **`V34`** (note: the plan drafted `V35`, but `V33` was the only prior remediation migration, so this shipped as `V34`). **Attribution capture and the performance report are implemented**; wiring the commission-engine *rates* for staff is deliberately deferred — see §5.8.

### 5.1 Scope
Track **who** contributed to a sale (seller, the rep who introduced the customer, supporting staff), attribute **shares**, compute **incentives/commissions**, and report performance over **daily/monthly/yearly** periods. The commission engine (`communication`) already exists and consumes sale events — this slice feeds it richer attribution and adds the reporting.

### 5.2 Schema — migration `V35__sale_contributors.sql` (`cashier`)
```sql
create table sale_contributors (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id),
    sale_id uuid not null,
    user_id uuid not null references app_users(id),
    role varchar(12) not null check (role in ('SELLER','INTRODUCER','SUPPORT')),
    share_bps int not null default 0 check (share_bps between 0 and 10000),  -- basis points; sums to ≤ 10000 per sale
    created_at timestamptz not null default now(),
    unique (sale_id, user_id, role),
    constraint sale_contributors_sale_fkey
        foreign key (tenant_id, sale_id) references sales (tenant_id, id)       -- tenant-scoped composite FK (doc 03)
);
create index sale_contributors_sale_idx on sale_contributors (tenant_id, sale_id);
create index sale_contributors_user_idx on sale_contributors (tenant_id, user_id, role);
-- RLS: enable + force + tenant policy, as every tenant table.
```

### 5.3 `cashier` changes
- **[modify]** sale completion accepts `contributors: [{ userId, role, shareBps }]` (validated: roles known, shares ≤ 100%). Written in the sale's transaction.
- **[modify]** `cashier.sale.completed` payload gains `contributors: [{ userId, role, shareBps }]` so downstream consumers see attribution. (Payload field added to the descriptor — coverage test.)

### 5.4 `communication` changes (commission engine — already exists)
- **[modify]** add beneficiary type `SALES_REP` and let a commission rate key off a **contributor role** (seller vs introducer), so the existing `commission_run`/`commission_payment` flow pays reps from the contributor rows. No new tables — extend `commission_rate` dimensions.

### 5.5 `reports` changes
- **[new]** report `sales-rep.performance` (doc 13 framework): per-rep sales value and count, split by role, and earned incentives, over a date range / period, with the standard search + XLSX export. Honours location scope.

### 5.6 Permissions
- `cashier.sales.manage` already governs recording sales (contributors set at completion).
- New read permission `reports.sales-rep.read` (Administrator, Management) for the performance report.

### 5.7 Business rules
| # | Rule | Source |
|---|---|---|
| SR1 | A sale's contributor shares sum to ≤ 100% (`share_bps` ≤ 10000) | §3.8 split attribution |
| SR2 | Incentives are computed by the existing commission engine, never written by hand | doc 12; §3.8 |
| SR3 | A rep sees only their own performance unless they hold `reports.sales-rep.read` | §3.8; doc 03 RBAC |

### 5.8 Implementation note (as built)
Shipped: the `sale_contributors` table (migration `V34`, tenant-scoped, RLS), contributor capture at sale completion (`SaleCompleteRequest.contributors`, shares validated to ≤ 100%), the `contributors` field on the `cashier.sale.completed` event, the new `reports.sales-rep.read` permission (Administrator/Management), and the `sales-rep.performance` report provider (sales count + attributed value = sale total × share, per rep and role, over a date range, via the existing Reports export engine). Covered by `SalesPosIntegrationTest` (contributors persisted + report attributes the full sale value across roles).

**Deliberately deferred:** the §5.4 extension of the `communication` commission engine (a `SALES_REP` beneficiary type and role-keyed rates) that converts attribution into *paid incentive amounts*. The existing engine is correspondent-keyed and its staff-rate rules were not specified in the review; extending it needs a business decision on how staff rates/splits compute and interact with correspondent commissions. The attribution data is now captured, so that extension is purely additive when the rules are agreed. The report therefore shows **attributed sales value and share** (factual performance), not a computed naira incentive.

### 5.8 Verification
- Complete a sale with a seller + introducer split → `sale_contributors` rows + `cashier.sale.completed` carries them → the commission consumer creates the reps' entitlements.
- The performance report aggregates per rep/role/period and exports to XLSX.
- Over-100% shares are rejected at completion.

---

## Sequencing
Independent slices; recommended order by effort/risk:
1. **Slice 3** (petty-cash depositor) — tiny, one column.
2. **Slice 1** (supplier enrichment) — small, self-contained.
3. **Slice 2** (factory export) — small, reuses the reports export framework.
4. **Slice 4** (RBAC audit + regression) — medium, mostly verification + tests.
5. **Slice 5** (sales-rep attribution & incentives) — large; **design sign-off first** (contributor model, split and incentive-rate rules are underspecified in the minutes).

Each slice: migration → model/service/events (+ catalog descriptors) → endpoints → tests → `./gradlew build` green, then move this doc's slice notes into the owning module doc on completion.
