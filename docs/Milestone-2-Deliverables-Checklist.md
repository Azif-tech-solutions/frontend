# ZifIQ Milestone 2 — Deliverables Checklist

Based on *UPDATED Meeting Recap — ZifIQ Milestone 2 Review (11 December 2026)*, section 3, Agreed Action Items. Status as of 16 December 2026, frontend branch `accounts`.

Page links assume the app runs locally at `http://localhost:5173` (npm run dev). “Inside a factory/showroom” pages open at `/` after you open that factory or showroom.

Legend: `[x]` done · `[~]` partly done (frontend finished, waiting on the backend) · `[ ]` not done · `[–]` not a development task

**Summary:** Partly done: 7 · Done: 25 · Not done: 8 · Not a development task: 4

## 1. Validate all Milestone 2 deliverables against the approved implementation plan (frontend, backend, APIs)

Owner: Erioluwa / Development Team · Priority: High

- [~] **Frontend screens checked against the live API (request shapes, endpoint paths, filters)** — *Partly done*
  - Why: Every screen changed in this round was checked against the live server (16.192.105.205:8080). That check found and fixed broken endpoint paths: commission Pay all, correspondent De-assign, customer–correspondent link, and the audit-alert and violation calls in HistoryApi. The full screen-by-screen walk-through against the implementation plan, and the backend's own API tests, are still to be done (see item 11).

## 2. Improve factory-level navigation to reach associated stock, products and operational records

Owner: Development Team · Priority: High

- [x] **Click a factory to work inside it (the session switches to that factory only)** — *Done*
  - Page: [Factory › Setup › Factories → click a name or Open](http://localhost:5173/f.factories) — component `Factories (settings/Factories.jsx)`
  - Note: Uses POST /auth/switch-location. Inside the factory, the backend returns only that factory's data and refuses other factories' data (tested live).
- [x] **Factory overview: stock counts, details and shortcuts to stock, refill, cards, adjustment, transfer, production and reports** — *Done*
  - Page: [Home while inside a factory](http://localhost:5173/) — component `FactoryHome (factory/FactoryHome.jsx)`
- [x] **Sidebar inside a factory shows only the Factory menu and essentials, with an Exit factory button** — *Done*
  - Page: [Sidebar while inside a factory](http://localhost:5173/) — component `Sidebar.jsx, nav.js › factoryModeModules`
  - Note: Showroom, Account, Cashier and the other company-wide menus are hidden. Factory dropdowns lock to the open factory.
- [x] **Same view for showrooms (added after the meeting)** — *Done*
  - Page: [Showroom › Showroom Register → click a name or Open](http://localhost:5173/s.showroomreg2) — component `ShowroomRegister (process/ShowroomRegister.jsx)`
  - Page: [Home while inside a showroom](http://localhost:5173/) — component `ShowroomHome (showroom/ShowroomHome.jsx)`
  - Note: Showroom lists and pickers return only that showroom (tested live).
- [x] **Change a factory's status (Active / Pending / Suspended)** — *Done*
  - Page: [Factories → Status](http://localhost:5173/f.factories) — component `Factories (settings/Factories.jsx)`
  - Note: Uses PUT /factory/setup/factories/{id}/status. The old Remove button only hid a factory in the browser, because the backend has no delete; it was replaced by Status.

## 3. Factory records export in Excel format

Owner: Development Team · Priority: Medium

- [x] **Export the factory list to Excel or CSV** — *Done*
  - Page: [Factories → Export](http://localhost:5173/f.factories) — component `Factories (settings/Factories.jsx), useTableExport`
  - Note: Columns: name, code, location, state, phone, status, VAT, products, stock entries, created.
- [~] **Creation date in the export** — *Partly done*
  - Page: [Factories → Created column](http://localhost:5173/f.factories) — component `Factories`
  - Why: The backend does not return createdAt for factories. The date shows only for factories created in this browser; the rest show “—”. Needs the backend to return createdAt.

## 4. Immediate field-level validation and error messages during registration

Owner: Development Team · Priority: High

- [x] **Fields checked as they are typed, with wrong fields highlighted and a message shown** — *Done*
  - Page: [Sign up, then company onboarding (shown until the company is set up)](http://localhost:5173/signup) — component `Onboarding (app/Onboarding.jsx), validators.js`
- [x] **Continue is blocked until required fields are valid** — *Done*
  - Page: [Onboarding step 1](http://localhost:5173/signup) — component `Onboarding`
  - Note: After Continue is pressed with errors, every bad field is highlighted and Continue stays disabled until they are fixed.
- [x] **TIN longer than 6 characters; website must start with https://; valid email** — *Done*
  - Page: [Onboarding step 1](http://localhost:5173/signup) — component `validators.js › validateTin, validateWebsite, validateEmail`
- [x] **Codes no longer typed by hand (factory, supplier, manufacturer, product)** — *Done*
  - Page: [Factories](http://localhost:5173/f.factories) — component `Factories`
  - Page: [Suppliers](http://localhost:5173/f.suppliers) — component `Suppliers`
  - Page: [Manufacturers](http://localhost:5173/f.manufacturers) — component `Manufacturers`
  - Page: [Stock Register](http://localhost:5173/f.register) — component `StockRegister`
  - Note: The backend generates the codes. Also removed from the bulk uploads.

## 5. Supplier records: contact persons, creation dates, editing and archive history

Owner: Development Team · Priority: High

- [~] **Contact person on supplier records** — *Partly done*
  - Page: [Factory › Setup › Suppliers](http://localhost:5173/f.suppliers) — component `Suppliers (settings/Suppliers.jsx)`
  - Why: Entered on the form and in bulk upload, and shown in the list, but saved on this device only. The live backend's supplier record has no contactPerson field (only company name, email and phone).
- [~] **Creation date on supplier records** — *Partly done*
  - Page: [Suppliers → Registered column and export](http://localhost:5173/f.suppliers) — component `Suppliers`
  - Why: The backend does not return createdAt for suppliers. The date shows only for suppliers created in this browser.
- [~] **Edit supplier records (including bulk-uploaded ones)** — *Partly done*
  - Page: [Suppliers → Edit](http://localhost:5173/f.suppliers) — component `Suppliers, EditRecordDialog`
  - Why: Edit works, but changes are saved on this device only, and the dialog says so. The backend has no supplier update endpoint (only list and create).
- [ ] **Archive / inactive history for suppliers** — *Not done*
  - Why: The backend has no supplier archive or status endpoint, and records no supplier events in the activity log (checked live: /audit/activity/entity returns nothing for suppliers). Needs backend work first.
- [x] **Bulk upload (CSV / Excel / JSON)** — *Done*
  - Page: [Suppliers → Bulk upload](http://localhost:5173/f.suppliers) — component `Suppliers, BulkUploadDialog, supplierBulk.js`
- [x] **Manufacturer vs supplier kept as separate registers (an organisation can be both)** — *Done*
  - Page: [Factory › Setup › Manufacturers](http://localhost:5173/f.manufacturers) — component `Manufacturers (settings/Manufacturers.jsx)`
  - Note: Manufacturer edits are also device-only: the backend has no manufacturer update endpoint.

## 6. Supplier email notifications and historical audit records

Owner: Development Team · Priority: Medium

- [ ] **Email a supplier when they are registered** — *Not done*
  - Why: Sending email is a backend job, and the live API has no supplier notification. The recap ties automated emails to Milestone 4.
- [~] **Historical audit records (who did what, when)** — *Partly done*
  - Page: [Audit › Activity Log](http://localhost:5173/a.activity) — component `ActivityLog (audit/ActivityLog.jsx)`
  - Why: New Activity Log page on GET /audit/activity: every recorded action with who, where and when, filters, and each record's full history. The backend logs sales, invoices, payments, stock, showroom, customer, commission and account events, but not factory-setup events such as suppliers, so supplier history is still empty.

## 7. Petty cash: funding sources, bank accounts, depositors, acknowledgements and transaction history

Owner: Development Team / David Obinna · Priority: High

- [x] **Funding source captured (bank or cash account) with reference and authoriser** — *Done*
  - Page: [Account › Petty Cash › Fund Petty Cash](http://localhost:5173/a.petty.fund) — component `FundPettyCash (account/FundPettyCash.jsx)`
  - Note: A “Recorded by” column was added to the fundings list.
- [x] **Bank account captured when funded from a bank** — *Done*
  - Page: [Fund Petty Cash](http://localhost:5173/a.petty.fund) — component `FundPettyCash`
- [ ] **Depositor (the person who brought the money)** — *Not done*
  - Why: The backend has no depositor-name field on petty-cash funding yet. It is listed in the backend remediation doc but is not on the live server.
- [x] **Acknowledgement before funds can be used (branch accepts or rejects)** — *Done*
  - Page: [Account › Accept or Reject Pending](http://localhost:5173/a.petty.pending) — component `PendingPettyCash (account/PendingPettyCash.jsx)`
  - Page: [Account › Funds Awaiting](http://localhost:5173/a.fundsawaiting) — component `FundsAwaitingBranch (account/FundsAwaitingBranch.jsx)`
- [x] **Transaction history (money in and out with running balance)** — *Done*
  - Page: [Petty Cash Statement](http://localhost:5173/a.bankpetty.pcstmt) — component `PettyCashStatement (account/PettyCashStatement.jsx)`
  - Page: [Petty Cash Payment History](http://localhost:5173/a.bankpetty.pchist) — component `PettyCashPaymentHistory`
- [x] **Branch funding from head office** — *Done*
  - Page: [Accept or Reject Pending (allocations)](http://localhost:5173/a.petty.pending) — component `PendingPettyCash`
- [–] **Bank-related funding workflow** — *Not a development task*
  - Why: The recap says this still needs business clarification (David Obinna).

## 8. Sales representative attribution, performance reporting and commission / incentive tracking

Owner: David Obinna / Development Team · Priority: High

- [x] **Sales per sales rep (correspondent)** — *Done*
  - Page: [Others › Correspondents Report](http://localhost:5173/o.correspondents) — component `CorrespondentsReport (others/CorrespondentsReport.jsx)`
  - Page: [Cashier › Sales Analytics → group by Sales rep](http://localhost:5173/c.sales.analytics) — component `SalesAnalytics (cashier/SalesAnalytics.jsx)`
- [x] **Customer referrals (sales credited to the rep who brought the customer)** — *Done*
  - Page: [Correspondents Report → “Brought in” / new customers](http://localhost:5173/o.correspondents) — component `CorrespondentsReport`
  - Page: [Process Guide › Correspondent](http://localhost:5173/p.correspondent) — component `Correspondent (process/Correspondent.jsx)`
- [ ] **Shared sales contributions (one sale split between seller, introducer and support)** — *Not done*
  - Why: The backend remediation doc lists this as built, but the live API has no sale contributors field and no sales-rep performance report. Once it is deployed, the sale screen needs a “who helped” step.
- [x] **Commission rates, monthly runs, payments and amounts still owed** — *Done*
  - Page: [Comms. Guide](http://localhost:5173/p.commsguide) — component `CommsGuide (process/CommsGuide.jsx)`
  - Page: [Comms Allocator](http://localhost:5173/p.commsalloc) — component `CommsAllocator (process/CommsAllocator.jsx)`
  - Page: [Comms. Report](http://localhost:5173/o.commsreport) — component `CommsReport (others/CommsReport.jsx)`
  - Note: Fixed this round: Pay all (wrong endpoint), single Pay (no login token), and bank/cash account pickers in place of typed IDs. The Comms Report's ignored filters were removed, and page sizes were corrected.
- [ ] **Commission for staff sales reps (users), not just correspondents and dealers** — *Not done*
  - Why: The backend deferred this until the business agrees how staff rates and splits work (remediation doc §5.8).
- [x] **Daily, monthly and annual performance** — *Done*
  - Page: [Sales Analytics → by day / week / month, This year](http://localhost:5173/c.sales.analytics) — component `SalesAnalytics`
  - Page: [Correspondents Report → Today / This month / This year](http://localhost:5173/o.correspondents) — component `CorrespondentsReport`

## 9. Detailed demonstration of sales reports, cashier operations and the end-to-end workflow

Owner: Development Team · Priority: High

- [x] **Sales reports ready to demo** — *Done*
  - Page: [Cashier › Sales Report (daily, per showroom)](http://localhost:5173/c.sales.report) — component `SalesReport (cashier/SalesReport.jsx)`
  - Page: [Cashier › Sales Analytics (new)](http://localhost:5173/c.sales.analytics) — component `SalesAnalytics`
  - Page: [Others › Pending Supply Reports (now live)](http://localhost:5173/o.pendingsupply) — component `PendingSupplyReports (others/PendingSupplyReports.jsx)`
  - Note: Pending Supply previously showed sample data. It now uses GET /cashier/reports/pending-supply and shows each sale's line-by-line supply position.
- [x] **Cashier operations ready to demo** — *Done*
  - Page: [Audit › Cashier Operations](http://localhost:5173/a.cashierops) — component `CashierOperations (audit/CashierOperations.jsx)`
  - Page: [Cashier › Sales Management](http://localhost:5173/c.sales.management) — component `Sales (cashier/Sales.jsx)`
  - Page: [Pro-Forma Invoice](http://localhost:5173/c.proforma) — component `ProFormaInvoice`
  - Page: [Generate Waybill](http://localhost:5173/c.waybill) — component `GenerateWaybill`
  - Note: New Cashier Operations page: till sessions (float, cash expected vs counted, variance) and every cashier action from the activity log.
- [x] **Audit tools for the review (added)** — *Done*
  - Page: [Audit › Audit Alerts](http://localhost:5173/a.alerts) — component `AuditAlerts (audit/AuditAlerts.jsx)`
  - Page: [Audit › Integrity Checks](http://localhost:5173/a.integrity) — component `IntegrityChecks (audit/IntegrityChecks.jsx)`
  - Note: Alerts can be dismissed with a reason or opened as a violation record. The Violations/Fraud History page still shows sample data, so opened records won't appear there until it is connected.
- [–] **End-to-end walk-through (factory → stock → showroom transfer → sale → accounts)** — *Not a development task*
  - Why: This is a demo for the follow-up session. The screens exist; the walk-through still needs to be rehearsed.

## 10. Complete role-based access control within organisations

Owner: Erioluwa / Development Team · Priority: High

- [x] **Members can be created and updated, and can log in** — *Done*
  - Page: [Menu › User Register](http://localhost:5173/m.userreg) — component `UserRegister (menu/UserRegister.jsx)`
  - Page: [Sign in → Forgot password? / New member](http://localhost:5173/signin) — component `SignIn (app/SignIn.jsx) › ResetPassword`
  - Note: Add a member with a role and a location, change role or location, suspend or restore. New members set their password through the emailed code.
- [ ] **Full RBAC (permissions per role, screens hidden by role)** — *Not done*
  - Why: Agreed not to do in this round. Tenant isolation and location scoping are enforced by the backend.

## 11. Regression testing and end-to-end validation (Factory, Showroom, Stock, Accounts, Cashier)

Owner: QA / Development Team · Priority: High

- [–] **Regression and end-to-end test pass** — *Not a development task*
  - Why: A QA activity. The production build passes and no new lint errors were added; changed screens were tested manually against the live API. A full QA pass is still to be done.

## 12. Track OTP / two-factor authentication and automated registration emails

Owner: Development Team · Priority: Planned

- [ ] **OTP / two-factor authentication (including OTP on quantity adjustments)** — *Not done*
  - Why: Planned for Milestone 4. The adjustment OTP also depends on RBAC.
- [ ] **Automated registration emails** — *Not done*
  - Why: Backend email job, planned for Milestone 4.

## 13. Consolidate meeting feedback into an updated action tracker

Owner: Desmond / Project Coordination · Priority: High

- [~] **Action tracker** — *Partly done*
  - Why: This checklist covers the development status of every action item. The project-wide tracker is owned by project coordination.

## 14. Schedule a follow-up review

Owner: Desmond / Project Coordination · Priority: High

- [–] **Follow-up review session** — *Not a development task*
  - Why: Project coordination task.

## What the backend must ship to finish the open items

- createdAt on factories, suppliers and manufacturers (list and export dates)
- Supplier and manufacturer update (PUT) endpoints
- contactPerson on suppliers
- Supplier archive / status endpoint, and supplier events in the activity log
- depositorName on petty-cash funding
- Sale contributors (seller / introducer / support split) and the sales-rep performance report
- Commission for staff sales reps (needs a business decision first)
- Registration and supplier emails, OTP / 2FA (Milestone 4)
