import { BaseApi } from "./config";
import { DocumentReprintResponse, ListDocumentResponse } from "./types/DocumentsTypes"; 
import { RetrieveSingleDocumentResponse } from "./types/DocumentsTypes";
import { DocumentListFilterResponse } from "./types/DocumentsTypes";


export default class DocumentsApi extends BaseApi {
  constructor() {
    super({ resource: "documents" });
  }
  
  async recordReprint(ref:string,reason:string){
    //record a reprint for a document
    //the next PDFy  of it is marked as duplicate cop
    return await this.request<DocumentReprintResponse>(`/${ref}/reprints`,{
      method: "POST", 
      auth: true,
      body: {
        reason,
      },
    }) 
  }

  async listDocuments(query:any){
    return await this.request<ListDocumentResponse>("",{
      method: "GET", 
      auth: true,

      query,
    })
  }

  async listDocumentFilters(){
    return await this.request<DocumentListFilterResponse>("/filters",{
      method: "GET", 
      auth: true,
    })
   }

  provideBackendBaseUrl(){
    console.log("bitchada")
    return this.backendBaseUrl
  }

  async retrieveSingleDocument(ref:string){
    return await this.request<RetrieveSingleDocumentResponse>(`/${ref}`,{
      method: "GET", 
      auth: true,
    })
  }

/** Download a document PDF (authenticated). */
  async downloadPdf(pdfUrl: string): Promise<Blob> {
    // pdfUrl can be relative ("/api/v1/...") or absolute
    const path = pdfUrl.startsWith("http")
      ? new URL(pdfUrl).pathname + new URL(pdfUrl).search
      : pdfUrl;
    return this.requestBlob(path, "application/pdf");
  }

}