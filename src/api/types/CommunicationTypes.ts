// communication type

import { Paged } from "../config";


export interface SetRateCredentials {
  stockItemId: string;
  beneficiaryType: "CORRESPONDENT" | "DEALER";
  rateType: "PERCENTAGE" | "PER_UNIT";
  rate: number;
  referencePrice: number;
  effectiveFrom: string;
  status: "ACTIVE" | "INACTIVE";
  note: string;
}
interface RateResponseData {
  id: string;
  beneficiaryType: string;
  rateType: string;
  rate: number;
  referencePrice: number;
  effectiveFrom: string;
  effectiveTo: string;
  note: string;
  setBy: {
    id: string;
    name: string;
    email: string;
  },
  createdAt: string;
}

interface SingleRateResponse {
  data: RateResponseData;
}
export interface SetRateResponse extends SingleRateResponse {

}

export interface EditRateCredentials{
  rateType: "PERCENTAGE" | "PER_UNIT";
  rate: number;
  status: "ACTIVE" | "INACTIVE";
  effectiveFrom: string;
  note: string;
}

export interface EditRateResponse extends SingleRateResponse {

}


export interface SetBulkRatesCredentials {
  beneficiaryType: "CORRESPONDENT" | "DEALER";
  effectiveFrom: string;
  rows: 
    {
      stockItemId: string;
      rateType: "PERCENTAGE" | "PER_UNIT";
      rate: number;
      status: "ACTIVE" | "INACTIVE";
    }[]
  
}

export interface SetBulkRatesResponse{
    

  data: {
    created: number;
    skipped: 
      {
        row: number;
        reason: string;
      }[]
  }

}

export interface GetSingleRateHistoryCredentials{
    stockItemId: string;
    beneficiaryType: "CORRESPONDENT" | "DEALER";//defaults to dealer
}

export interface GetSingleRateHistoryResponse extends SingleRateResponse {

}


export interface ListRatesCredentials {
    beneficiaryType: "CORRESPONDENT" | "DEALER";//defaults to dealer
    rateType?: "PERCENTAGE" | "PER_UNIT";
    
    q?: string;
    status?: "ACTIVE" | "INACTIVE";
    includeUnrated?: boolean;//defaults to true
    page?: number;
    pageSize?: number;
  }

export interface ListRatesResponse  {
    data: Paged<      {
        stockItem: {
          
          id: string;
          code: string;
          name: string;
        
        },
        code: string;
        product: string;
        group: string;
        unit: string;
        sellingPrice: number;
        rateType: string;
        rate: number;
        effectiveFrom: string;
        // effectiveTo: string;
        status: string;
        nextChange: {
          effectiveFrom: string;
          rateType: string;
          rate: number;
          status: string;
        }
      }>;
}


  /** Allocation Runs typoes */

export interface ListAllocationRunsCredentials {
    beneficiaryType: "CORRESPONDENT" | "DEALER";//defaults to dealer    
    page?: number;
    pageSize?: number;
  }
export interface ListAllocationRunsResponse {
  data: Paged<{
    id: string;
    ref: string;
    period: string;
    beneficiaryType: string;
    beneficiaries: number;
    total: number;
    paid: number;
    outstanding: number;
    status: string;
    runOn: string;
    runBy: {
      id: string;
      name: string;
      email: string;
    };
    approvedBy: {
      id: string;
      name: string;
      email: string;
    };
  }>;
}



export interface CreateAllocationRunCredentials {
    beneficiaryType: "CORRESPONDENT" | "DEALER";//defaults to dealer    
   periodMonth:string;
   locationId?:string|null;
   /** Admin/testing: calculate before the month has closed. */
   allowOpenPeriod?:boolean;
}



export interface CreateAllocationRunResponse {
  data: {
    header: {
      id: string;
      ref: string;
      period: string;
      beneficiaryType: string;
      status: string;
      beneficiaries: number;
      units: number;
      commissionPayable: number;
      topEarner: {
        name: string;
        amount: number;
      };
      ineligible: {
        lines: number;
        products: string[];
      };
      pendingConfirmation: {
        lines: number;
        value: number;
      };
    };
    beneficiaries: {
      beneficiary: {
        id: string;
        code: string;
        name: string;
        type: string;
      };
      region: string;
      products: number;
      units: number;
      commission: number;
      sharePct: number;
      carriedIn: number;
      carriedOut: number;
      paid: number;
      outstanding: number;
    }[];
    lines: {
      beneficiary: {
        id: string;
        code: string;
        name: string;
        type: string;
      };
      itemCode: string;
      product: string;
      qtySold: number;
      qtyReturned: number;
      netQty: number;
      rateType: string;
      unitRate: number;
      commission: number;
      eligible: string;
      lateFromPeriod: string;
    }[];
  };


}


export interface CreateAllocationRunPaymentCredentials{
  
  runId: string;
  beneficiaryId: string;
  amount: number;
  method: "BANK" | "CASH" | "WALLET";
  bankAccountId?: string;
  cashAccountId?: string;
  paidVia: string;
  note: string;

}
interface AllocationRunPayment{
  
    id: string;
    ref: string;
    runRef: string;
    beneficiary: {
      id: string;
      code: string;
      name: string;
      type: string;
    };
    amount: number;
    method: string;
    paidVia: string;
    paidAt: string;
    paidBy: {
      id: string;
      name: string;
      email: string;
    };
    status: string;
    note: string;
  
}
export interface CreateAllocationRunPaymentResponse {
  data: AllocationRunPayment;
}




export interface ListAllocationRunPaymentsCredentials {
    beneficiaryType?: "CORRESPONDENT" | "DEALER"
    runId?: string;
    beneficiaryId?: string;
    page?: number;
    size?: number;
  }

export interface ListAllocationRunPaymentsResponse{
  data:Paged<AllocationRunPayment>;
}


export interface PayAll_AllocationRunPaymentCredentials{
  method: "CASH" | "WALLET" | "BANK";
  bankAccountId?: string;
  cashAccountId?: string;
}

export interface PayAll_AllocationRunPaymentResponse{
  data: AllocationRunPayment[];
}

export interface GetCorrespondentsReportsCredentials{
  locationId: string;
  from:string;
  to:string;
  correspondentId: string;
  view:string;//rep or customer...default to rep
}



export interface GetCorrespondentsReportResponse {
  data: {
    view: "rep" | "customer";
    reps: CorrespondentRep[] | null;
    customers: CorrespondentCustomer[] | null;
    stats: {
      reps: number;
      customersServed: number;
      newCustomers: number;
      revenue: number;
      topRep: {
        revenue: number;
      };
    };
  };
}

export interface CorrespondentRep {
  rep: string;
  repCode: string;
  region: string;
  status: string;
  customers: number;
  newCustomers: number;
  transactions: number;
  units: number;
  revenue: number;
  sharePct: number;
  pendingConfirmationValue: number;
}

export interface CorrespondentCustomer {
  rep: string;
  repCode: string;
  customer: string;
  customerCode: string;
  newCustomer: boolean;
  transactions: number;
  units: number;
  revenue: number;
  pendingConfirmationValue: number;
}


// GET /communication/reports/commissions takes only these filters.
export interface GetCommissionsReportCredentials{
  from:string;
  to:string;
  beneficiaryType?: "DEALER" | "CORRESPONDENT"; // server default: CORRESPONDENT
  beneficiaryId?: string;//THE ID OF THE CORRESPONDENT OR DEALER
  status?: string;
  page?: number;
  size?: number;
}


export interface GetCommissionsReportResponse {
  data: {
    items: CommissionReportItem[];
    page: number;
    size: number;
    totalItems: number;
    totalPages: number;
    totalIsEstimate: boolean;
    facets: Record<string, {
      value: string;
      label: string;
      count: number;
    }[]>;
    summary: Record<string, unknown>;
    meta: {
      appliedFilters: Record<string, string>;
      ignoredQualifiers: string[];
      suggestions: string[];
      matches: Record<string, {
        field: string;
        snippet: string;
      }[]>;
    };
  };
}

export interface CommissionReportItem {
  agent: string;
  code: string;
  region: string;
  period: string;
  sales: number;
  earned: number;
  paid: number;
  outstanding: number;
  status: string;
}

/** GET /communication/reports/accrued */
export interface GetAccruedReportCredentials {
  beneficiaryType?: "CORRESPONDENT" | "DEALER";
  periodMonth?: string; // YYYY-MM
  locationId?: string;
}

export interface AccruedLine {
  itemCode: string;
  product: string;
  qtySold: number;
  qtyReturned: number;
  netQty: number;
  salesValue: number;
  rateType: string | null;
  unitRate: number | null;
  commission: number;
  eligible: string;
}

export interface AccruedBeneficiary {
  beneficiary: { id: string; code?: string; name: string; type?: string };
  region: string | null;
  commission: number;
  lines: AccruedLine[];
}

export interface GetAccruedReportResponse {
  data: {
    periodMonth: string;
    beneficiaryType: string;
    periodClosed: boolean;
    totalAccrued: number;
    beneficiaries: AccruedBeneficiary[];
  };
}
