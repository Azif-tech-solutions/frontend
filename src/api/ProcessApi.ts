//processapi
import {BaseApi} from "./config.ts";
import { ListCommisionsGuideRulesandRatesResponse } from "./types/ProcessTypes.ts";
import { Create_UpdateCommisionsGuideRulesandRatesCredentials } from "./types/ProcessTypes.ts";
import { Create_UpdateCommisionsGuideRulesandRatesResponse } from "./types/ProcessTypes.ts";
export default class ProcessApi extends BaseApi {
  constructor() {
    // Sets the route to <backend>/v1/process; everything else uses the defaults.
    super({ resource: "process" });
  }
  async listCommisionsGuideRulesandRates() {
    const data = await this.request<ListCommisionsGuideRulesandRatesResponse>("/commissions/guide", {
      method: "GET",
      auth: true,
      
    });
    return data;
  }
  async create_UpdateCommisionsGuideRulesandRates(body: Create_UpdateCommisionsGuideRulesandRatesCredentials) {
    const data = await this.request<Create_UpdateCommisionsGuideRulesandRatesResponse>("/commissions/guide", {
      method: "POST",
      auth: true,
      body: body,
    });
    return data;
  }

}


