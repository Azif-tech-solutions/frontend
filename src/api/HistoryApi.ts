import { BaseApi } from "./config.ts";
import { DismissDataQualityFlagResponse,DismissDataQualityFlagCredentials,ApplyDataQualityFlagCredentials,ApplyDataQualityFlagResponse, UpdateSuspenededItemReviewDataInRecycleBinResponse, ListSuspendedItemsInRecycleBinCredentials, DeleteProductRecycleBinCredentials, RestoreProductRecycleBinResponse, PurgeProductRecycleBinCredentials } from "./types/HistoryTypes.ts";
import { RaiseDataQualityFlagCredentials,RaiseDataQualityFlagResponse,ListDataQualityFlagsCredentials,ListDataQualityRunsResponse ,DataQualityRunResponse} from "./types/HistoryTypes.ts";
import {ListSuspendedItemsInRecycleBinResponse,SuspendProductFromSaleCredentials,SuspendProductFromSaleResponse,ResumeProductFromSaleResponse} from "./types/HistoryTypes.ts";
import {RepriceandResumeProductFromSaleCredentials,RepriceandResumeProductFromSaleResponse} from "./types/HistoryTypes.ts";
import {ListDeletedProductsCredentials,ListDeletedProductsResponse,DeleteProductRecycleBinResponse,PurgeProductRecycleBinResponse} from "./types/HistoryTypes.ts";``
 
// import 

export default class HistoryApi extends BaseApi {
  constructor() {
    super({ resource: "history" });
  }
  /** Data Quality Flags AKA ERROR Flags **/
  async raiseDataQualityFlag(request: RaiseDataQualityFlagCredentials) {
    //raise a data-quality flag by hand
    return this.request<RaiseDataQualityFlagResponse>("/data-quality/flags", {
      method: "POST",
      auth: true,
      body: request,
    });
  }

  async dismissDataQualityFlag(id: string, request: DismissDataQualityFlagCredentials) {
    //dismiss a flag (optionally never flag the token or value again)
    return this.request<DismissDataQualityFlagResponse>(`/data-quality/flags/${id}/dismiss`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }

  async applyDataQualityFlag(id: string, request: ApplyDataQualityFlagCredentials) {
    //appply correction to the master record
    return this.request<ApplyDataQualityFlagResponse>(`/data-quality/flags/${id}/apply`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }

  async listDataQualityFlags(query: ListDataQualityFlagsCredentials) {
    return this.request<ListDataQualityRunsResponse>("/data-quality/flags", {
      method: "GET",
      auth: true,
      query,
    });
  }

  async  runDataQualityFlagscan() {//run the data quality scan now
    return this.request<DataQualityRunResponse>("/data-quality/flags/run", {
      method: "POST",
      auth: true,
    });
  }


  /* recycle bin */
  async updateSuspenededItemReviewDataInRecycleBin(id: string, reviewOn:string) {
    //update asuspended products review data in the recycle bin
    return this.request<UpdateSuspenededItemReviewDataInRecycleBinResponse>(`/recycle-bin/suspended/${id}/review`, {
      method: "PUT",
      auth: true,
      body: {reviewOn},
    });
  }


  async listSuspendedItemsInRecycleBin(query: ListSuspendedItemsInRecycleBinCredentials) {
    return this.request<ListSuspendedItemsInRecycleBinResponse>("/recycle-bin/suspended", {
      method: "GET",
      auth: true,
      query,
    });
  }

  async suspendProductFromSale(request: SuspendProductFromSaleCredentials) {
    //suspend a product from sale
    return this.request<SuspendProductFromSaleResponse>("/recycle-bin/suspended", {
      method: "POST",
      auth: true,
      body: request,
    });
  }

  async resumeProductFromSale(stockItemId: string,note:string) {
    //resume a product from sale
    return this.request<ResumeProductFromSaleResponse>(`/recycle-bin/suspended/${stockItemId}/resume`, {
      method: "POST",
      auth: true,
      body: {note},
    });
  }
  async repriceandResumeProductFromSale(stockItemId: string, request: RepriceandResumeProductFromSaleCredentials) {
    //reprice and resume a product from sale
    return this.request<RepriceandResumeProductFromSaleResponse>(`/recycle-bin/suspended/${stockItemId}/reprice-and-resume`,  {
      method: "POST",
      auth: true,
      body: request,
    });
  }

  async listDeletedProducts(query: ListDeletedProductsCredentials) {
    //deleted products (in the bin,waioting purge or restore)
    return this.request<ListDeletedProductsResponse>("/recycle-bin/deleted", {
      method: "GET",
      auth: true,
      query,
    });
  }

  async deleteProductRecycleBin(request: DeleteProductRecycleBinCredentials) {
    //delete a product from the recycle bin
    return this.request<DeleteProductRecycleBinResponse>("/recycle-bin/deleted", {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async restoreProductRecycleBin(stockItemId: string,note:string) {
    //restore a product from the recycle bin
    return this.request<RestoreProductRecycleBinResponse>(`/recycle-bin/deleted/${stockItemId}/restore`, {
      method: "POST",
      auth: true,
      body: {note},
    });
  }

  async purgeProductRecycleBin(stockItemId: string, request: PurgeProductRecycleBinCredentials) {
    //purge a product from the recycle bin
    return this.request<PurgeProductRecycleBinResponse>(`/recycle-bin/deleted/${stockItemId}/purge`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }
}