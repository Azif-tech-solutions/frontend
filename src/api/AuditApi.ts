import { BaseApi } from "./config";

/** <backend>/v1/audit — activity log and integrity checks. */
export default class AuditApi extends BaseApi {
  constructor() {
    super({ resource: "audit" });
  }

  /**
   * GET /audit/activity — the activity log, newest first.
   * Filters: module (e.g. cashier), eventType, aggregateType, ref, actorUserId,
   * locationId, from, to (dates), page, size.
   */
  async listActivity(q: Record<string, unknown>) {
    return this.request<any>("/activity", { method: "GET", auth: true, query: q });
  }

  /** GET /audit/activity/entity — the full timeline of one record, oldest first. */
  async getEntityTimeline(aggregateType: string, aggregateId: string) {
    return this.request<any>("/activity/entity", { method: "GET", auth: true, query: { aggregateType, aggregateId } });
  }

  /** GET /audit/integrity/runs — integrity check runs, newest first. */
  async listIntegrityRuns(q: { page?: number; size?: number }) {
    return this.request<any>("/integrity/runs", { method: "GET", auth: true, query: q });
  }

  /** GET /audit/integrity/runs/{id} — one run with its findings. */
  async getIntegrityRun(id: string) {
    return this.request<any>(`/integrity/runs/${id}`, { method: "GET", auth: true });
  }

  /** POST /audit/integrity/runs — run the checks now (one run at a time per tenant). */
  async runIntegrityChecks() {
    return this.request<any>("/integrity/runs", { method: "POST", auth: true });
  }
}
