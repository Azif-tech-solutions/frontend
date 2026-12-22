//Showroom.ts

import { getBaseUrl } from "./config.ts";
import { BaseApi } from "./config.ts";
import { RoleListResponse } from "./types/TenantTypes.ts";
import { CreateTenantMemberCredentials, CreateTenantMemberResponse, TenantMemberListCredentials, TenantMemberListResponse, TenantMemberStatusChangeCredentials  } from "./types/TenantTypes.ts";
import { IssueMemberCredentialsResponse, CredentialFormat } from "./types/TenantTypes.ts";
// import { Paged } from "../config";
/** tenant-related endpoints. Only the endpoint-specific logic lives here. */
export default class TenantApi extends BaseApi {
  constructor() {
    
    super({ resource: "tenants" });
  }

  async createTenantMember(b: CreateTenantMemberCredentials) {  
    //for getting the location id you might need to query the ShowroomApi for showroom list and the factoryApi for factory list
    const data = await this.request<CreateTenantMemberResponse>("/members", {
      method: "POST",
      auth: true,
      body: b,
    });
    return data;
  }

  async getTenantMemberList(b: TenantMemberListCredentials) {
    const data = await this.request<TenantMemberListResponse>("/members", {
      method: "GET",
      auth: true,
      query: b,
    });
    return data;
  }

  async changeTenantMemberStatus(userId:string,b: TenantMemberStatusChangeCredentials) {
    const data = await this.request<CreateTenantMemberResponse>(`/members/${userId}/status`, {
      method: "PUT",
      auth: true,
      body: b,
    });
    return data;
  }



  /** PUT /tenants/members/{userId}/roles/{roleId} — give a member a different role. */
  async assignTenantMemberRole(userId: string, roleId: string) {
    return this.request<CreateTenantMemberResponse>(`/members/${userId}/roles/${roleId}`, {
      method: "PUT",
      auth: true,
    });
  }

  /**
   * PUT /tenants/members/{userId}/location — limit a member to one factory or
   * showroom (either id is accepted), or null for all locations.
   */
  async setTenantMemberLocation(userId: string, locationId: string | null) {
    return this.request<CreateTenantMemberResponse>(`/members/${userId}/location`, {
      method: "PUT",
      auth: true,
      body: { locationId },
    });
  }

  /**
   * POST /tenants/members/{userId}/credentials — issue a new temporary password,
   * returned as JSON to show on screen once. Ends the member's sessions; they
   * must change the password at first sign-in. Perm: iam.users.manage.
   */
  async issueMemberCredentials(userId: string) {
    return this.request<IssueMemberCredentialsResponse>(`/members/${userId}/credentials`, {
      method: "POST",
      auth: true,
    });
  }

  /**
   * POST /tenants/members/{userId}/credentials/download?format=PDF|TXT — same as
   * issueMemberCredentials, but returns the login slip as a file. Each call
   * replaces the previous temporary password.
   */
  async downloadMemberCredentials(userId: string, format: CredentialFormat = "PDF") {
    return this.requestBlob(
      `api/v1/tenants/members/${userId}/credentials/download?format=${format}`,
      format === "PDF" ? "application/pdf" : "text/plain",
      "POST"
    );
  }

   async getRoleList() {
    const data = await this.request<RoleListResponse>("/roles", {
      method: "GET",
      auth: true,
    });
    return data;
  }

  
}