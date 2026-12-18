//AuthApi.ts

import { getBaseUrl } from "./config.ts";
import { BaseApi } from "./config.ts";
import { ApprovedAccountReceiptResponse, ConfirmationStats, DeclineAccountReceiptResponse, FundsDisbursementFiltersResponse, ListAccountReceiptFilterResponse, ListAccountReceiptResponse, SingleAccountReceiptResponse, VoidAccountReceiptResponse } from "./types/AccountTypes.ts";
import { AccountCashFlowFilterResponse,AccountCashFlowResponse,AccountCashFlowListItem } from "./types/AccountTypes.ts";
import { FundsDisbursementResponse } from "./types/AccountTypes.ts";
import { ExpenseCategoryFieldsResponse, CashFlowStatementResponse } from "./types/AccountTypes.ts";
import {GetPettyCashAccountStatementCredentials,AccountPettyCashStatementResponse,PettyCashHistoryResponse} from "./types/AccountTypes.ts";
import { ListCashAccountsCredentials, SingleCashAccountResponse, CreateCashAccountCredentials, EditCashAccountCredentials,ListCashAccountsResponse,ChangeCashAccountStatusCredentials } from "./types/AccountTypes.ts";
import { BankStatementFilterResponse,BankStatementListResponse } from "./types/AccountTypes.ts";
import {ListBankAccountsCredentials,ListBankAccountRespsonse,PettyCashHistoryFilterResponse,PettyCashPaymentsCredentials,SinglePettyCashPaymentResponse} from "./types/AccountTypes.ts";
import { ListPettyCashFundingResponse,SinglePettyCashFundingResponse,CreatePettyCashFunding,PettyCashFundingFilterResponse } from "./types/AccountTypes.ts";
import { CreateBankAccountCredentials,GenericBankAccountResponse,EditBankAccountStatusCredentials,UpdateBankAccountCredentials } from "./types/AccountTypes.ts";
import { CreateRunningCostCredentials,ReverseRunningCostCredentials,RejectRunningCostCredentials,SingleRunningCostResponse,ListRunningCostResponse,GetRunningCostFiltersResponse } from "./types/AccountTypes.ts";
import {GetTenderableGeneralReportCredentials,GetTenderableGeneralReportResponse} from "./types/AccountTypes.ts";
import {GetTenderableWalletFundsCredentials,GetTenderableWalletFundsResponse} from "./types/AccountTypes.ts";
import {GetTenderablePayableCreedntials,GetTenderablePayableResponse,GetTenderableReceiptsResponse} from "./types/AccountTypes.ts";
import {CreateExpenseCategoriesRequest,CreateExpenseCategoriesResponse,CreateWalletWithdrawalRequest,CreateWalletWithdrawalResponse,CreateWalletWithdrawalStatusCredentials} from "./types/AccountTypes.ts";
import { PettyCashAllocationFilterResponse,ListPettyCashAllocationResponse,CreatePettyCashAllocationResponse,AcceptPettyCashAllocationResponse,RejectPettyCashAllocationResponse,RejectPettyCashAllocationRequest,CreatePettyCashAllocationCredentials } from "./types/AccountTypes.ts";
import { ListFundsDisbursementsResponse,ConfirmFundsDisbursementRequest,RejectFundsDisbursementRequest,SingleFundsDisbursementResponse, CreateFundsDisbursementRequest } from "./types/AccountTypes.ts";
import { PublishExchangeRatesCredentials,PublishExchangeRatesResponse,ListExchangeRatesResponse,GetExchangeRateHistoryResponse,ExchangeRateHistoryFilterResponse } from "./types/AccountTypes.ts";
import { HsnSectionsResponse, IsicSectionsResponse, VatCategoryResponse, ListExpenseCategoriesRequest, ListExpenseCategoriesResponse, SingleExpenseCategoriesResponse, EditExpenseCategoriesRequest, UpdateStatusExpenseCategoriesRequest,ListTenantVatCategoriesResponse } from "./types/AccountTypes.ts";
import { VatControlConfigForLocationsListResponse } from "./types/AccountTypes.ts";
import { UpdateTenantVatCategoryRequest,UpdateTenantVatCategoryResponse } from "./types/AccountTypes.ts";
import { UpdateLocationVATCredentials,UpdateLocationVATResponse } from "./types/AccountTypes.ts";
import { LocationVATHistoryForSingleLocationResponse } from "./types/AccountTypes.ts";
import { CreateCashLodgement,CreateCashLodgementResponse, RejectCashLodgmentResponse,ConfirmCashLodgmentResponse,RetrieveCashLodgmentResponse,CashLodgementListFiltersResponse,CashLodgementListResponse } from "./types/AccountTypes.ts";
// import { ConfirmCashLodgmentResponse } from "./types/AccountTypes.ts";
/** Account-related endpoints. Only the endpoint-specific logic lives here. */
export default class AccountApi extends BaseApi {
  constructor() {
    // Sets the route to <backend>/v1/account; everything else uses the defaults.
    super({ resource: "account" });
  }

  convertVat(data:any) {
    return data.map((c:any) => {
    //   c.taxRate = c.taxRate / 100

      return {
        ...c,
        label: c.name,
        value: c.id,
      }
    })
  }
  async getVatCategories() {
    //list the system seeded vat categories (Standard rate, zero-eated ,exempt)
    const data = await this.request<VatCategoryResponse>("/vat-control/vat-categories", {
      method: "GET",
      auth: true,
    });

    // return data;
    return this.convertVat(data.data)

  }

  async listTenantVatCategories(){
  //Gets this tenant's VAT categories with their activae status
    const data = await this.request<ListTenantVatCategoriesResponse>("/vat-control/tenant-vat-categories", {
      method: "GET",
      auth: true,
    });
    return data.data
  }

  async setTenantVatCategories(body: UpdateTenantVatCategoryRequest) {
    //set which VAT categories this tenant uses (replaces the active set)
    const data = await this.request<UpdateTenantVatCategoryResponse>("/vat-control/tenant-vat-categories", {
      method: "PUT",
      auth: true,
      body: body,
    });
    return data.data
  }

  async updateLocationVAT(locationId:string,body: UpdateLocationVATCredentials) {
    //Updates the locations VAT rate and registration number
    const data = await this.request<UpdateLocationVATResponse>(`/vat-control/locations/${locationId}`, {
      method: "POST",
      auth: true,
      body: body,
    });
    return data.data
  }

  async listLocationsVatConfig() {
    //Gets the locations VAT rate and registration number
    const data = await this.request<VatControlConfigForLocationsListResponse>("/vat-control/locations", {
      method: "GET",
      auth: true,
    });
    return data.data
  }
  async getLocationVATHHistory(locationId:string) {
    //Gets the locations VAT rate and registration number
    const data = await this.request<LocationVATHistoryForSingleLocationResponse>(`/vat-control/locations/${locationId}/history`, {
      method: "GET",
      auth: true,
    });
    return data.data
  }

  async getIsicSections() {
    const data = await this.request<IsicSectionsResponse>("/vat-control/isic-sections", {
      method: "GET",
      auth: true,
    });

    // return data;
    return this.convertVat(data.data)

  }

  async getHsnSections() {
    const data = await this.request<HsnSectionsResponse>("/vat-control/hsn-sections", {
      method: "GET",
      auth: true,
    });
    return this.convertVat(data.data)
  } 
  

  async listExpenseCategories(params: ListExpenseCategoriesRequest) {
    const data = await this.request<ListExpenseCategoriesResponse>("/expense-categories", {
      method: "GET",
      auth: true,
      query: params,
    });
    return data.data
  }

  async getExpenseCategories(id: string) {
    const data = await this.request<SingleExpenseCategoriesResponse>(`/expense-categories/${id}`, {
      method: "GET",
      auth: true,
    });
    return data.data
  }

  async createExpenseCategories(body: CreateExpenseCategoriesRequest) {
    const data = await this.request<CreateExpenseCategoriesResponse>("/expense-categories", {
      method: "POST",
      auth: true,
      body: body,
    });
    return data.data
  }

  async editExpenseCategories(id: string, params: EditExpenseCategoriesRequest) {
    const data = await this.request<SingleExpenseCategoriesResponse>(`/expense-categories/${id}`, {
      method: "PUT",
      auth: true,
      body: params,
    });
    return data.data
  }

  async updateStatusExpenseCategories(id: string, body: UpdateStatusExpenseCategoriesRequest) {
    const data = await this.request<SingleExpenseCategoriesResponse>(`/expense-categories/${id}/status`, {
      method: "PUT",
      auth: true,
      body: body,
    });
    return data.data
  }

  async updateExpenseCategories(id: string, body: EditExpenseCategoriesRequest) {
    const data = await this.request<SingleExpenseCategoriesResponse>(`/expense-categories/${id}`, {
      method: "PUT",
      auth: true,
      body: body,
    });
    return data.data
  }
  async getCashFlowFieldFilters() {
    const data = await this.request<ExpenseCategoryFieldsResponse>("/cash-flow/filters", {
      method: "GET",
      auth: true,
    });
    return data.data
  }
  async getCashFlowStatement(query:any) {
    const data = await this.request<CashFlowStatementResponse>("/cash-flow", {
      method: "GET",
      auth: true,
      query: query,
    });
    return data
  }
async getFundsDisbursementFilters(): Promise<FundsDisbursementFiltersResponse> {
  const data = await this.request<FundsDisbursementFiltersResponse>(
    "/fund-disbursements/filters",
    {
      method: "GET",
      auth: true,
    }
  );

  return data;
}

async getFundsDisbursements(
  query: any
): Promise<FundsDisbursementResponse> {
  const data = await this.request<FundsDisbursementResponse>(
    "/fund-disbursements",
    {
      method: "GET",
      auth: true,
      query,
    }
  );

  return data;
}

async listBankAccounts(params: ListBankAccountsCredentials) {
  const data = await this.request<ListBankAccountRespsonse>("/bank-accounts", {
    method: "GET",
    auth: true,
    query: params
  });
  return data
}


async createBankAccount(params: CreateBankAccountCredentials) {
  const data = await this.request<GenericBankAccountResponse>("/bank-accounts", {
    method: "POST",
    auth: true,
    body: params,
  });
  return data

}

async editBankAccountStatus(id: string, params: EditBankAccountStatusCredentials) {
  const data = await this.request<GenericBankAccountResponse>(`/bank-accounts/${id}/status`, {
    method: "PUT",
    auth: true,
    body: params,
  });
  return data


}

async updateBankAccount(id: string, params: UpdateBankAccountCredentials) {
  const data = await this.request<GenericBankAccountResponse>(`/bank-accounts/${id}`, {
    method: "PUT",
    auth: true,
    body: params,
  });
  return data
}
async retreiveBankAccountById(id: string) {
  const data = await this.request<GenericBankAccountResponse>(`/bank-accounts/${id}`, {
    method: "GET",
    auth: true,
  });
  return data
}

async retreiveBankStatementList(id: string,q:any){

  const data = await this.request<BankStatementListResponse>(`/bank-accounts/${id}/statement`, {
    method: "GET",
    auth: true,
    query: q,
  });
  return data
}

async retreiveBankStatementFilter(id: string){
  const data = await this.request<BankStatementFilterResponse>(`/bank-accounts/statement/filters`, {
    method: "GET",
    auth: true,
  });
  return data
}

async retreiveAccountCashFlowFilters(){
  const data = await this.request<AccountCashFlowFilterResponse>(`/cash-flow/filters`, {
    method: "GET",
    auth: true,
  });
  return data
}

async retreiveAccountCashFlow(query:any){
  const data = await this.request<AccountCashFlowResponse>(`/cash-flow`, {
    method: "GET",
    auth: true,
    query: query,
  });
  return data

}

async listCashAccounts(params: ListCashAccountsCredentials) {
  const data = await this.request<ListCashAccountsResponse>("/cash-accounts", {
    method: "GET",
    auth: true,
    query: params
  });
  return data
}

async createCashAccount(params: CreateCashAccountCredentials) {
  const data = await this.request<SingleCashAccountResponse>("/cash-accounts", {
    method: "POST",
    auth: true,
    body: params,
  });
  return data
}
async editCashAccountStatus(id: string, params: ChangeCashAccountStatusCredentials) {
  const data = await this.request<SingleCashAccountResponse>(`/cash-accounts/${id}/status`, {
    method: "PUT",
    auth: true,
    body: params,
  });
  return data
}

async editCashAccount(id: string, params: EditCashAccountCredentials) {
  const data = await this.request<SingleCashAccountResponse>(`/cash-accounts/${id}`, {
    method: "PUT",
    auth: true,
    body: params,
  });
  return data
}


async getPettyCashAccountStatement(params: GetPettyCashAccountStatementCredentials) {
  const data = await this.request<AccountPettyCashStatementResponse>(`/petty-cash/statement`, {
    method: "GET",
    auth: true,
    query: params,
  });
  return data
}

async getPettyCashAccountFilters(){
  const data = await this.request<PettyCashHistoryFilterResponse>(`/petty-cash/payments/history/filters`, {
    method: "GET",
    auth: true,
  });
  return data
}

async getPettyCashAccountHistory(query:any){
  const data = await this.request<PettyCashHistoryResponse>(`/petty-cash/payments/history`, {
    method: "GET",
    auth: true,
    query: query,
  });
  return data
}

async createRunningCost(params: CreateRunningCostCredentials) {
  //submit should be set to true if the running cost should be created and false to create a draft
  const data = await this.request<SingleRunningCostResponse>("/running-costs", {
    method: "POST",
    auth: true,
    body: params,
  });
  return data
}

async reverseRunningCost(id:string,params: ReverseRunningCostCredentials) {
  //Reverse an approved cost; the money goes back to the paying account
  const data = await this.request<SingleRunningCostResponse>(`/running-costs/${id}/reverse`, {
    method: "POST",
    auth: true,
    body: params,
  });
  return data
}

  async rejectRunningCost(id:string,params: RejectRunningCostCredentials) {
    //Reject (reason required); nothing is paid
  const data = await this.request<SingleRunningCostResponse>(`/running-costs/${id}/reject`, {
    method: "POST",
    auth: true,
    body: params,
  });
  return data
}

async approveRunningCost(id:string) {
  //Approve and pay (not by the submitter,unless an administrator and the setting allows)
  const data = await this.request<SingleRunningCostResponse>(`/running-costs/${id}/approve`, {
    method: "POST",
    auth: true,
    // body: params,
  });
  return data
}


async submitRunningCost(id:string) {
  //Submit a rejected cost for approval or to submit a draft for approval
  const data = await this.request<SingleRunningCostResponse>(`/running-costs/${id}/submit`, {
    method: "POST",
    auth: true,
    // body: params,
  });
  return data
}

async editRejected_or_DraftRunningCost(id:string,params: CreateRunningCostCredentials) {
  //Edit a rejected running cost or draft
  const data = await this.request<SingleRunningCostResponse>(`/running-costs/${id}`, {
    method: "PUT",
    auth: true,
    body: params,
  });
  return data
}
 async deleteDraftRunningCost(id:string) {
  //Delete a draft running cost
  const data = await this.request<any>(`/running-costs/${id}`, {
    method: "DELETE",
    auth: true,
  });
  return data
}


async listRunningCosts(params: any) {
  const data = await this.request<ListRunningCostResponse>("/running-costs", {
    method: "GET",
    auth: true,
    query: params
  });
  return data
}

async getRunningCostFilters(){
  const data = await this.request<GetRunningCostFiltersResponse>(`/running-costs/filters`, {
    method: "GET",
    auth: true,
  });
  return data
}

async listPettyCashFunding(params: any) {
  const data = await this.request<ListPettyCashFundingResponse>("/petty-cash/fundings", {
    method: "GET",
    auth: true,
    query: params
  });
  return data

}

async getPettyCashFundingFilter(){
  const data = await this.request<PettyCashFundingFilterResponse>(`/petty-cash/fundings/filters`, {
    method: "GET",
    auth: true,
  });
  return data
}

async createPettyCashFunding(params: CreatePettyCashFunding) {
  const data = await this.request<SinglePettyCashFundingResponse>("/petty-cash/fundings", {
    method: "POST",
    auth: true,
    body: params,
  });
  return data
}

async getTenderableGeneralReport(params: GetTenderableGeneralReportCredentials) {
  const data = await this.request<GetTenderableGeneralReportResponse>(`/tenderable/general-report`, {
    method: "GET",
    auth: true,
    query: params,
  });
  return data
}

async getTenderablePayable(params: GetTenderablePayableCreedntials) {
  const data = await this.request<GetTenderablePayableResponse>(`/tenderable/payable`, {
    method: "GET",
    auth: true,
    query: params,
  });
  return data
}
  async getTenderableReceipt(params: GetTenderablePayableCreedntials) {
    const data = await this.request<GetTenderableReceiptsResponse>(`/tenderable/receipts`, {
      method: "GET",
      auth: true,
      query: params,
    });
    return data
  }

  async getTenderableWalletFunds(params: GetTenderableWalletFundsCredentials) {
    const data = await this.request<GetTenderableWalletFundsResponse>(`/tenderable/wallet-funds`, {
      method: "GET",
      auth: true,
      query: params,
    });
    return data
  }

  async getFundsDisbursementFiltersss(){
    const data = await this.request<FundsDisbursementFiltersResponse>(`/fund-disbursements/filters`, {
      method: "GET",
      auth: true,
    });
    return data
  }

  async listFundsDisbursements(params: any) {
    const data = await this.request<ListFundsDisbursementsResponse>("/fund-disbursements", {
      method: "GET",
      auth: true,
      query: params
    });
    return data
  }
  async getFundsDisbursement(id: string) {
    const data = await this.request<SingleFundsDisbursementResponse>(`/fund-disbursements/${id}`, {
      method: "GET",
      auth: true,
    });
    return data
  }

  async confirmFundsDisbursement(id: string, params: ConfirmFundsDisbursementRequest) {
    const data = await this.request<SingleFundsDisbursementResponse>(`/fund-disbursements/${id}/confirm`, {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }
  async rejectFundsDisbursement(id: string, params: RejectFundsDisbursementRequest) {
    const data = await this.request<SingleFundsDisbursementResponse>(`/fund-disbursements/${id}/reject`, {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }

  async sendFundsDisbursement(params: CreateFundsDisbursementRequest) {
    const data = await this.request<SingleFundsDisbursementResponse>("/fund-disbursements", {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }

  async getPettyCashHistoryFilter(){
    const data = await this.request<PettyCashHistoryFilterResponse>(`/petty-cash/payments/history/filters`, {
      method: "GET",
      auth: true,
    });
    return data
  }

  async getPettyCashHistory(params: any) {
    const data = await this.request<PettyCashHistoryResponse>("/petty-cash/payments/history", {
      method: "GET",
      auth: true,
      query: params
    });
    return data
  }

  async createPettyCashPayment(params: PettyCashPaymentsCredentials) {
    const data = await this.request<SinglePettyCashPaymentResponse>("/petty-cash/payments", {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }

  async dealerWalletWithdrawal(params: CreateWalletWithdrawalRequest) {
    //get the opt challend id from the otp api
    //authorized user id from tenant members api
    const data = await this.request<CreateWalletWithdrawalResponse>("/wallet-withdrawals", {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }

  async getPettyCashAllocationFilter(){
    const data = await this.request<PettyCashAllocationFilterResponse>(`/petty-cash/allocations/filters`, {
      method: "GET",
      auth: true,
    });
    return data
  }
  async listPettyCashAllocation(params: any) {

    const data = await this.request<ListPettyCashAllocationResponse>("/petty-cash/allocations", {
      method: "GET",
      auth: true,
      query: params
    });
    return data
  }

  async acceptPettyCashAllocation(id: string) {
    const data = await this.request<AcceptPettyCashAllocationResponse>(`/petty-cash/allocations/${id}/accept`, {
      method: "POST",
      auth: true,
      // body: params,
    });
    return data
  }
  async rejectPettyCashAllocation(id: string, params: RejectPettyCashAllocationRequest) {
    const data = await this.request<RejectPettyCashAllocationResponse>(`/petty-cash/allocations/${id}/reject`, {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }

  async createPettyCashAllocation(params: CreatePettyCashAllocationCredentials) {
    const data = await this.request<CreatePettyCashAllocationResponse>("/petty-cash/allocations", {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }
  

  async voidAccountReceipt(id: string,reason:string) {
    //Void a wallet/depost funding or other-income receipt(sales and invoice payments are voided in their own modules)
    const data = await this.request<VoidAccountReceiptResponse>(`/receipts/${id}/void`, {
      method: "POST",
      auth: true,
      body: {reason},
    });
    return data
  }

  async declineAccountReceipt(id: string,reason:string) {
    //Decline :nothin is posted (a wallet funding is never credited) note required
    const data = await this.request<DeclineAccountReceiptResponse>(`/receipts/${id}/decline`, {
      method: "POST",
      auth: true,
      body: {note: reason},
    });
    return data
  }

  async approveAccountReceipt(id: string) {
    //Approve a POS/transfer/cheque receip the bank is credited and a wallet funding completed
    const data = await this.request<ApprovedAccountReceiptResponse>(`/receipts/${id}/approve`, {
      method: "POST",
      auth: true,
    });
    return data
  } 

  async getAccountReceipt(id: string) {
    const data = await this.request<SingleAccountReceiptResponse>(`/receipts/${id}`, {
      method: "GET",
      auth: true,
    });
    return data
  }

  async getConfirmationStats(locationID: string){
    
    const data = await this.request<ConfirmationStats>(`/receipts/confirmation-stats`, {
      method: "GET",
      auth: true,
      query: {locationId: locationID},
    });
    return data
  }

  async fetchReceiptPdf(id: string) {
    return this.requestBlob(`api/v1/account/receipts/${id}/receipt.pdf`, "application/pdf");
  }

  async listAccountReceipts(params: any) {
    //receipts(cashiers only see thiers);the confairmation queue is confimationStatus="PENDING"and channel=POS,FUND_TRANSFER,CHEQUE
    const data = await this.request<ListAccountReceiptResponse>("/receipts", {
      method: "GET",
      auth: true,
      query: params
    });
    return data
  }


  async listAccountReceiptFilter(){
    const data = await this.request<ListAccountReceiptFilterResponse>(`/receipts/filters`, {
      method: "GET",
      auth: true,
    });
    return data
  }

  async publishExchangeRate(params: PublishExchangeRatesCredentials) {
    //publish rates for some or all tracked currencies
    const data = await this.request<PublishExchangeRatesResponse>(`/exchange-rates/publish`, {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
    }

  async listExchangeRates() {
    //latest buy/sell rate per tracked currency, with the movesince the previous rate
    const data = await this.request<ListExchangeRatesResponse>("/exchange-rates", {
      method: "GET",
      auth: true,
      // query: params
    });
    return data
  }

  async getExchangeRateHistory(params: any) {
    //get exchange rate history
    const data = await this.request<GetExchangeRateHistoryResponse>("/exchange-rates/history", {
      method: "GET",
      auth: true,
      query: params
    });
    return data
  }

  async getExchangeRateHistoryFilter(){
    const data = await this.request<ExchangeRateHistoryFilterResponse>(`/exchange-rates/history/filters`, {
      method: "GET",
      auth: true,
    });
    return data
  }
  async createCashLodgement(params: CreateCashLodgement) {
    //record a lodgement:the cash leaves the till now (banked+retained =takings)
    const data = await this.request<CreateCashLodgementResponse>("/cash-lodgements", {
      method: "POST",
      auth: true,
      body: params,
    });
    return data
  }
  async rejectCashLodgement(id: string,reason:string) {
    //the bank never received it:flagged to management (the cash is not put back)
    const data = await this.request<RejectCashLodgmentResponse>(`/cash-lodgements/${id}/reject`, {
      method: "POST",
      auth: true,
      body: {reason},
    });
    return data
  }
  async confirmCashLodgement(id: string) {
    //Confirm the bank has received it:credits the bank account
    const data = await this.request<ConfirmCashLodgmentResponse>(`/cash-lodgements/${id}/confirm`, {
      method: "POST",
      auth: true,
    });
    return data
  }

  async retrieveCashLodgement(id: string) {
    //get the details of a cash lodgement
    const data = await this.request<RetrieveCashLodgmentResponse>(`/cash-lodgements/${id}`, {
      method: "GET",
      auth: true,
    });
  }
  async listCashLodgements(params: any) {
    //list cash lodgements
    const data = await this.request<CashLodgementListResponse>(`/cash-lodgements`, {
      method: "GET",
      auth: true,
      query: params
    });
    return data
  }
  async listCashLodgementFilters(){
    //get the filters for cash lodgements
    const data = await this.request<CashLodgementListFiltersResponse>(`/cash-lodgements/filters`, {
      method: "GET",
      auth: true,
    });
    return data
  }

  /** GET /account/wallet-fundings — dealer wallet and special-customer deposit fundings. */
  async listWalletFundings(params: any) {
    return this.request<any>("/wallet-fundings", { method: "GET", auth: true, query: params });
  }

  /**
   * POST /account/wallet-fundings — fund a dealer's wallet (WALLET) or a special
   * customer's deposit (DEPOSIT). Cash is credited at once; POS, transfer and
   * cheque wait for approval on the POS/Fund Transfer Confirmation screen.
   */
  async createWalletFunding(body: {
    customerId: string; balanceType: "WALLET" | "DEPOSIT"; channel: "CASH" | "POS" | "FUND_TRANSFER" | "CHEQUE";
    amount: number; locationId?: string; cashAccountId?: string; receivingBankAccountId?: string;
    terminalRef?: string; payerReference?: string;
  }) {
    return this.request<any>("/wallet-fundings", { method: "POST", auth: true, body });
  }

  /** GET /account/wallet-withdrawals — withdrawals with their audit status. */
  async listWalletWithdrawals(params: any) {
    return this.request<any>("/wallet-withdrawals", { method: "GET", auth: true, query: params });
  }

  /** PUT /account/wallet-withdrawals/{id}/audit-status — UNDER_REVIEW flags it, COMPLETED clears the flag. */
  async setWithdrawalAuditStatus(id: string, auditStatus: "UNDER_REVIEW" | "COMPLETED") {
    return this.request<any>(`/wallet-withdrawals/${id}/audit-status`, { method: "PUT", auth: true, body: { auditStatus } });
  }

  /** POST /account/wallet-withdrawals/{id}/reverse — put the money back on the balance. */
  async reverseWalletWithdrawal(id: string, reason: string) {
    return this.request<any>(`/wallet-withdrawals/${id}/reverse`, { method: "POST", auth: true, body: { reason } });
  }

  /** GET /account/expense-categories/lookup — picker options. */
  async lookupExpenseCategories(q?: string) {
    return this.request<any>("/expense-categories/lookup", { method: "GET", auth: true, query: { q: q || undefined } });
  }
}
