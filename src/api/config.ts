//config.ts
import { RefreshResponse } from "./types/AuthTypes.ts";
import { KEY } from "../app/store";
// const AUTH_KEY = "biz_auth";


// export function getBaseUrl():{backendBaseUrl:string,frontendBaseUrl:string} {
 export function getBaseUrl() {
  const isProd = import.meta.env.VITE_ENVIRONMENT === "prod";
  return {
    backendBaseUrl: isProd
      ? import.meta.env.VITE_BACKEND_BASE_PROD_URL
      : import.meta.env.VITE_BACKEND_BASE_LOCAL_URL,
    frontendBaseUrl: "http://localhost:3001/api",
  };
}
// }

export interface Paged<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  totalIsEstimate?: boolean;
  facets?: unknown;
  summary?: unknown;
  meta?: unknown;
}


interface Tokens {
  accessToken?: string;
  refreshToken?: string;
}
// import { getBaseUrl } from "./config"; // adjust to your project

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** HTTP methods the request helper supports. */
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Optional settings for a single request. Everything here is optional. */
interface RequestOptions {
  method?: HttpMethod; // defaults to "GET"
  body?: unknown; // any JSON-serialisable value; stringified automatically
  headers?: Record<string, string>; // extra headers, merged over getHeaders()
  query?: unknown; // becomes ?key=value
  signal?: AbortSignal; // lets you cancel the request (e.g. on component unmount)
  auth?: boolean; // true=send access token as a Bearer header
  resource?: string;
  // false=don't send any auth headers
}

/** Settings a subclass can pass to the BaseApi constructor to override defaults. */
interface ApiConfig {
  resource?: string; // route segment for this API, e.g. "auth" -> /v1/auth
  apiVersion?: string; // defaults to "v1"
  backendBaseUrl?: string; // defaults to getBaseUrl().backendBaseUrl
  frontendBaseUrl?: string; // defaults to getBaseUrl().frontendBaseUrl
}

/* ------------------------------------------------------------------ */
/* Error type                                                          */
/* ------------------------------------------------------------------ */

/**
 * Thrown whenever the server responds with a non-2xx status.
 * Lets callers check `err.status` (e.g. 401) or read `err.data` (the parsed
 * response body) instead of parsing a generic Error message.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public data: unknown,
    message: string,
    public code?: string // e.g. "INVALID_CREDENTIALS"
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ------------------------------------------------------------------ */
/* Base class                                                          */
/* ------------------------------------------------------------------ */

/**
 * Shared foundation for all API classes (AuthApi, UsersApi, ...).
 * Holds the common config and a default `request()` method so subclasses
 * don't repeat the same boilerplate.
 */
export class BaseApi {
  // `protected` = accessible in this class and subclasses, but not from outside.
  public backendBaseUrl: string;
  public frontendBaseUrl: string; 
  public apiVersion: string;
  public resource: string;

  constructor(config: ApiConfig = {}) {
    // Fetch the environment-specific URLs once.
    const defaults = getBaseUrl();

    // `??` uses the override if provided, otherwise falls back to the default.
    this.backendBaseUrl = config.backendBaseUrl ?? defaults.backendBaseUrl;
    this.frontendBaseUrl = config.frontendBaseUrl ?? defaults.frontendBaseUrl;
    this.apiVersion = config.apiVersion ?? "v1";
    this.resource = config.resource ?? "";
  }

  private static refreshPromise: Promise<void> | null = null;

  // The app sets this to sign the user out when the session can't be recovered.
  static onSessionExpired: (() => void) | null = null;

  // The app sets this to show the forced "set a new password" screen. The backend
  // answers 403 PASSWORD_CHANGE_REQUIRED to almost every request while a member
  // still holds a temporary password issued by an admin.
  static onPasswordChangeRequired: (() => void) | null = null;

  /** Calls onPasswordChangeRequired when an error is the backend's PASSWORD_CHANGE_REQUIRED. */
  protected static notifyIfPasswordChangeRequired(err: ApiError) {
    if (err.status === 403 && err.code === "PASSWORD_CHANGE_REQUIRED") {
      BaseApi.onPasswordChangeRequired?.();
    }
  }
  /**
   * Full URL prefix for this API, e.g. "https://api.example.com/v1/auth".
   * Built from base URL + version + resource, with stray slashes cleaned up.
   */
  protected buildRoute(resource: string = this.resource): string {
  return [this.backendBaseUrl, this.apiVersion, resource]
    .filter(Boolean)
    .map((part) => part.replace(/^\/+|\/+$/g, ""))
    .join("/")
    .replace(/^(https?):\/(?!\/)/, "$1://");
}
 

  /**
   * Default headers sent with every request.
   * Override this in a subclass to add things like an Authorization token
   * or a tenant ID:
   *   protected getHeaders() {
   *     return { ...super.getHeaders(), Authorization: `Bearer ${token}` };
   *   }
   */
  protected getHeaders(): Record<string, string> {
    return { "Content-Type": "application/json" };
  }
  
  /**
   * Default method for making API requests.
   * @param path    Route relative to baseRoute, e.g. "login" or "/login".
   * @param options Method, body, headers, query params, abort signal.
   * @returns       The parsed JSON response, typed as T.
   * @throws        ApiError if the server returns a non-2xx status.
   */

  //   private async send<T = unknown>(
  //   path: string,
  //   { method = "GET", body, headers, query, signal, resource , auth = false, }: RequestOptions = {}
  // ): Promise<T> {
  //   const url = new URL(`${this.buildRoute(resource)}/${path.replace(/^\/+/, "")}`);
private async send<T = unknown>(
  path: string,
  { method = "GET", body, headers, query, signal, resource, auth = false }: RequestOptions = {}
): Promise<T> {
  const route = this.buildRoute(resource);
  const suffix = path.replace(/^\/+/, "");
  const url = new URL(suffix ? `${route}/${suffix}` : route);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined) url.searchParams.set(key, String(value));
      });
    }

    const requestHeaders: Record<string, string> = {
      ...this.getHeaders(),
      ...headers,
    };

    if (auth) {
      const { accessToken } = this.getTokens();
      if (!accessToken) {
        throw new ApiError(401, null, "You are not signed in", "NO_TOKEN");
      }
      requestHeaders.Authorization = `Bearer ${accessToken}`;
    }

    console.log(url.toString())

    const response = await fetch(url.toString(), {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    // if (!response.ok) {
    //   throw new ApiError(
    //     response.status,
    //     data,
    //     data?.error?.message ?? data?.message ?? `Request failed with status ${response.status}`,
    //     data?.error?.code
    //   );
    // }
    function formatDetails(details: unknown): string {
     if (!details || typeof details !== "object") return "";
      return Object.entries(details as Record<string, unknown>)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
        .join("; ");
    }

    if (!response.ok) {
      const baseMessage =
        data?.error?.message ?? data?.message ?? `Request failed with status ${response.status}`;
      const details = formatDetails(data?.error?.details);

      const error = new ApiError(
        response.status,
        data,
        details ? `${baseMessage} (${details})` : baseMessage,
        data?.error?.code
      );
      BaseApi.notifyIfPasswordChangeRequired(error);
      throw error;
    }
    return data as T;
  }
  protected async request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
    try {
      return await this.send<T>(path, options);
    } catch (err) {
      const shouldRefresh =
        options.auth &&
        err instanceof ApiError &&
        err.status === 401 &&
        !!this.getTokens().refreshToken;

      if (!shouldRefresh) throw err;

      await this.refreshTokens();          // throws if the refresh fails
      return this.send<T>(path, options);  // retry once with the new token
    }
  }

  protected refreshTokens(): Promise<void> {
    BaseApi.refreshPromise ??= this.doRefresh().finally(() => {
      BaseApi.refreshPromise = null;
    });
    return BaseApi.refreshPromise;
  }

  private async doRefresh(): Promise<void> {
    const { refreshToken } = this.getTokens();

    const base = this.backendBaseUrl.replace(/\/+$/, "");
    const response = await fetch(`${base}/${this.apiVersion}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      this.clearTokens();
      BaseApi.onSessionExpired?.(); // tell the app to sign the user out
      throw new ApiError(401, null, "Your session has expired. Please sign in again.", "SESSION_EXPIRED");
    }

    const { data } = (await response.json()) as RefreshResponse;
    this.storeTokens(data.accessToken, data.refreshToken);
  }

  // Read the whole config object. Returns {} if it's missing or corrupted,
  // so a bad value in storage can't crash the app.
  private readConfig(): Record<string, unknown> {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
    } catch {
      return {};
    }
  }

  // Merge the tokens into the existing object instead of replacing it.
  storeTokens(accessToken: string, refreshToken: string) {
    const config = this.readConfig();
    // console.log(`THis is the config: ${JSON.stringify(config)}`)
    console.log(`THddis is the accessToken: ${accessToken}`)
    console.log(`THis is the refreshToken: ${refreshToken}`)

    localStorage.setItem(
      KEY,
      JSON.stringify({ ...config, accessToken, refreshToken })
    );
  }

  getTokens(): Tokens {
    const { accessToken, refreshToken } = this.readConfig() as Tokens;
    return { accessToken, refreshToken };
  }

  // For logout: remove only the tokens and keep the rest of the config.
  clearTokens() {
    const { accessToken, refreshToken, ...rest } = this.readConfig();
    localStorage.setItem(KEY, JSON.stringify(rest));
  }

    /** Resolves a server-relative path like "/api/v1/..." against the backend's origin (host only). */
  protected resolveUrl(path: string): string {
    return new URL(path, new URL(this.backendBaseUrl).origin).toString();
  }

  /** Authenticated request (GET by default) that returns a file (PDF etc.) instead of JSON. Refreshes the token once on a 401. */
  protected async requestBlob(path: string, accept?: string, method: "GET" | "POST" = "GET"): Promise<Blob> {
    const attempt = async () => {
      const { accessToken } = this.getTokens();
      if (!accessToken) throw new ApiError(401, null, "You are not signed in", "NO_TOKEN");

      const response = await fetch(this.resolveUrl(path), {
        method,
        headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(accept ? { Accept: accept } : {}),
      },
        // headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        // Error bodies are JSON even when the success body is a file.
        let data: any = null;
        try {
          const text = await response.text();
          data = text ? JSON.parse(text) : null;
        } catch { /* not JSON */ }
        const error = new ApiError(
          response.status,
          data,
          data?.error?.message ?? data?.message ?? `Request failed with status ${response.status}`,
          data?.error?.code
        );
        BaseApi.notifyIfPasswordChangeRequired(error);
        throw error;
      }
      return response.blob();
    };

    try {
      return await attempt();
    } catch (err) {
      const shouldRefresh =
        err instanceof ApiError && err.status === 401 && !!this.getTokens().refreshToken;
      if (!shouldRefresh) throw err;

      await this.refreshTokens();
      return attempt();
    }
  }
}




/* ------------------------------------------------------------------ */
/* Example: overriding defaults in another API class                   */
/* ------------------------------------------------------------------ */

// class UsersApi extends BaseApi {
//   constructor() {
//     // Different resource AND a different API version.
//     super({ resource: "users", apiVersion: "v2" });
//   }
//
//   // Add an auth token to every request made by this class.
//   protected getHeaders() {
//     return { ...super.getHeaders(), Authorization: `Bearer ${getToken()}` };
//   }
//
//   // GET <backend>/v2/users?page=1
//   list() {
//     return this.request<User[]>("", { query: { page: 1 } });
//   }
// }