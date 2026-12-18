// BarcodeApi.ts — /api/v1/barcode: scanning, item codes and label print runs.
import { BaseApi } from "./config.ts";

export type ScanContext =
  | "LOOKUP" | "STOCK_REFILL" | "RAW_MATERIAL_RECEIPT" | "STOCK_TRANSFER" | "QUANTITY_ADJUSTMENT"
  | "RECEIVE_PRODUCT" | "POS" | "PRO_FORMA" | "WAYBILL" | "DIRECT_ENTRY" | "OUTSOURCE_RECEIPT" | "CUSTOMER_RETURN";
export type LabelSize = "40x25" | "58x40" | "100x50" | "A4_24";
export type Symbology = "EAN_13" | "EAN_8" | "UPC_A" | "CODE_128" | "QR";

export default class BarcodeApi extends BaseApi {
  constructor() {
    super({ resource: "barcode" });
  }

  /** POST /barcode/scan — resolve one code. Every scan is written to the scan log. */
  async scan(body: { code: string; context: ScanContext; inputMethod: "SCANNER" | "CAMERA" | "MANUAL"; locationId?: string; customerId?: string; clientRef?: string }) {
    return this.request<any>("/scan", { method: "POST", auth: true, body });
  }

  /** GET /barcode/scan-events — the scan log (only your own without barcode.scan-log.read). */
  async listScanEvents(q: any) {
    return this.request<any>("/scan-events", { method: "GET", auth: true, query: q });
  }

  /** GET /barcode/scan-events/unrecognised — codes scanned repeatedly that match nothing. */
  async listUnrecognised(q: { from?: string; to?: string } = {}) {
    return this.request<any>("/scan-events/unrecognised", { method: "GET", auth: true, query: q });
  }

  /** GET /barcode/labels/items — the label picker; hasCode=false lists items without a code. */
  async listLabelItems(q: any) {
    return this.request<any>("/labels/items", { method: "GET", auth: true, query: q });
  }

  /** POST /barcode/labels/runs — create a print run (optionally generating missing codes). */
  async createLabelRun(body: {
    size: LabelSize; outputFormat: "PDF" | "ZPL"; showPrice: boolean; priceBasis?: "RETAIL" | "DEALER";
    locationId?: string; generateMissing: boolean; items: { stockItemId: string; copies: number; codeId?: string }[];
  }) {
    return this.request<any>("/labels/runs", { method: "POST", auth: true, body });
  }

  /** GET /barcode/labels/runs — print-run history. */
  async listLabelRuns(q: any) {
    return this.request<any>("/labels/runs", { method: "GET", auth: true, query: q });
  }

  /** Download a run's labels (downloadUrl is a server path such as /api/v1/barcode/labels/runs/{id}/labels.pdf). */
  async downloadRun(downloadUrl: string, format: "PDF" | "ZPL" = "PDF") {
    return this.requestBlob(downloadUrl, format === "PDF" ? "application/pdf" : "text/plain");
  }

  /** GET /barcode/items/{id}/codes */
  async listItemCodes(stockItemId: string, status?: string) {
    return this.request<any>(`/items/${stockItemId}/codes`, { method: "GET", auth: true, query: { status } });
  }

  /** POST /barcode/items/{id}/codes/generate — generate a primary code (EAN-13 for goods by default). */
  async generateItemCode(stockItemId: string, symbology?: Symbology) {
    return this.request<any>(`/items/${stockItemId}/codes/generate`, { method: "POST", auth: true, body: { symbology: symbology ?? null } });
  }

  /** POST /barcode/items/{id}/codes — assign a manufacturer or manual code. */
  async assignItemCode(stockItemId: string, body: { code: string; symbology: Symbology; source: "MANUFACTURER" | "MANUAL"; primary: boolean; packQuantity?: number; packLabel?: string }) {
    return this.request<any>(`/items/${stockItemId}/codes`, { method: "POST", auth: true, body });
  }

  /** POST /barcode/items/{id}/codes/{codeId}/retire */
  async retireItemCode(stockItemId: string, codeId: string, reason?: string) {
    return this.request<any>(`/items/${stockItemId}/codes/${codeId}/retire`, { method: "POST", auth: true, body: { reason } });
  }
}
