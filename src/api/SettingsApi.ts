//Factory.ts

import { BaseApi, ApiError } from "./config.ts";
import { UpdateCompanyCredentials,FullUpdateCompanyResponseData,FullGetCompanyProfile } from "./types/SettingTypes.ts";
import { FullOnboardingStatusResponse } from "./types/SettingTypes.ts";
/** Settings-related endpoints. Only the endpoint-specific logic lives here. */
export default class SettingsApi extends BaseApi {
  constructor() {
    
    super({ resource: "settings" });
  }

    /** GET <backend>/v1/settings/onboarding */
    async getOnboardingStatus() {
      const data = await this.request<FullOnboardingStatusResponse>("onboarding", {
        method: "GET",
        auth: true,
      });
      return data;
    }

    async updateCompany(credentials: UpdateCompanyCredentials) {
    const data= await this.request<FullUpdateCompanyResponseData>("company", {
      method: "PUT",
      body: credentials,
      resource: "settings", // this call goes to /v1/settings/company
      auth: true,
    });
    console.log("Data gotten from update company: ", data)
    return data
  }
  async RetrieveCompanyProfile() {
    const data= await this.request<FullGetCompanyProfile>("company", {
      method: "GET",
      resource: "settings", // this call goes to /v1/settings/company
      auth: true,
    });
    console.log("Data gotten from RetrieveCompanyProfile: ", data)
    return data
  }

  /** PUT /settings/company/logo — multipart part "file": PNG, JPEG, WebP, AVIF or SVG up to 1 MB. */
  async uploadCompanyLogo(file: File) {
    const send = async () => {
      const { accessToken } = this.getTokens();
      if (!accessToken) throw new ApiError(401, null, "You are not signed in", "NO_TOKEN");
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${this.buildRoute()}/company/logo`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: form,
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : null;
      if (!res.ok) {
        throw new ApiError(res.status, data, data?.error?.message ?? `Upload failed with status ${res.status}`, data?.error?.code);
      }
      return data;
    };
    try {
      return await send();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && this.getTokens().refreshToken) {
        await this.refreshTokens();
        return send();
      }
      throw err;
    }
  }

  /** DELETE /settings/company/logo */
  async removeCompanyLogo() {
    return this.request<any>("company/logo", { method: "DELETE", auth: true });
  }
}
