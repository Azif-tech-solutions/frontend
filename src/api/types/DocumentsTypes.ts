import { Paged } from "../config";
export interface DocumentReprintResponse{
  data: {
    ref: string;
    reprintCount: number;
    pdfUrl: string;
  }
}

export interface ListDocumentResponse {
  data: Paged<{
    id: string;
    ref: string;
    docType: "INVOICE" | "WAYBILL" | "RECEIPT" | "PRO_FORMA" | "CREDIT_NOTE" | "SALE_RECEIPT";
    sourceModule: string;
    sourceId: string;
    location: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    partyName: string;
    partyCustomer: {
      kind: string;
      id: string;
      code: string;
      name: string;
    };
    valueAmount: number;
    issuedBy: {
      id: string;
      name: string;
      email: string;
    };
    issuedAt: string;
    status: string;
    reprintCount: number;
    pdfUrl: string;
  }>;
}



export interface RetrieveSingleDocumentResponse {
  data: {
    id: string;
    ref: string;
    docType: string;
    sourceModule: string;
    sourceId: string;
    location: {
      kind: string;
      id: string;
   
      code: string;
      name: string;
     
    };
    partyName: string;
    partyCustomer: {
      kind: string;
      id: string;
   
    
      code: string;
      name: string;
   
    };
    valueAmount: number;
    issuedBy: {
      id: string;
      name: string;
      email: string;
    };
    issuedAt: string;
    status: string;
    reprintCount: number;
    pdfUrl: string;
  };
}

export interface DocumentListFilterResponse {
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
    primaryDate: string;
    defaultSort: {
      field: string;
      dir: string;
    }[];
    periodPresets: string[];
  };
}