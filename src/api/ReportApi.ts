import { BaseApi } from "./config";
import { GetReportSCICredentials, GetReportSCIResponse } from "./types/ReportTypes";
import { CustomerHistoryReportsRequest, CustomerHistoryReportsResponse } from "./types/ReportsTypes";
import {GetOutSourceStockReportCredentials, GetOutSourceStockReportResponse} from "./types/ReportTypes";
export default class ReportApi extends BaseApi {
  constructor() {
    
    super({ resource: "reports" });
  }

    /** GET <backend>/v1/reports/sci-credentials */
    async getReportSCICredentials(credentials: GetReportSCICredentials) {
      const data = await this.request<GetReportSCIResponse>("sci", {
        method: "GET",
        auth: true,
        query: credentials
      });
      return data;
    }
  async getCustomerHistoryReports(id: string, request: CustomerHistoryReportsRequest) {
    //a customers history omit "from" for lifetime and "to" defaults to today
    return this.request<CustomerHistoryReportsResponse>(`/customers/${id}/history`, {
      method: "GET",
      auth: true,
      query: request,
    });
    }
    /** GET <backend>/v1/reports/out-source-stock */
    async getOutSourceStockReport(credentials: GetOutSourceStockReportCredentials) {
      const data = await this.request<GetOutSourceStockReportResponse>("/outsource-stock", {
        method: "GET",
        auth: true,
        query: credentials
      });
      return data;
    }
}