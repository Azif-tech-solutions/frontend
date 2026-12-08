import { data } from "react-router-dom";
import { Paged } from "../config";



type ENTITY_TYPE = "STOCK_ITEM";
type FIELD="NAME" | "BRAND" ;
export interface DataQualityRunResponse {
  data: {
    flagsRaised: number;
  };
}
interface DataQuality{
    id: string;
    ref: string;
    entityType: ENTITY_TYPE;
    entityCode: string;
    field: FIELD;
    currentValue: string;
    suggestedValue: string;
    kind: string;
    flaggedBy: string;
    flaggedOn: string;
    status: string;
    appliedValue: string | null;
    recordsAffected: number | null;
    documentsKeepingOriginal: number | null;
}
export interface ListDataQualityFlagsCredentials{
    entityType: ENTITY_TYPE;
    status: "OPEN" | "CLOSED";
    page: number;
    size: number;
}
export interface ListDataQualityRunsResponse {
  data: Paged<DataQuality>;
}

export interface RaiseDataQualityFlagCredentials {
    entityType: ENTITY_TYPE;
    entityId: string;
    field: FIELD;
    suggestedValue: string;
}

interface SingleDataQualityResponse {
    data: DataQuality;
}
export interface RaiseDataQualityFlagResponse extends SingleDataQualityResponse {
    
}

export interface DismissDataQualityFlagCredentials {
    // id: string;
    reason: string;
    ignoreToken:boolean;//should be true as default
}

export interface DismissDataQualityFlagResponse extends SingleDataQualityResponse {
    
}

export interface ApplyDataQualityFlagCredentials {
   value: string;
}
export interface ApplyDataQualityFlagResponse extends SingleDataQualityResponse {
    
}



/* RECycleBin */
interface RecycleBinItem{
    stockItem: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    status: string;
    action: string;
    at: string;
  
}
export interface UpdateSuspenededItemReviewDataInRecycleBinResponse {
  data: RecycleBinItem;
}

export interface ListSuspendedItemsInRecycleBinCredentials {
    q?:string;
  page: number;
  size: number;
}

export interface ListSuspendedItemsInRecycleBinResponse {
  data: Paged<{
    stockItem: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    stockHeld: number;
    unitCost: number;
    valueHeld: number;
    reason: string;
    suspendedOn: string;
    reviewOn: string;
  }>;
}

export interface SuspendProductFromSaleCredentials{
  stockItemId: string;
  reason: string;
  reviewOn: string;
}
export interface SuspendProductFromSaleResponse  {
     data:RecycleBinItem
}

// export interface ResumeProductFromSaleCredentials{
//   stockItemId: string;
// }
export interface ResumeProductFromSaleResponse  {
     data:RecycleBinItem
}

export interface RepriceandResumeProductFromSaleCredentials{
  retailPrice: string;
  dealerPrice: string;
  effectiveFrom: string;
}

export interface RepriceandResumeProductFromSaleResponse  {
     data:RecycleBinItem
}

export interface ListDeletedProductsCredentials{
    page: number;
    size: number;
    q:string
}

export interface ListDeletedProductsResponse {
  data: Paged<{
    stockItem: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    quantityHeld: number;
    unitCost: number;
    valueHeld: number;
    reason: string;
    deletedBy: {
      id: string;
      name: string;
      email: string;
    };
    deletedOn: string;
    heldUntil: string;
    purgeEligible: boolean;
  }>;
}

export interface DeleteProductRecycleBinCredentials{
  stockItemId: string;
  reason: string;
}

export interface DeleteProductRecycleBinResponse  {
     data:RecycleBinItem
}




export interface RestoreProductRecycleBinResponse  {
     data:RecycleBinItem
}

export interface PurgeProductRecycleBinCredentials{

  "confirmCode": "string",
  "writeOffConfirmed": true,
  "reason": "string"
}

export interface PurgeProductRecycleBinResponse  {
     data:RecycleBinItem
}



export interface GetWaybillHistoryCredentials{
  invoice?:string; //INV-22
  customerId?:string;
  driverId?: string;
  locationId?:string;
  status?:string;
  from?:string;//date
  to?:string;//date
  page?: number;
  size?: number;
}

export interface GetWaybillHistoryResponse {
  data: {
    invoice: {
      invoice: {
        number: string;
        saleRef: string;
        date: string;
        sale: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
        customer: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
      };
      stats: {
        quantityInvoiced: number;
        quantitySupplied: number;
        fulfilledPct: number;
        stillOutstanding: number;
        waybillsRaised: number;
        deliveryPattern: string;
      };
      rows: {
        waybill: string;
        supplyDate: string;
        product: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
        ordered: number;
        qtySupplied: number;
        outstanding: number;
        driver: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
        receivedBy: string;
        status: string;
      }[];
    };
    invoices: {
      invoice: {
        number: string;
        saleRef: string;
        date: string;
        sale: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
        customer: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
      };
      stats: {
        quantityInvoiced: number;
        quantitySupplied: number;
        fulfilledPct: number;
        stillOutstanding: number;
        waybillsRaised: number;
        deliveryPattern: string;
      };
      rows: {
        waybill: string;
        supplyDate: string;
        product: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
        ordered: number;
        qtySupplied: number;
        outstanding: number;
        driver: {
          kind: string;
          id: string;
          code: string;
          name: string;
        };
        receivedBy: string;
        status: string;
      }[];
    }[];
    page: number;
    size: number;
    totalItems: number;
    totalPages: number;
  };
}


export interface GetWalletWithdrawalHistoryResponse {
  data: Paged<{
    ref: string;
    date: string;
    dealer: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    dealerCode: string;
    initiatedBy: string;
    reason: string;
    balanceBefore: number;
    amount: number;
    balanceAfter: number;
    payoutKind: string;
    paidVia: string;
    otp: string;
    processedBy: {
      id: string;
      name: string;
      email: string;
    };
    authorisedBy: {
      id: string;
      name: string;
      email: string;
    };
    status: string;
    auditReview: string;
    breach: boolean;
  }>;
}

export interface GetStockMovementHistoryResponse {
  data: Paged<{
    date: string;
    ref: string;
    product: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    location: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    source: string;
    sourceType: string;
    direction: string;
    quantity: number;
    recordedBy: {
      id: string;
      name: string;
      email: string;
    };
    unitCost: number;
    value: number;
    remark: string;
  }>;
}
export interface GetExpensesHistoryCredentials {
  from:string;
  to:string;
  categoryId?:string;//this is id from the expense category endpoint
  locationId?:string;
  q?:string;
  page?:number;
  size?:number

}

export interface GetExpensesHistoryResponse {
  data: Paged<{
    date: string;
    ref: string;
    purpose: string;
    category: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    payee: string;
    method: string;
    approvedBy: string;
    status: string;
    amount: number;
    inputVat: number;
    source: string;
  }>;
}



/**  
 * VIOLATION/ ALERTS
 */
 export interface DetailedViolation {
  
    id: string;
    ref: string;
    subject: {
      id: string;
      name: string;
      email: string;
    };
    location: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    category: string;
    description: string;
    amountInvolved: number;
    severity: string;
    status: string;
    source: string;
    occurredOn: string;
    linkedRefs: {
      type: string;
      ref: string;
    }[];
    raisedBy: {
      id: string;
      name: string;
      email: string;
    };
    raisedAt: string;
    conclusion: string;
    concludedBy: {
      id: string;
      name: string;
      email: string;
    };
    concludedAt: string;
    events: {
      kind: string;
      fromValue: string;
      toValue: string;
      note: string;
      by: {
        id: string;
        name: string;
        email: string;
      };
      at: string;
    }[];
  };




export interface GetViolationDetailedResponse{
  data:DetailedViolation
}

export interface EditViolationCredentials{
  severity: string;
  amountInvolved: number,
  note: string;
}

export interface EditViolationResponse{
  data:DetailedViolation
}

export interface ListViolationsResponse {
  data: Paged<{
    id: string;
    ref: string;
    dateRaised: string;
    subject: {
      id: string;
      name: string;
      email: string;
    };
    location: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    category: string;
    description: string;
    amountInvolved: number;
    severity: string;
    raisedBy: {
      id: string;
      name: string;
      email: string;
    };
    outcome: string;
  }>;
}

export interface RaiseViolationCredentials{
  subjectUserId: string;
  locationId: string;
  category: string;
  description: string;
  amountInvolved: number;
  severity: string;
  occurredOn: string;
  linkedRefs: [
    {
      type: string;
      ref: string;
    }
  ]
}

export interface RaiseViolationResponse{
  data:DetailedViolation
}

export interface ReopenViolationCredentials{
  reason: string;
}

export interface ReopenViolationResponse{
  data:DetailedViolation
}


export interface AddNoteToViolationCredentials{
  note:string;
}

export interface AddNoteToViolationResponse{
  data:DetailedViolation
}

export interface ConcludeViolationCredentials{
  outcome:string;
  conclusion:string;
}

export interface ConcludeViolationResponse{
  data:DetailedViolation
}


export interface OpenViolationRecordFromAlertCredentials{
  subjectUserId: string;
  locationId: string;
  category: string;
  description: string;
  amountInvolved: number;
  severity: string;
  occurredOn: string;
  linkedRefs: [
    {
      type: string;
      ref: string;
    }
  ]
}
export interface OpenViolationRecordFromAlertResponse{
  data:DetailedViolation
}

export interface DismissAlertCredentials{
  reason: string;
}
export interface DismissAlertResponse {
  data: {
    id: string;
    ruleCode: string;
    subject: {
      id: string;
      name: string;
      email: string;
    };
    location: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    summary: string;
    amount: number;
    status: string;
    evidence: {
      [key: string]: unknown;
    };
    createdAt: string;
  };
}

export interface RetrieveStaffViolationsRecordsResponse {
  data: {
    staff: {
      user: {
        id: string;
        name: string;
        email: string;
      };
      location: {
        kind: string;
        id: string;
        code: string;
        name: string;
      };
    };
    stats: {
      recordsOnFile: number;
      underInvestigation: number;
      substantiated: number;
      amountInvolved: number;
      clearedWithoutCase: number;
    };
    records: {
      id: string;
      ref: string;
      subject: {
        id: string;
        name: string;
        email: string;
      };
      location: {
        kind: string;
        id: string;
        code: string;
        name: string;
      };
      category: string;
      description: string;
      amountInvolved: number;
      severity: string;
      status: string;
      source: string;
      occurredOn: string;
      linkedRefs: {
        type: string;
        ref: string;
      }[];
      raisedBy: {
        id: string;
        name: string;
        email: string;
      };
      raisedAt: string;
      conclusion: string;
      concludedBy: {
        id: string;
        name: string;
        email: string;
      };
      concludedAt: string;
      events: {
        kind: string;
        fromValue: string;
        toValue: string;
        note: string;
        by: {
          id: string;
          name: string;
          email: string;
        };
        at: string;
      }[];
    }[];
  };
}


export interface ListViolationFiltersResponse {
  data: {
    fields: {
      key: string;
      label: string;
      type: string;
      operators: string[];
      options: {
        value: string;
        label: string;
      }[];
      lookup: string | null;
      facetable: boolean;
      sortable: boolean;
      qualifierAliases: string[];
    }[];
    collections: unknown[];
    primaryDate: string | null;
    defaultSort: {
      field: string;
      dir: string;
    }[];
    periodPresets: string[];
  };
}

export interface ListAuditAlertResponse {
  data: Paged<{
    id: string;
    ruleCode: string;
    subject: {
      id: string;
      name: string;
      email: string;
    };
    location: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    summary: string;
    amount: number;
    status: string;
    evidence: {
      [key: string]: unknown;
    };
    createdAt: string;
  }>;
}

export interface ListAuditAlertFilterResponse {
  data: {
    fields: {
      key: string;
      label: string;
      type: string;
      operators: string[];
      options: {
        value: string;
        label: string;
      }[];
      lookup: string | null;
      facetable: boolean;
      sortable: boolean;
      qualifierAliases: string[];
    }[];
    collections: unknown[];
    primaryDate: string | null;
    defaultSort: {
      field: string;
      dir: string;
    }[];
    periodPresets: string[];
  };
}