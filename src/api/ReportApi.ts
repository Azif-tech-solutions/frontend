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

    /**
     * GET /reports/sales/analytics — sales grouped by one or two dimensions.
     * groupBy: LOCATION | PRODUCT | CATEGORY | CUSTOMER | CUSTOMER_TYPE | CASHIER | CHANNEL | CORRESPONDENT
     * interval: NONE | DAY | WEEK | MONTH; compare: NONE | PRIOR_PERIOD | SAME_PERIOD_LAST_YEAR.
     * Lists are sent comma-separated (groupBy=CASHIER,LOCATION).
     */
    async getSalesAnalytics(q: {
      from?: string; to?: string; groupBy: string[]; interval?: string;
      locationIds?: string[]; customerTypes?: string[]; top?: number; compare?: string;
    }) {
      const query: Record<string, unknown> = { ...q, groupBy: q.groupBy.join(",") };
      if (q.locationIds?.length) query.locationIds = q.locationIds.join(","); else delete query.locationIds;
      if (q.customerTypes?.length) query.customerTypes = q.customerTypes.join(","); else delete query.customerTypes;
      return this.request<any>("/sales/analytics", { method: "GET", auth: true, query });
    }
}
