//InventoryApi.ts

import { BaseApi } from "./config.ts";
import { refillRawMaterialsCredentials,driver,driverResponse,listDriverResponse } from "./types/InventoryTypes.ts";
import { StockItem,StockItemResponse, ItemTypes, CreateStokeItemResponse, ListStokeItemRespsonse,refillFinishedProductsCredentials,refillFinishedProductsResponse,refillRawMaterialsResponse } from "./types/InventoryTypes.ts";
import { createStockTransferCredentials,CreateStockTransferResponse } from "./types/InventoryTypes.ts";
import { quantityAdjustmentCredentials,LiveQuantityAdjustmentResponse } from "./types/InventoryTypes.ts";
import { listStockTransferFilterCredentials,listStockTransferResponse } from "./types/InventoryTypes.ts";
import { movementReportFilterCredentials,movementReportResponse } from "./types/InventoryTypes.ts";
import { groupCardFilterCredentials,StockLedgerResponse,StockBinLedgerResponse } from "./types/InventoryTypes.ts";
import { StockAndGroupBinCardFilterCredentials,StockLedgerCardSingleProductResponse,BinLedgerSingleProductResponse } from "./types/InventoryTypes.ts";
import { ReorderReportFilterCredential,ReorderReportResponseData } from "./types/InventoryTypes.ts";
import { ReceiveStockTransferCredentials } from "./types/InventoryTypes.ts";
import { StockReceiptsReportsCredentials,StockReceiptsReportsResponse } from "./types/InventoryTypes.ts";
import { PriceListPublishCredentials,PriceListPublishResponse } from "./types/InventoryTypes.ts";
import { PriceListProductHistoryCredentials,PriceListProductHistoryResponse } from "./types/InventoryTypes.ts";
import { ListStockComprehensiveReportCredentials,ListStockComprehensiveReportResponse } from "./types/InventoryTypes.ts";
import { ListPriceListFilterResponse,ListPriceListResponse } from "./types/InventoryTypes.ts";
import { ChangePriceListPriceCredentials,ChangePriceListPriceResponse } from "./types/InventoryTypes.ts";
import { StockAdjustmentFilterResponse } from "./types/InventoryTypes.ts";
import { StockAdjustmentReportResponse } from "./types/InventoryTypes.ts";
/**
 * Lists the page already has, used to turn ids from the API into the labels
 * the register shows. Categories and units are { value, label } option lists
 * (what categoryOptions() and unitOptions() return); factories are store records.
 */
export interface StockLookups {
  factories: { id: string; name: string }[];
  categories: { value: string; label: string }[];
  units: { value: string; label: string }[];
}

/** inventory-related endpoints. Only the endpoint-specific logic lives here. */
export default class InventoryApi extends BaseApi {
  constructor() {
    // Sets the route to <backend>/v1/inventory; everything else uses the defaults.
    super({ resource: "inventory" });
  }

  /**
   * Converts a stock item from the API into the shape the store and the
   * register table use. It matches what registerProduct() used to build locally,
   * so every screen that reads `products` keeps working.
   */
  toStoreProduct(p: StockItemResponse, lookups: StockLookups) {
    const labelFor = (list: { value: string; label: string }[], id: string) =>
      list.find((o) => o.value === id)?.label ?? "";

    // "ACTIVE" -> "Active". The register's badge checks for "Active".
    const status = p.status ? p.status.charAt(0) + p.status.slice(1).toLowerCase() : "Active";
    
    return {
      // identity
      id: p.id ?? p.code,
      kind: p.itemType === "RAW_MATERIAL" ? "raw" : "finished",
      code: p.code,
      name: p.name,
      quantity: p.quantityOnHand ?? 666,

      // factory: the API only gives the id, so the name comes from the lookup
      factoryId: p.location.id,
      factoryName: p.location.name,

      // labels the register table shows, plus the ids they came from
      category: p.category?.name ?? "",
      categoryId: p.category?.id ?? "",
      unit: p.unitOfMeasure.name,
      unitOfMeasureId: p.unitOfMeasure.id,
      reorder: p.reorderLevel == null ? "" : String(p.reorderLevel),
      barcode: p.barcode ?? "",
      status,
      createdAt: Date.parse(p.createdAt ?? "") || Date.now(),

      // the rest of what the backend holds
      brand: p.brand,
      landingCost: p.landingCost,
      markupCost: p.markupCost,
      vatCategory: p.vatCategory.id,
      hsnSectionId: p.hsnSection?.id ?? "",
      isicSectionId: p.isicSection?.id ?? "",

      // defaults so these products work with the variation flow, same as registerProduct
      details: {},
      fixedFields: {},
      variantFieldIds: [],
    };
  }

  /** POST <backend>/v1/inventory/stock-items */
  async createInventory(d: StockItem) {
    const data = await this.request<CreateStokeItemResponse>("/stock-items", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }

  /** GET <backend>/v1/inventory/stock-items?locationId=...&itemType=... */
  async listStockItems(
    locationId?: string,
    itemType?: ItemTypes,
    opts: { page?: number; size?: number; q?: string } = {}
  ) {
    const { page = 0, size = 20, q } = opts;
    return this.request<ListStokeItemRespsonse>("/stock-items", {
      method: "GET",
      auth: true,
      query: itemType?{ locationId, itemType, page, size, q: q || undefined }:{locationId ,page,size,q: q || undefined},
    });
  }

  
  async refillFinishedProducts(d: refillFinishedProductsCredentials) {
    const data = await this.request<refillFinishedProductsResponse>("/stock/refill/finished-product", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }
  async refillRawMaterials(d: refillRawMaterialsCredentials) {
    const data = await this.request<refillRawMaterialsResponse>("/stock/refill/raw-material", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }

  async createDriver(d: driver) {
    const data = await this.request<driverResponse>("/drivers", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }
  async listDrivers(opts: { page?: number; size?: number; q?: string } = {}) {
    const { page = 0, size = 20, q } = opts;
    const  data  = await this.request<listDriverResponse>("/drivers", {
      method: "GET",
      auth: true,
      query: { page, size, q: q || undefined },
    });
    return data;
  }
  async updateDriver(id: string, d: driver) {
    const data = await this.request<driverResponse>(`/drivers/${id}`, { 
      method: "PUT",
      auth: true,
      body: d,
    });
    return data;
  }

  async createStockTransfer(d: createStockTransferCredentials) {
    const data = await this.request<CreateStockTransferResponse>("/stock/transfers", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }

    /** GET the waybill PDF from the waybillUrl the transfer response returned. */
  async fetchWaybillPdf(waybillUrl: string) {
    return this.requestBlob(waybillUrl);
  }

  async createQuantityAdjustment(d: quantityAdjustmentCredentials) {
    const data = await this.request<LiveQuantityAdjustmentResponse>("/quantity-adjustments", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }

  async listStockTransfers(d: listStockTransferFilterCredentials) {
    const data = await this.request<listStockTransferResponse>("/stock/transfers", {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  }

  async listMovementReports(d: movementReportFilterCredentials) {
    const data = await this.request<movementReportResponse>("/stock/movement-report", {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  }

  async listStockLedger(d: groupCardFilterCredentials) {
    const data = await this.request<StockLedgerResponse>("/stock/group-card", {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  }
  async listStockBinLedger(d: groupCardFilterCredentials) {
    const data = await this.request<StockBinLedgerResponse>("/stock/group-bin-card", {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  } 

  async getReorderReport(q: ReorderReportFilterCredential) {
    const data = await this.request<ReorderReportResponseData>("/stock/re-order-report", {
      method: "GET",
      auth: true,
      query: q,
    });
    return data;
  }

  

  async listStockAndGroupBinLedgerForSingleItem(resource:string="bin",itemId:string,d: StockAndGroupBinCardFilterCredentials) {
    if(resource==="bin"){
      
    const data = await this.request<BinLedgerSingleProductResponse>(`/stock/bin-card/${itemId}`, {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  }else{
const data = await this.request<BinLedgerSingleProductResponse>(`/stock/card/${itemId}`, {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  }
}



async getStockTransferWithLines(id: string) {
  const data = await this.request<CreateStockTransferResponse>(`/stock/transfers/${id}`, {
    method: "GET",
    auth: true,
  });
  return data;
}

async receiveStockTransfer(id: string, d: ReceiveStockTransferCredentials) {
  //accept and/or reject per line;rejected goods go back to the source
  const data = await this.request<CreateStockTransferResponse>(`/stock/transfers/${id}/receive`, {
    method: "POST",
    auth: true,
    body: d,
  });
  return data;
}

async listStockReceiptsReports(d: StockReceiptsReportsCredentials) {
  //Material/recipe receive report -linked from Factory and Production's Reports menu
  const data = await this.request<StockReceiptsReportsResponse>("/stock/receipts", {
    method: "GET",
    auth: true,
    query: d,
  });
  return data;
}
async listStockComprehensiveReport(d: ListStockComprehensiveReportCredentials) {
  //Stock comprehensive report -linked from Inventory's Reports menu
  //(by categoryor,for finished goods,by Group)
  const data = await this.request<ListStockComprehensiveReportResponse>("/stock/comprehensive-report", {
    method: "GET",
    auth: true,
    query: d,
  });
  return data;
}

async publishPriceList(d: PriceListPublishCredentials) {
  const data = await this.request<PriceListPublishResponse>("/price-list/publish", {
    method: "POST",
    auth: true,
    body: d,
  });
  return data;
}

async listPriceListProductHistory(d: PriceListProductHistoryCredentials) {
  const data = await this.request<PriceListProductHistoryResponse>(`/stock-items/${d.stockItemId}/prices`, {
    method: "GET",
    auth: true,
    query: d,
  });
  return data;
}

async listPriceListFilter() {
  const data = await this.request<ListPriceListFilterResponse>("/price-list/filters", {
    method: "GET",
    auth: true,
  });
  return data;
}

async listPriceList(d: any) {

  //prices on a date(asAt,default today) with the next  scheduled change ; margins for cost authorized users
  const data = await this.request<ListPriceListResponse>("/price-list", {
    method: "GET",
    auth: true,
    query: d,
  });
  return data;
}

async editPriceList(priceId:string,d: ChangePriceListPriceCredentials) {
  const data = await this.request<ChangePriceListPriceResponse>(`/price-list/entries/${priceId}`, {
    method: "POST",
    auth: true,
    body: d,
  });
  return data;
}

async listStockAdjustmentReportFilter() {
  const data = await this.request<StockAdjustmentFilterResponse>("/quantity-adjustments/filters", {
    method: "GET",
    auth: true,
  });
  return data;
}

async listStockAdjustmentReport(d: any) {
  const data = await this.request<StockAdjustmentReportResponse>("/quantity-adjustments", {
    method: "GET",
    auth: true,
    query: d,
  });
  return data;
}

}