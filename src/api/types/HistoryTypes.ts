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