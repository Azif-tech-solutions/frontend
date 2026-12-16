export interface GetReportSCICredentials{
    scope: string;//COMPANY
    locationId?:string;
    from:string;
    to:string;
    compare:string;//PRIOR_PERIOD
}

export interface ReportSCIPeriod {
  from: string;
  to: string;
  basis: string;
}

export interface ReportSCILine {
  label: string;
  values: number[];
  changePct: number;
  note: string;
}

export interface ReportSCISection {
  title: string;
  cost: boolean;
  lines: ReportSCILine[];
  subtotal: ReportSCILine;
}

export interface GetReportSCIResponseData {
  scope: string;
  period: ReportSCIPeriod;
  comparison: ReportSCIPeriod;
  columns: string[];
  sections: ReportSCISection[];
  result: ReportSCILine;
  stats: Record<string, unknown>;
  basisOfPreparation: string;
  costVisible: boolean;
}

export interface GetReportSCIResponse {
  data: GetReportSCIResponseData;
}



export interface CustomerHistoryReportsRequest {
  id: string;
  from: string;
to: string;
products:number
}
type Movement = { count: number; amount: number };
type Direction = "CREDIT" | "DEBIT";
type CodeName = { id: string; code: string; name: string };

interface BalanceSummary {
  balanceType: string; // "WALLET" | "DEPOSIT"
  currentBalance: number;
  credits: Movement;
  debits: Movement;
  net: number;
}

export interface CustomerHistoryReportsRequest {
  from?: string; // omit for lifetime
  to?: string; // defaults to today
  products?: number;
}

export interface CustomerHistoryReportsResponse {
  data: {
    customer: CodeName & {
      type: string;
      typeLabel: string;
      status: string;
      isTemporary: boolean;
      phone: string;
      email: string;
      tin: string;
      address: string;
      city: string;
      stateCode: string;
      dealerCategoryName: string | null;
      correspondent: CodeName | null;
      location: (CodeName & { type: string }) | null;
      creditLimit: number;
      walletBalance: number;
      depositBalance: number;
      ref: CodeName & { type: string };
    };
    period: { from: string; to: string; basis: string };
    purchases: {
      orders: number;
      lines: number;
      quantity: number;
      gross: number;
      discounts: number;
      net: number;
      vat: number;
      total: number;
      averageOrderValue: number;
      firstPurchase: string | null;
      lastPurchase: string | null;
      outstanding: number;
      openInvoiceCount: number;
    };
    account: {
      credits: Movement;
      debits: Movement;
      net: number;
      wallet: BalanceSummary;
      deposit: BalanceSummary;
      byType: (Movement & { type: string; label: string; direction: Direction })[];
      recentTransactions: {
        id: string;
        date: string;
        balanceType: string;
        entryType: string;
        displayType: string;
        direction: Direction;
        reference: string;
        description: string;
        amount: number; // negative for debits
        balanceAfter: number;
        sourceModule: string;
      }[];
      truncated: boolean;
    };
    products: {
      stockItem: CodeName & { itemType: string };
      code: string;
      name: string;
      orders: number;
      quantity: number;
      net: number;
      vat: number;
      total: number;
      lastPurchased: string;
      shareOfNetPct: number;
    }[];
    openInvoices: {
      id: string;
      number: string;
      issueDate: string;
      dueDate: string;
      total: number;
      balance: number;
      ref: { id: string; number: string; status: string };
    }[];
    generatedAt: string;
  };
}


export interface GetOutSourceStockReportCredentials{
  manufacturerId:string;
  locationId:string;
  from:string;//date
  to:string;//date
}


export interface GetOutSourceStockReportResponse {
  data: {
    rows: OutSourceStockRow[];
    stats: Record<string, unknown>;
    costVisible: boolean;
  };
}

export interface OutSourceStockRow {
  date: string;
  ref: string;
  product: {
    kind: string;
    id: string;
    details$zifiq_backend: Record<string, unknown>;
    visible$zifiq_backend: boolean;
    code: string;
    name: string;
    fields: Record<string, unknown>;
  };
  vendor: {
    kind: string;
    id: string;
    details$zifiq_backend: Record<string, unknown>;
    visible$zifiq_backend: boolean;
    code: string;
    name: string;
    fields: Record<string, unknown>;
  };
  showroom: {
    kind: string;
    id: string;
    details$zifiq_backend: Record<string, unknown>;
    visible$zifiq_backend: boolean;
    code: string;
    name: string;
    fields: Record<string, unknown>;
  };
  qtySourced: number;
  qtySold: number;
  remaining: number;
  sellThroughPct: number;
  unitCost: number;
  sellingPrice: number;
  marginRealised: number;
  status: string;
}