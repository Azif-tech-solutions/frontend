import { BaseApi } from "./config";
import { SetRateCredentials, SetRateResponse,EditRateCredentials,EditRateResponse,SetBulkRatesCredentials,SetBulkRatesResponse, GetCorrespondentsReportsCredentials } from "./types/CommunicationTypes";
import { GetSingleRateHistoryCredentials,GetSingleRateHistoryResponse,ListRatesCredentials,ListRatesResponse } from "./types/CommunicationTypes";
import { ListAllocationRunsCredentials, ListAllocationRunsResponse } from "./types/CommunicationTypes";

import { CreateAllocationRunCredentials, CreateAllocationRunResponse } from "./types/CommunicationTypes";
// import { CreateAllocationRunPaymentCredentials,CreateAllocationRunPaymentResponse } from "./types/CommunicationTypes";
import { CreateAllocationRunPaymentCredentials, CreateAllocationRunPaymentResponse } from "./types/CommunicationTypes";
import { ListAllocationRunPaymentsCredentials, ListAllocationRunPaymentsResponse,PayAll_AllocationRunPaymentCredentials,PayAll_AllocationRunPaymentResponse } from "./types/CommunicationTypes";
import { GetCorrespondentsReportResponse } from "./types/CommunicationTypes";
import { GetCommissionsReportCredentials, GetCommissionsReportResponse, GetAccruedReportCredentials, GetAccruedReportResponse } from "./types/CommunicationTypes";
export default class CommunicationApi extends BaseApi {
  constructor() {
    // Sets the route to <backend>/v1/communication; everything else uses the defaults.
    super({ resource: "communication" });
  }

  /** Commisions guides */



  /** POST <backend>/v1/communication/rate */
  async setRate( rate: SetRateCredentials) {
    const data = await this.request<SetRateResponse>("/rates", {
      method: "POST",
      auth: true,
      body: rate,
    });
    return data;
  }

  async editRate(id: string, rate: Partial<EditRateCredentials>) {
    //edit a future dated rate
    const data = await this.request<EditRateResponse>(`/rates/${id}`, {
      method: "PUT",
      auth: true,
      body: rate,
    });
    return data;
  }

  async deleteRate(id: string) {
    //withdraw/delete a future dated rate
    const data = await this.request<any>(`/rates/${id}`, {
      method: "DELETE",
      auth: true,
    });
    return data;
}

  async setBulkRates( rates: SetBulkRatesCredentials) {
    //set multiple rates at once
    const data = await this.request<SetBulkRatesResponse>("/rates/bulk", {
      method: "POST",
      auth: true,
      body: rates,
    });
    return data;
  }

  async getSingleRateHistory( credentials: GetSingleRateHistoryCredentials) {
    //get the history of a single stock item
    const data = await this.request<GetSingleRateHistoryResponse>(`/rates/${credentials.stockItemId}/history`, {
      method: "GET",
      auth: true,
      query: credentials,
    });
    return data;
  }

  async listRates( credentials: ListRatesCredentials) {
    //list all rates for a single item
    const data = await this.request<ListRatesResponse>("/rates", {
      method: "GET",
      auth: true,
      query: credentials,
    });
    return data;
  }


  /** Allocation Runs */
async listAllocationRuns(params:ListAllocationRunsCredentials) {
    //list all previous allocation runs for a single itm
    const data = await this.request<ListAllocationRunsResponse>("/runs", {
      method: "GET",
      auth: true,
      query: params,
    });
    return data;
  }

  async calculateAllocationRun( credentials: CreateAllocationRunCredentials) {
    //calculate a new allocation run for a period
    const data = await this.request<CreateAllocationRunResponse>("/runs", {
      method: "POST",
      auth: true,
      body: credentials,
    });
    return data;
  }

  async recalculateAllocationRun(id:string){
    //recalculate a draft run
      const data = await this.request<CreateAllocationRunResponse>(`/runs/${id}/recalculate`, {
      method: "POST",
      auth: true,
    });
    return data;
  }

  async cancelAllocationRun(id:string,reason:string){
    //cancel a run#
    const data = await this.request<CreateAllocationRunResponse>(`/runs/${id}/cancel`, {
      method: "POST",
      auth: true,
      body: {reason},
    });
    return data;
  }
  async approveAllocationRun(id:string,expectedTotal:number){
    //accept a run#
    const data = await this.request<CreateAllocationRunResponse>(`/runs/${id}/approve`, {
      method: "POST",
      auth: true,
      body: {expectedTotal},
    });
    return data;
  }

  async getAllocationRun(id:string,view:"beneficiary" | "line",beneficiaryId?:string){
    //get a single allocation run...view defaults to beneficiary
    const data = await this.request<CreateAllocationRunResponse>(`/runs/${id}`, {
      method: "GET",
      auth: true,
      query: {view,beneficiaryId},
    });
    return data;
  }


  /** Allocation Run Payments **/
  async createAllocationRunPayment( credentials: CreateAllocationRunPaymentCredentials) {
    //create a new allocation run payment
    const data = await this.request<CreateAllocationRunPaymentResponse>("/payments", {
      method: "POST",
      auth: true,
      body: credentials,
    });
    return data;
  }

  async listAllocationRunPayments( credentials: ListAllocationRunPaymentsCredentials) {
    //list all payments for a single run
    const data = await this.request<ListAllocationRunPaymentsResponse>(`/payments`, {
      method: "GET",
      auth: true,
      query: credentials,
    });
    return data;
  }

async reverseAllocationRunPayment(id:string,reason:string) {
    //reverse a single run payment (same dayt only)
    const data = await this.request<ListAllocationRunPaymentsResponse>(`/payments/${id}/reverse`, {
      method: "POST",
      auth: true,
      body: {reason},
    });
    return data;
}
async payAll_AllocationRunPayment(id:string,credentials:PayAll_AllocationRunPaymentCredentials){
    //pay all every beneficiary's outstanding in a run
    // POST /runs/{id}/pay-all (id is the run's id)
    const data = await this.request<PayAll_AllocationRunPaymentResponse>(`/runs/${id}/pay-all`, {
      method: "POST",
      auth: true,
      body: credentials,
    });
    return data;
  }
async getCorrespondentsReports( credentials: GetCorrespondentsReportsCredentials) {
    //get the reports for correspsones...rep activity by rep or customer
    const data = await this.request<GetCorrespondentsReportResponse>("/reports/correspondents", {
      method: "GET",
      auth: true,
      query: credentials,
    });
    return data;
  }

  async getCommissionsReport( credentials: GetCommissionsReportCredentials) {
    //get the commission report 
    const data = await this.request<GetCommissionsReportResponse>("/reports/commissions", {
      method: "GET",
      auth: true,
      query: credentials,
    });
    return data;
  }

  /** GET /communication/reports/accrued — live commission for a month, before any run, per beneficiary and product. */
  async getAccruedReport(credentials: GetAccruedReportCredentials) {
    return this.request<GetAccruedReportResponse>("/reports/accrued", {
      method: "GET",
      auth: true,
      query: credentials,
    });
  }
}
