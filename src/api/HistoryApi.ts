import { BaseApi } from "./config.ts";
import { DismissDataQualityFlagResponse,DismissDataQualityFlagCredentials,ApplyDataQualityFlagCredentials,ApplyDataQualityFlagResponse, UpdateSuspenededItemReviewDataInRecycleBinResponse, ListSuspendedItemsInRecycleBinCredentials, DeleteProductRecycleBinCredentials, RestoreProductRecycleBinResponse, PurgeProductRecycleBinCredentials, ReopenViolationCredentials } from "./types/HistoryTypes.ts";
import { RaiseDataQualityFlagCredentials,RaiseDataQualityFlagResponse,ListDataQualityFlagsCredentials,ListDataQualityRunsResponse ,DataQualityRunResponse} from "./types/HistoryTypes.ts";
import {ListSuspendedItemsInRecycleBinResponse,SuspendProductFromSaleCredentials,SuspendProductFromSaleResponse,ResumeProductFromSaleResponse} from "./types/HistoryTypes.ts";
import {RepriceandResumeProductFromSaleCredentials,RepriceandResumeProductFromSaleResponse} from "./types/HistoryTypes.ts";
import { GetExpensesHistoryCredentials,GetExpensesHistoryResponse } from "./types/HistoryTypes.ts";
import { GetViolationDetailedResponse,EditViolationCredentials,EditViolationResponse,ListViolationsResponse,RaiseViolationCredentials,RaiseViolationResponse } from "./types/HistoryTypes.ts";
import {ListDeletedProductsCredentials,ReopenViolationResponse,ListDeletedProductsResponse,DeleteProductRecycleBinResponse,PurgeProductRecycleBinResponse} from "./types/HistoryTypes.ts";``
import {GetWaybillHistoryCredentials,GetWaybillHistoryResponse,GetWalletWithdrawalHistoryResponse,GetStockMovementHistoryResponse} from "./types/HistoryTypes.ts";
import { AddNoteToViolationCredentials,AddNoteToViolationResponse,ConcludeViolationCredentials,ConcludeViolationResponse } from "./types/HistoryTypes.ts";
import { OpenViolationRecordFromAlertCredentials,OpenViolationRecordFromAlertResponse } from "./types/HistoryTypes.ts";
import { ListAuditAlertFilterResponse } from "./types/HistoryTypes.ts";
import { DismissAlertCredentials,DismissAlertResponse,RetrieveStaffViolationsRecordsResponse,ListViolationFiltersResponse,ListAuditAlertResponse } from "./types/HistoryTypes.ts";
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

  async getWaybillHistory(request: GetWaybillHistoryCredentials) {
    //get waybill history by invoice
    return this.request<GetWaybillHistoryResponse>("/waybills", {
      method: "GET",
      auth: true,
      query: request,
    });
  }
  async getWalletWithdrawalHistory(request: any) {
    //get wallet withdrawal history
    return this.request<GetWalletWithdrawalHistoryResponse>("/history/wallet-withdrawals", {
      method: "GET",
      auth: true,
      query: request,
    });
  }
  async getWalletWithdrawalHistoryFilters() {
    //get wallet withdrawal history filters for the actual history endpoint INTERFACE NOT DONT YET IMPLEMENTED
    return this.request<any>("/history/wallet-withdrawals/filters", {
      method: "GET",
      auth: true,
      // query: request,
    });
  }
  async getStockMovementHistory(request: any) {
    //get stock movement history
    return this.request<GetStockMovementHistoryResponse>("/history/stock-movements", {
      method: "GET",
      auth: true,
      query: request,
    });
  }
  async getStockMovementHistoryFilters() {
    //get stock movement history filters for the actual history endpoint INTERFACE NOT DONT YET IMPLEMENTED
    return this.request<any>("/history/stock-movements/filters", {
      method: "GET",
      auth: true,
      // query: request,
    });
  }

  async getExpensesHistory(request: GetExpensesHistoryCredentials) {
    //get expenses history by invoice
    return this.request<GetExpensesHistoryResponse>("/history/expenses", {
      method: "GET",
      auth: true,
      query: request,
    });
  }
  async getViolationDetailed(id: string) {
    //get violation detailed with investigation trail
    return this.request<GetViolationDetailedResponse>(`/history/violations/${id}`, {
      method: "GET",
      auth: true,
    });
  }
  async editViolation(id: string, request: EditViolationCredentials) {
    //edit severity or amount while under investigation
    return this.request<EditViolationResponse>(`/history/violations/${id}`, {
      method: "PUT",
      auth: true,
      body: request,
    });
  }
  async listViolations(request: any) {
    //list all violations
    return this.request<ListViolationsResponse>("/history/violations", {
      method: "GET",
      auth: true,
      query: request,
    });
  }
  async raiseViolation(request: RaiseViolationCredentials) {
    //raise a violation against a memeber of staff
    return this.request<RaiseViolationResponse>("/history/violations", {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async reopenViolation(id: string, request: ReopenViolationCredentials) {
    //reopen a violation
    return this.request<ReopenViolationResponse>(`/history/violations/${id}/reopen`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async addNoteViolation(id: string, request: AddNoteToViolationCredentials) {
    //add a note to the violation investigation trail
    return this.request<AddNoteToViolationResponse>(`/history/violations/${id}/notes`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async concludeViolation(id: string, request: ConcludeViolationCredentials) {
    //conclude a violation investigation
    return this.request<ConcludeViolationResponse>(`/history/violations/${id}/conclude`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async openViolationRecordFromAlert(id:string,request: OpenViolationRecordFromAlertCredentials) {
    //open a violation record from alert
    return this.request<OpenViolationRecordFromAlertResponse>(`/history/audit-alerts/${id}/open-record`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async dismissAlert(id:string,request: DismissAlertCredentials) {
    //dismiss an alert record
    return this.request<DismissAlertResponse>(`/history/audit-alerts/${id}/dismiss`, {
      method: "POST",
      auth: true,
      body: request,
    });
  }
  async getStaffViolationsRecords(userId: string) {
    //get staff violations records with investigation trail and stats
    return this.request<RetrieveStaffViolationsRecordsResponse>(`/history/staff/violations/staff/${userId}`, {
      method: "GET",
      auth: true,
    });
  }
  async getViolationFilters() {
    //get violation filters for the actual history endpoint FOR VIOLATIONS
    return this.request<ListViolationFiltersResponse>("/history/violations/filters", {
      method: "GET",
      auth: true,
    });
  }
  async getAuditAlerts(request: any) {
    //get audit alerts (default OPEN)
    return this.request<ListAuditAlertResponse>("/history/audit-alerts", {
      method: "GET",
      auth: true,
      query: request,
    });
  }
  async getAuditAlertFilters() {
    //get audit alert filters for the actual history endpoint FOR AUDIT ALERTS
    return this.request<ListAuditAlertFilterResponse>("/history/audit-alerts/filters", {
      method: "GET",
      auth: true,
    });
  }
  async getAuditAlertDetail(id: string) {
    //get audit alert detailed with investigation trail
    return this.request<GetAuditAlertDetailedResponse>(`/history/audit-alerts/${id}`, {
      method: "GET",
      auth: true,
    });
  }
}