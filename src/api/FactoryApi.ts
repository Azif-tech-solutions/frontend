//Factory.ts
import { BaseApi } from "./config.ts";
import { CreateCategoryCredentials, CreateCategoryResponse, ListCategoryResponse } from "./types/FactoryTypes.ts";
import {CreateManufacturerCredentials,CreateManufacturerResponse,ListManufacturerResponse,CreateUnitCredentials,CreateUnitResponse,ListUnitResponse} from "./types/FactoryTypes.ts";
import { CreateFactoryCredentials, CreateFactoryResponse,ListFactoryResponse,CreateSupplierCredentials,CreateSupplierResponse,ListSupplierResponse,CreateRecipeCredentials } from "./types/FactoryTypes.ts";
import {ListRecipesCredentrials,ListRecipesResponse } from "./types/FactoryTypes.ts";
import {ListProductionRunCredentials,ListProductionRunResponse,ProductionCostCalculationDetails} from "./types/FactoryTypes.ts";
import { CreateRecipeResponse } from "./types/FactoryTypes.ts";
import { CreateProductionCostCalculatorCredentials,CreateProductionCostCalculatorResponse,ListProductionTotalCostCredetials,ListProductionTotalCostResponse } from "./types/FactoryTypes.ts";
import { CreateSpecialClientCredentials,CreateSpecialClientResponse,CreateSpecialProductionRunCredentials,CreateSpecialProductionRunResponse } from "./types/FactoryTypes.ts";
import { ListSpecialProductionRunResponse,UpdateSpecialProdctionRunStatusCredentials,UpdateSpecialProdctionRunStatusResponse,ListSpecialProductionRunsCredentials } from "./types/FactoryTypes.ts";
import { TradeOfferRespondResponse,ListTradeOfferResponse,TradeOfferRespondCredentials,ListTradeOfferCredentials } from "./types/FactoryTypes.ts";
import { CreateTradeOfferCredentials,CreateTradeOfferResponse } from "./types/FactoryTypes.ts";
// import { Paged } from "../config";
/** Factory-related endpoints. Only the endpoint-specific logic lives here. */
export default class FactoryApi extends BaseApi {
  constructor() {
    
    super({ resource: "factory" });
  }

     toStoreFactory(f:any) {
        return {
            ...f,
            id: f.id ?? f.code,
            createdAt: f.createdAt ?? null,
        };
    }
    toStoreCategory(f:CreateCategoryCredentials) {
        return {
            ...f,
            id: f.id,
            createdAt: Date.now(),
        };
    }

    toStoreSupplier(s: any) {
  return {
    id: s.id ?? s.supplierCode,
    name: s.companyName,
    code: s.supplierCode,
    contact: s.contactPerson ?? '',
    email: s.contactEmail,
    phone: s.phone,
    // Archiving sets the server status to INACTIVE (ARCHIVED accepted too); restoring sets ACTIVE.
    status: !s.status || String(s.status).toUpperCase() === 'ACTIVE' ? 'Active' : 'Archived',
    createdAt: s.createdAt ?? null,
    // address and supplies are not held by the backend; they stay local.
  }}

   toStoreManufacturer(m: CreateManufacturerCredentials) {
  return {
    id: m.id ?? m.manufacturerCode, // the API may not return an id, so the code doubles as one
    name: m.name,
    contact: (m as any).contactPerson ?? '',
    code: m.manufacturerCode,
    email: m.contactEmail,
    country:m.country,
    phone: m.phone,
    produces:m.produces,
    status: m.status,
    createdAt: (m as any).createdAt ?? null,
  }
  }

  toStoreUnit(m: CreateUnitCredentials) {
    console.log(m)
  return {
    id: m.id ?? m.unitCode, 
    name: m.unitName,
    
    code: m.unitCode,
    symbol: m.symbol,
    createdAt: Date.now(),
    
    
  }
  }


  /** POST <backend>/v1/auth/login */
  async createFactory(credentials: CreateFactoryCredentials) {
    const data = await this.request<CreateFactoryResponse>("setup/factories", {
      method: "POST",
      body: credentials,
      auth: true,
    });
    // // console.log(`THis is the accessToken: ${data.data.accessToken}`)
    // // console.log(`THis is the refreshToken: ${data.data.refreshToken}`)
    
    // this.storeTokens(data.data.accessToken, data.data.refreshToken);
    // // console.log(data)
    return data;

  }

  async listFactories() {
    const data = await this.request<ListFactoryResponse>("setup/factories", {
      method: "GET",
      auth: true,
    });
    return data;
  }

  async updateFactory(id: string, credentials: CreateFactoryCredentials) {
    const data = await this.request<CreateFactoryResponse>(`setup/factories/${id}`, {
      method: "PUT",
      auth: true,
      body: credentials,
    });
    return data;
  }

  /** PUT setup/factories/{id}/status — ACTIVE, PENDING or SUSPENDED. */
  async changeFactoryStatus(id: string, status: "ACTIVE" | "PENDING" | "SUSPENDED") {
    const data = await this.request<CreateFactoryResponse>(`setup/factories/${id}/status`, {
      method: "PUT",
      auth: true,
      body: { status },
    });
    return data;
  }

  async createSupplier(credentials: CreateSupplierCredentials) {
    const data = await this.request<CreateSupplierResponse>("setup/suppliers", {
      method: "POST",
      body: credentials,
      auth: true,
    });
    return data;
  }
  /** PUT /factory/setup/suppliers/{id} — companyName and contactEmail are required. */
  async updateSupplier(id: string, body: { companyName: string; contactEmail: string; contactPerson?: string | null; phone?: string | null }) {
    return this.request<any>(`setup/suppliers/${id}`, { method: "PUT", body, auth: true });
  }

  /** POST /factory/setup/suppliers/{id}/archive — hides it from new deliveries; history is kept. */
  async archiveSupplier(id: string, reason?: string) {
    return this.request<any>(`setup/suppliers/${id}/archive`, { method: "POST", body: { reason: reason || null }, auth: true });
  }

  /** POST /factory/setup/suppliers/{id}/restore */
  async restoreSupplier(id: string, reason?: string) {
    return this.request<any>(`setup/suppliers/${id}/restore`, { method: "POST", body: { reason: reason || null }, auth: true });
  }

  async listSuppliers() {
    const data = await this.request<ListSupplierResponse>("setup/suppliers", {
      method: "GET",
      auth: true,
    });
    return data;
  }

  

  
 

 async createManufacturer(credentials: CreateManufacturerCredentials) {
    const data = await this.request<CreateManufacturerResponse>("setup/manufacturers", {
      method: "POST",
      body: credentials,
      auth: true,
    });
    return data;
  }
  
  /** PUT /factory/setup/manufacturers/{id} — name is required; the rest may be null. */
  async updateManufacturer(id: string, body: { name: string; country?: string | null; contactPerson?: string | null; contactEmail?: string | null; phone?: string | null; produces?: string | null }) {
    return this.request<any>(`setup/manufacturers/${id}`, { method: "PUT", body, auth: true });
  }

  async listManufacturers() {
    const data = await this.request<ListManufacturerResponse>("setup/manufacturers", {
      method: "GET",
      auth: true,
    });
    return data;
  }

  async createUnit(credentials: CreateUnitCredentials) {
    const data = await this.request<CreateUnitResponse>("setup/units", {
      method: "POST",
      body: credentials,
      auth: true,
    });
    return data;
  }
  async listUnits() {
    const data = await this.request<ListUnitResponse>("setup/units", {
      method: "GET",
      auth: true,
    });
    return data;
  }
  async createCategory(credentials: CreateCategoryCredentials) {
    const data = await this.request<CreateCategoryResponse>("setup/categories", {
      method: "POST",
      body: credentials,
      auth: true,
    });
    return data;
  }
  async listCategories() {
    const data = await this.request<ListCategoryResponse>("setup/categories", {
      method: "GET",
      auth: true,
    });
    return data;
  }
  // add CreateRecipeResponse to the existing InventoryTypes import
async createRecipe(d: CreateRecipeCredentials) {
  const data = await this.request<CreateRecipeResponse>("/recipes", {
    method: "POST",
    auth: true,
    body: d,
  });
  return data;
}

async listRecipes(credentials: ListRecipesCredentrials) {
  const data = await this.request<ListRecipesResponse>("/recipes", {
    method: "GET",
    auth: true,
    query: credentials,
  });
  return data;
}

async createSpecialClient(credentials: CreateSpecialClientCredentials) {
  const data = await this.request<CreateSpecialClientResponse>("/special-production/clients", {
    method: "POST",
    auth: true,
    body: credentials,
  });
  return data;
}

async createSpecialProductionRun(credentials: CreateSpecialProductionRunCredentials) {
  const data = await this.request<CreateSpecialProductionRunResponse>("/special-production/runs", {
    method: "POST",
    auth: true,
    body: credentials,
  });
  return data;
}

async updateSpecialProductionRunStatus(id: string, credentials: UpdateSpecialProdctionRunStatusCredentials) {
  const data = await this.request<UpdateSpecialProdctionRunStatusResponse>(`/special-production/runs/${id}/status`, {
    method: "PUT",
    auth: true,
    body: credentials,
  });
  return data;

}

async listSpecialProductionRuns(query: ListSpecialProductionRunsCredentials) {
  const data = await this.request<ListSpecialProductionRunResponse>("/special-production/runs", {
    method: "GET",
    auth: true,
    query: query,
  });
  return data;
}

async createProductionCostCalculator(credentials: CreateProductionCostCalculatorCredentials) {
  const data = await this.request<CreateProductionCostCalculatorResponse>("/production/cost-calculator", {
    method: "POST",
    auth: true,
    body: credentials,
  });
  return data;
}
async listProductionCostRuns(query: ListProductionRunCredentials) {
  const data = await this.request<ListProductionRunResponse>("/production/runs", {
    method: "GET",
    auth: true,
    query: query,
  });
  return data;
}
async rejectProductionCostCalculation(id: string,rejectionReason:string) {
  //does not really matter what it returns as far as it retunrs 200 code
  const data = await this.request<any>(`/production/cost-calculator/${id}/reject`, {
    method: "POST",
    auth: true,
    body: {rejectionReason},
  });
  return data;
}
async approveProductionCostCalculation(id: string) {
  //does not really matter what it returns as far as it retunrs 200 code
  const data = await this.request<any>(`/production/cost-calculator/${id}/approve`, {
    method: "POST",
    auth: true,
  });
  return data;
}

async getProductionCostCalculationRunDetail(id: string) {
  const data = await this.request<ProductionCostCalculationDetails>(`/production/cost-calculator/${id}`, {
    method: "GET",
    auth: true,
  });
  return data;
}

async commitProductionCostCalculation(id: string) {
  //only run after approval
  //does not really matter what it returns as far as it retunrs 200 code
  const data = await this.request<any>(`/production/runs`, {
    method: "POST",
    auth: true,
    body: {"productionCostingId":id},
  });
  return data;
}
async listProductionTotalCost(query: ListProductionTotalCostCredetials) {
  // The backend wants recipeIds repeated: ?recipeIds=a&recipeIds=b
  const params = new URLSearchParams();
  query.recipeIds.forEach((id) => params.append("recipeIds", id));

  const data = await this.request<ListProductionTotalCostResponse>(
    `/production/total-cost?${params.toString()}`,
    {
      method: "GET",
      auth: true,
    }
  );
  return data;
}

async createTradeOffer(d: CreateTradeOfferCredentials) {
    const data = await this.request<CreateTradeOfferResponse>("/trades/offer", {
      method: "POST",
      auth: true,
      body: d,
    });
    return data;
  }

  async tradeOfferResponse(id: string,body:TradeOfferRespondCredentials) {
    const data = await this.request<TradeOfferRespondResponse>(`/trades/${id}/respond`, {
      method: "POST",
      auth: true,
      body,
    });
    return data;
  }

  async listTradeOffers(d:ListTradeOfferCredentials) {
    const data = await this.request<ListTradeOfferResponse>("/trades", {
      method: "GET",
      auth: true,
      query: d,
    });
    return data;
  }
}