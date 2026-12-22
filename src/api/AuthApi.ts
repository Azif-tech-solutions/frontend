//AuthApi.ts

import { getBaseUrl } from "./config.ts";
import { BaseApi } from "./config.ts";
import { ChangePasswordCredentials } from "./types/AuthTypes.ts";
import { ChangePasswordResponse } from "./types/AuthTypes.ts";
import { LoginCredentials, LoginResponse,RegistrationCredentials,FullRegistrationResponseData } from "./tyypes/AuthTypes.ts";

/** Auth-related endpoints. Only the endpoint-specific logic lives here. */
export default class AuthApi extends BaseApi {
  constructor() {
    // Sets the route to <backend>/v1/auth; everything else uses the defaults.
    super({ resource: "auth" });
  }

  /** POST <backend>/v1/auth/login */
  async login(credentials: LoginCredentials) {
    const data = await this.request<LoginResponse>("login", {
      method: "POST",
      body: credentials,
    });
    // console.log(`THis is the accessToken: ${data.data.accessToken}`)
    // console.log(`THis is the refreshToken: ${data.data.refreshToken}`)
    
    this.storeTokens(data.data.accessToken, data.data.refreshToken);
    // console.log(data)
    return data;
  }
  async register(credentials: RegistrationCredentials) {
    const data = await this.request<FullRegistrationResponseData>("register-tenant", {
      method: "POST",
      body: credentials,
    });
    console.log("Data gotten from register-tenant:",data)
    this.storeTokens(data.data.tokenResponse.accessToken, data.data.tokenResponse.refreshToken);
    return data;
  }


  /**
   * POST /auth/switch-location — work inside one factory or showroom. The new
   * tokens confine every list, report and write to it; null = whole company.
   */
  async switchLocation(locationId: string | null) {
    const data = await this.request<LoginResponse>("switch-location", {
      method: "POST",
      auth: true,
      body: { locationId },
    });
    this.storeTokens(data.data.accessToken, data.data.refreshToken);
    return data;
  }

  /** GET /auth/locations — every factory and showroom this user can work in ({ id, code, name, type, active }). */
  async listLocations() {
    return this.request<{ data: { id: string; code: string; name: string; type: string; active: boolean }[] }>("locations", {
      method: "GET",
      auth: true,
    });
  }

  /** POST /auth/forgot-password — emails a verification code. Also how an invited member sets their first password. */
  async forgotPassword(email: string) {
    return this.request<{ data: { message: string; status: string } }>("forgot-password", {
      method: "POST",
      body: { email },
    });
  }

  /** POST /auth/reset-password — sets a new password with the emailed code. */
  async resetPassword(resetToken: string, newPassword: string) {
    return this.request<{ data: { message: string; status: string } }>("reset-password", {
      method: "POST",
      body: { resetToken, newPassword },
    });
  }

  /**
   * GET /v1/me — the signed-in user. Called right after login as a probe: a member
   * holding a temporary password gets 403 PASSWORD_CHANGE_REQUIRED here.
   */
  async me() {
    return this.request<{ data: { userId: string; tenantId: string; email: string; displayName: string } }>("", {
      method: "GET",
      auth: true,
      resource: "me",
    });
  }

  async changePassword(credentials: ChangePasswordCredentials) {
    const data = await this.request<ChangePasswordResponse>("change-password", {
      method: "POST",
      auth: true,
      body: credentials,
    });
    return data;
  }

  
}