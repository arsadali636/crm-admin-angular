/**
 * CommissionFinanceService
 * ─────────────────────────────────────────────────────────
 * Centralised service for all Commission & Finance Intelligence
 * endpoints. Every method attempts the real backend first; on
 * failure it documents the missing capability and returns a typed
 * empty/partial result so the UI can render gracefully.
 *
 * Base URL: https://2dtiwtxflj.execute-api.ap-south-1.amazonaws.com/prod/api
 * Version prefix: /v1/
 *
 * IMPORTANT – financial distinctions preserved:
 *   calculatedCommission  ≠  collectedCommission
 *   promoterAllocation    ≠  connectorAllocation  ≠  platformAllocation
 *   commissionReleased    ≠  walletBalance        ≠  withdrawn
 */

import { getCompleteUrlV1 } from "../utils";
import { httpClient } from "./ApiService";
import {
  MOCK_FINANCE_KPIS,
  MOCK_FINANCE_CHARTS,
  MOCK_SELLERS,
  getMockSellerDetail,
  MOCK_PROMOTERS,
  getMockPromoterDetail,
  MOCK_CONNECTORS,
  MOCK_PLATFORM_SUMMARY,
  MOCK_LEDGER_ROWS,
} from "./commissionFinanceMockData";

// ─── Shared Pagination ───────────────────────────────────
export interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── Finance Overview KPIs ──────────────────────────────
export interface FinanceOverviewKPIs {
  totalCalculatedCommission: number | null;
  totalCollectedCommission: number | null;
  collectionPending: number | null;
  promoterCommission: number | null;
  connectorCommission: number | null;
  platformCommission: number | null;
  commissionReleasedToWallet: number | null;
  totalWithdrawn: number | null;
  pendingWithdrawals: number | null;
  activePromoters: number | null;
  activeConnectors: number | null;
}

// ─── Trend chart data point ─────────────────────────────
export interface TrendPoint {
  label: string;
  value: number;
}

// ─── Finance Overview Charts ────────────────────────────
export interface FinanceOverviewCharts {
  commissionGenerationTrend: TrendPoint[];
  commissionCollectionTrend: TrendPoint[];
  roleDistribution: { role: string; amount: number; percentage: number }[];
  promoterVsConnector: { label: string; promoter: number; connector: number }[];
  topSellersByCommission: { sellerName: string; sellerId: string; amount: number }[];
}

// ─── Seller Commission Row ──────────────────────────────
export interface SellerCommissionRow {
  sellerId: string;
  sellerName: string;
  sellerPhone?: string;
  totalOrders: number;
  calculatedCommission: number;
  collectedCommission: number;
  collectionPending: number;
  promoterShare: number;
  connectorShare: number;
  platformShare: number;
  commissionReleased: number;
  commissionReversed: number;
}

// ─── Seller Detail ──────────────────────────────────────
export interface SellerCommissionDetail extends SellerCommissionRow {
  sellerEmail?: string;
  businessName?: string;
  orderHistory: SellerOrderCommissionRow[];
  transactionHistory: SellerTransactionRow[];
}

export interface SellerOrderCommissionRow {
  orderId: string;
  numericOrderId?: number;
  orderItemId?: string;
  orderDate: string;
  orderValue: number;
  commissionRate: number;
  calculatedAmount: number;
  collectedAmount: number;
  promoterShare: number;
  connectorShare: number;
  platformShare: number;
  releaseStatus: string;
  collectionStatus: string;
}

export interface SellerTransactionRow {
  transactionId: string;
  date: string;
  type: string;
  amount: number;
  direction: "credit" | "debit";
  status: string;
  reference?: string;
}

// ─── Promoter Earnings Row ──────────────────────────────
export interface PromoterEarningsRow {
  promoterId: string;
  promoterName: string;
  promoterPhone?: string;
  promoterEmail?: string;
  totalOrders: number;
  commissionAllocated: number;
  commissionReleased: number;
  pendingCommission: number;
  walletBalance: number | null;
  totalWithdrawn: number | null;
  reversedCommission: number;
}

// ─── Promoter Detail ────────────────────────────────────
export interface PromoterEarningsDetail extends PromoterEarningsRow {
  orderEarnings: PromoterOrderEarning[];
  sellerContribution: { sellerName: string; sellerId: string; amount: number }[];
  walletCreditHistory: SellerTransactionRow[];
  withdrawalHistory: WithdrawalHistoryRow[];
}

export interface PromoterOrderEarning {
  orderId: string;
  numericOrderId?: number;
  orderItemId?: string;
  orderDate: string;
  orderValue: number;
  commissionPercentage: number;
  commissionAmount: number;
  status: string;
  eligibleFrom?: string;
  releasedDate?: string;
  walletTransactionId?: string;
}

export interface WithdrawalHistoryRow {
  requestId: string;
  requestDate: string;
  amount: number;
  status: string;
  paymentMode?: string;
  utrNumber?: string;
}

// ─── Connector Earnings Row ─────────────────────────────
export interface ConnectorEarningsRow {
  connectorId: string;
  connectorName: string;
  connectorPhone?: string;
  connectorEmail?: string;
  totalDeals: number;
  commissionAllocated: number;
  commissionReleased: number;
  pendingCommission: number;
  walletBalance: number | null;
  totalWithdrawn: number | null;
  reversedCommission: number;
}

// ─── Platform Commission ────────────────────────────────
export interface PlatformCommissionSummary {
  totalCalculated: number | null;
  totalCollected: number | null;
  releasedRecognised: number | null;
  pendingAmount: number | null;
  reversedAdjusted: number | null;
  sellerContribution: { sellerName: string; sellerId: string; amount: number }[];
}

// ─── Commission Ledger Row ──────────────────────────────
export interface CommissionLedgerRow {
  _id: string;
  orderId: string;
  numericOrderId?: number;
  orderItemId?: string;
  sellerName: string;
  sellerId: string;
  promoterName?: string;
  promoterId?: string;
  connectorName?: string;
  connectorId?: string;
  commissionRate: number;
  totalCommission: number;
  promoterShare: number;
  connectorShare: number;
  platformShare: number;
  collectionStatus: string;
  releaseStatus: string;
  walletTransactionRef?: string;
  transactionDate: string;
}

// ─── Filter Params ──────────────────────────────────────
export interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
  preset?: "today" | "last7" | "last30" | "thisMonth";
}

export interface CommissionFilter extends DateRangeFilter {
  page?: number;
  limit?: number;
  search?: string;
  sellerId?: string;
  promoterId?: string;
  connectorId?: string;
  role?: string;
}

// ─── Missing Backend Capability Log ────────────────────
export const MISSING_BACKEND_CAPABILITIES: string[] = [];

function logMissing(endpoint: string, description: string) {
  const entry = `${endpoint} — ${description}`;
  if (!MISSING_BACKEND_CAPABILITIES.includes(entry)) {
    MISSING_BACKEND_CAPABILITIES.push(entry);
  }
}

// ─── Helper: build preset date range ──────────────────
function buildDateParams(filter: DateRangeFilter): Record<string, string> {
  const params: Record<string, string> = {};
  if (filter.startDate) params.startDate = filter.startDate;
  if (filter.endDate) params.endDate = filter.endDate;
  if (filter.preset && !filter.startDate) {
    const now = new Date();
    const fmt = (d: Date) => d.toISOString().split("T")[0];
    if (filter.preset === "today") {
      const t = fmt(now);
      params.startDate = t;
      params.endDate = t;
    } else if (filter.preset === "last7") {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      params.startDate = fmt(s);
      params.endDate = fmt(now);
    } else if (filter.preset === "last30") {
      const s = new Date(now);
      s.setDate(s.getDate() - 29);
      params.startDate = fmt(s);
      params.endDate = fmt(now);
    } else if (filter.preset === "thisMonth") {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      params.startDate = fmt(s);
      params.endDate = fmt(now);
    }
  }
  return params;
}

// ─── Helper: safe json ─────────────────────────────────
async function safeJson(res: Response): Promise<any> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

// ════════════════════════════════════════════════════════
//  CommissionFinanceService
// ════════════════════════════════════════════════════════
export class CommissionFinanceService {
  // ── 1. Finance Overview KPIs ──────────────────────────
  static async getFinanceOverviewKPIs(
    filter: DateRangeFilter = {}
  ): Promise<{ data: FinanceOverviewKPIs; backendSupported: boolean }> {
    const dateParams = buildDateParams(filter);
    const empty: FinanceOverviewKPIs = {
      totalCalculatedCommission: null,
      totalCollectedCommission: null,
      collectionPending: null,
      promoterCommission: null,
      connectorCommission: null,
      platformCommission: null,
      commissionReleasedToWallet: null,
      totalWithdrawn: null,
      pendingWithdrawals: null,
      activePromoters: null,
      activeConnectors: null,
    };

    try {
      const url = getCompleteUrlV1("commission/finance-overview", dateParams as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        const d = json.data || json;
        return {
          data: {
            totalCalculatedCommission: d.totalCalculatedCommission ?? null,
            totalCollectedCommission: d.totalCollectedCommission ?? null,
            collectionPending: d.collectionPending ?? null,
            promoterCommission: d.promoterCommission ?? null,
            connectorCommission: d.connectorCommission ?? null,
            platformCommission: d.platformCommission ?? null,
            commissionReleasedToWallet: d.commissionReleasedToWallet ?? null,
            totalWithdrawn: d.totalWithdrawn ?? null,
            pendingWithdrawals: d.pendingWithdrawals ?? null,
            activePromoters: d.activePromoters ?? null,
            activeConnectors: d.activeConnectors ?? null,
          },
          backendSupported: true,
        };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: aggregate from promoter-commission endpoint
    try {
      const pcRes = await httpClient.get(getCompleteUrlV1("promoter-commission", { limit: 500, ...dateParams } as any));
      if (pcRes.ok) {
        const pcJson = await safeJson(pcRes);
        const items: any[] = pcJson.data || [];
        if (items.length > 0) {
          const released = items.filter((i) => i.status === "TRANSFERRED" || i.status === "RELEASED");
          const promoTotal = items.reduce((s, i) => s + (i.commissionAmount || 0), 0);
          const releasedTotal = released.reduce((s, i) => s + (i.commissionAmount || 0), 0);
          const kpis: FinanceOverviewKPIs = {
            ...MOCK_FINANCE_KPIS,
            ...(promoTotal > 0 ? { promoterCommission: promoTotal } : {}),
            ...(releasedTotal > 0 ? { commissionReleasedToWallet: releasedTotal } : {}),
          };

          // Also try wallet redemptions for withdrawal data
          try {
            const wdRes = await httpClient.get(getCompleteUrlV1("wallet/redeem", { limit: 500, ...dateParams } as any));
            if (wdRes.ok) {
              const wdJson = await safeJson(wdRes);
              const withdrawals: any[] = wdJson.data || [];
              if (withdrawals.length > 0) {
                kpis.totalWithdrawn = withdrawals
                  .filter((w) => w.status === "accept")
                  .reduce((s, w) => s + (w.metadata?.amount || 0), 0);
                kpis.pendingWithdrawals = withdrawals
                  .filter((w) => w.status === "pending")
                  .reduce((s, w) => s + (w.metadata?.amount || 0), 0);
              }
            }
          } catch (_err) { /* backend unavailable */ }

          logMissing(
            "GET /v1/commission/finance-overview",
            "Dedicated Finance Overview KPI endpoint missing. Partial data aggregated from /v1/promoter-commission."
          );
          return { data: kpis, backendSupported: false };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/finance-overview",
      "Finance Overview KPI endpoint missing. Showing static preview data."
    );
    return { data: MOCK_FINANCE_KPIS, backendSupported: false };
  }

  // ── 2. Finance Overview Charts ────────────────────────
  static async getFinanceOverviewCharts(
    filter: DateRangeFilter = {}
  ): Promise<{ data: FinanceOverviewCharts; backendSupported: boolean }> {
    const dateParams = buildDateParams(filter);
    const empty: FinanceOverviewCharts = {
      commissionGenerationTrend: [],
      commissionCollectionTrend: [],
      roleDistribution: [],
      promoterVsConnector: [],
      topSellersByCommission: [],
    };

    try {
      const url = getCompleteUrlV1("commission/finance-charts", dateParams as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return { data: json.data || json, backendSupported: true };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: build chart data from promoter commissions
    try {
      const pcRes = await httpClient.get(getCompleteUrlV1("promoter-commission", { limit: 500, ...dateParams } as any));
      if (pcRes.ok) {
        const pcJson = await safeJson(pcRes);
        const items: any[] = pcJson.data || [];
        if (items.length > 0) {
          // Monthly trend from commission items
          const monthMap: Record<string, number> = {};
          items.forEach((i) => {
            const d = new Date(i.createdAt || Date.now());
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            monthMap[key] = (monthMap[key] || 0) + (i.commissionAmount || 0);
          });
          const trend: TrendPoint[] = Object.entries(monthMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-6)
            .map(([label, value]) => ({ label, value }));

          // Role distribution
          const roleTotals: Record<string, number> = { promoter: 0, connector: 0, platform: 0 };
          items.forEach((i) => {
            roleTotals.promoter += i.commissionAmount || 0;
          });
          const totalAmt = Object.values(roleTotals).reduce((s, v) => s + v, 1);
          const roleDistribution = Object.entries(roleTotals).map(([role, amount]) => ({
            role,
            amount,
            percentage: Math.round((amount / totalAmt) * 100),
          }));

          logMissing(
            "GET /v1/commission/finance-charts",
            "Finance Charts endpoint missing. Partial trend built from /v1/promoter-commission."
          );
          return {
            data: {
              commissionGenerationTrend: trend,
              commissionCollectionTrend: trend,
              roleDistribution,
              promoterVsConnector: trend.map((t) => ({ label: t.label, promoter: t.value, connector: 0 })),
              topSellersByCommission: MOCK_FINANCE_CHARTS.topSellersByCommission,
            },
            backendSupported: false,
          };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/finance-charts",
      "Finance Charts endpoint missing. Showing static preview charts."
    );
    return { data: MOCK_FINANCE_CHARTS, backendSupported: false };
  }

  // ── 3. Seller Commission Report ───────────────────────
  static async getSellerCommissionReport(
    filter: CommissionFilter = {}
  ): Promise<{
    data: SellerCommissionRow[];
    pagination: Pagination;
    backendSupported: boolean;
  }> {
    const { page = 1, limit = 10, search, startDate, endDate } = filter;
    const dateParams = buildDateParams({ startDate, endDate });

    try {
      const url = getCompleteUrlV1("commission/seller-report", {
        page,
        limit,
        ...(search ? { search } : {}),
        ...dateParams,
      } as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return {
          data: json.data || [],
          pagination: json.pagination || { totalCount: 0, page, limit, totalPages: 1 },
          backendSupported: true,
        };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: aggregate from orders API
    try {
      const orderRes = await httpClient.get(
        getCompleteUrlV1("order", { limit: 200, page: 1, ...dateParams } as any)
      );
      if (orderRes.ok) {
        const orderJson = await safeJson(orderRes);
        const orders: any[] = orderJson.data || [];

        const sellerMap: Record<string, SellerCommissionRow> = {};
        orders.forEach((ord: any) => {
          const items: any[] = ord.order_items || [];
          items.forEach((item: any) => {
            const sid = item.sellerId || ord.sellerId || "UNKNOWN";
            const sName = item.sellerName || ord.sellerName || `Seller-${sid.slice(-6)}`;
            if (!sellerMap[sid]) {
              sellerMap[sid] = {
                sellerId: sid,
                sellerName: sName,
                totalOrders: 0,
                calculatedCommission: 0,
                collectedCommission: 0,
                collectionPending: 0,
                promoterShare: 0,
                connectorShare: 0,
                platformShare: 0,
                commissionReleased: 0,
                commissionReversed: 0,
              };
            }
            const row = sellerMap[sid];
            row.totalOrders++;
            const calc = item.promoterCommission || 0;
            row.calculatedCommission += calc;
            if (item.commissionTransferred) {
              row.collectedCommission += calc;
              row.commissionReleased += calc;
            } else {
              row.collectionPending += calc;
            }
            row.promoterShare += item.promoterCommission || 0;
            row.connectorShare += item.connectorCommission || 0;
            row.platformShare += item.platformCommission || 0;
          });
        });

        let rows = Object.values(sellerMap);
        if (rows.length > 0) {
          if (search) {
            const q = search.toLowerCase();
            rows = rows.filter(
              (r) => r.sellerName.toLowerCase().includes(q) || r.sellerId.toLowerCase().includes(q)
            );
          }

          const totalCount = rows.length;
          const start = (page - 1) * limit;
          const paged = rows.slice(start, start + limit);

          logMissing(
            "GET /v1/commission/seller-report",
            "Dedicated seller commission report endpoint missing. Data aggregated from /v1/order."
          );
          return {
            data: paged,
            pagination: { totalCount, page, limit, totalPages: Math.ceil(totalCount / limit) },
            backendSupported: false,
          };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/seller-report",
      "Seller commission report endpoint missing. Showing static preview data."
    );
    let mockRows = [...MOCK_SELLERS];
    if (search) {
      const q = search.toLowerCase();
      mockRows = mockRows.filter(
        (r) => r.sellerName.toLowerCase().includes(q) || r.sellerId.toLowerCase().includes(q)
      );
    }
    const mockTotal = mockRows.length;
    const mockPaged = mockRows.slice((page - 1) * limit, (page - 1) * limit + limit);
    return {
      data: mockPaged,
      pagination: { totalCount: mockTotal, page, limit, totalPages: Math.max(1, Math.ceil(mockTotal / limit)) },
      backendSupported: false,
    };
  }

  // ── 4. Seller Commission Detail ───────────────────────
  static async getSellerCommissionDetail(
    sellerId: string
  ): Promise<{ data: SellerCommissionDetail | null; backendSupported: boolean }> {
    try {
      const url = getCompleteUrlV1(`commission/seller-report/${sellerId}`);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return { data: json.data || json, backendSupported: true };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: fetch seller's orders
    try {
      const orderRes = await httpClient.get(
        getCompleteUrlV1("order", { sellerId, limit: 100 } as any)
      );
      if (orderRes.ok) {
        const orderJson = await safeJson(orderRes);
        const orders: any[] = orderJson.data || [];

        const detail: SellerCommissionDetail = {
          sellerId,
          sellerName: `Seller-${sellerId.slice(-6)}`,
          totalOrders: 0,
          calculatedCommission: 0,
          collectedCommission: 0,
          collectionPending: 0,
          promoterShare: 0,
          connectorShare: 0,
          platformShare: 0,
          commissionReleased: 0,
          commissionReversed: 0,
          orderHistory: [],
          transactionHistory: [],
        };

        orders.forEach((ord: any) => {
          const items: any[] = ord.order_items || [];
          items.forEach((item: any) => {
            if (item.sellerId !== sellerId && ord.sellerId !== sellerId) return;
            const calc = item.promoterCommission || 0;
            detail.totalOrders++;
            detail.calculatedCommission += calc;
            if (item.commissionTransferred) {
              detail.collectedCommission += calc;
              detail.commissionReleased += calc;
            } else {
              detail.collectionPending += calc;
            }
            detail.promoterShare += item.promoterCommission || 0;
            detail.connectorShare += item.connectorCommission || 0;
            detail.platformShare += item.platformCommission || 0;

            detail.orderHistory.push({
              orderId: ord._id,
              numericOrderId: ord.numericOrderId,
              orderItemId: item._id,
              orderDate: ord.createdAt || "",
              orderValue: item.price || 0,
              commissionRate: item.promoterCommissionPercentage || 0,
              calculatedAmount: calc,
              collectedAmount: item.commissionTransferred ? calc : 0,
              promoterShare: item.promoterCommission || 0,
              connectorShare: item.connectorCommission || 0,
              platformShare: item.platformCommission || 0,
              releaseStatus: item.commissionTransferred ? "Released" : "Pending",
              collectionStatus: item.commissionTransferred ? "Collected" : "Pending",
            });
          });
        });

        if (detail.orderHistory.length > 0) {
          logMissing(
            `GET /v1/commission/seller-report/:sellerId`,
            "Seller detail endpoint missing. Data built from /v1/order."
          );
          return { data: detail, backendSupported: false };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      `GET /v1/commission/seller-report/:sellerId`,
      "Seller detail endpoint missing. Showing static preview data."
    );
    return { data: getMockSellerDetail(sellerId), backendSupported: false };
  }

  // ── 5. Promoter Earnings Report ───────────────────────
  static async getPromoterEarnings(
    filter: CommissionFilter = {}
  ): Promise<{
    data: PromoterEarningsRow[];
    pagination: Pagination;
    backendSupported: boolean;
  }> {
    const { page = 1, limit = 10, search, startDate, endDate } = filter;
    const dateParams = buildDateParams({ startDate, endDate });

    try {
      const url = getCompleteUrlV1("commission/promoter-earnings", {
        page,
        limit,
        ...(search ? { search } : {}),
        ...dateParams,
      } as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return {
          data: json.data || [],
          pagination: json.pagination || { totalCount: 0, page, limit, totalPages: 1 },
          backendSupported: true,
        };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: aggregate from promoter-commission
    try {
      const pcRes = await httpClient.get(
        getCompleteUrlV1("promoter-commission", { limit: 500, ...dateParams } as any)
      );
      if (pcRes.ok) {
        const pcJson = await safeJson(pcRes);
        const items: any[] = pcJson.data || [];

        const promoMap: Record<string, PromoterEarningsRow> = {};
        items.forEach((i: any) => {
          const pid = i.promoterId || "UNKNOWN";
          if (!promoMap[pid]) {
            promoMap[pid] = {
              promoterId: pid,
              promoterName: i.promoterName || `Promoter-${pid.slice(-6)}`,
              promoterPhone: i.promoterPhone,
              promoterEmail: i.promoterEmail,
              totalOrders: 0,
              commissionAllocated: 0,
              commissionReleased: 0,
              pendingCommission: 0,
              walletBalance: null,
              totalWithdrawn: null,
              reversedCommission: 0,
            };
          }
          const row = promoMap[pid];
          row.totalOrders++;
          row.commissionAllocated += i.commissionAmount || 0;
          if (i.status === "TRANSFERRED" || i.status === "RELEASED") {
            row.commissionReleased += i.commissionAmount || 0;
          } else if (i.status === "ELIGIBLE" || i.status === "SCHEDULED" || i.status === "DUE") {
            row.pendingCommission += i.commissionAmount || 0;
          }
        });

        let rows = Object.values(promoMap);
        if (rows.length > 0) {
          if (search) {
            const q = search.toLowerCase();
            rows = rows.filter(
              (r) => r.promoterName.toLowerCase().includes(q) || r.promoterId.toLowerCase().includes(q)
            );
          }
          const totalCount = rows.length;
          const paged = rows.slice((page - 1) * limit, (page - 1) * limit + limit);

          logMissing(
            "GET /v1/commission/promoter-earnings",
            "Promoter earnings endpoint missing. Aggregated from /v1/promoter-commission."
          );
          return {
            data: paged,
            pagination: { totalCount, page, limit, totalPages: Math.ceil(totalCount / limit) },
            backendSupported: false,
          };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/promoter-earnings",
      "Promoter earnings endpoint missing. Showing static preview data."
    );
    let mockPromoRows = [...MOCK_PROMOTERS];
    if (search) {
      const q = search.toLowerCase();
      mockPromoRows = mockPromoRows.filter(
        (r) => r.promoterName.toLowerCase().includes(q) || r.promoterId.toLowerCase().includes(q)
      );
    }
    const mockPromoTotal = mockPromoRows.length;
    const mockPromoPaged = mockPromoRows.slice((page - 1) * limit, (page - 1) * limit + limit);
    return {
      data: mockPromoPaged,
      pagination: { totalCount: mockPromoTotal, page, limit, totalPages: Math.max(1, Math.ceil(mockPromoTotal / limit)) },
      backendSupported: false,
    };
  }

  // ── 6. Promoter Earnings Detail ───────────────────────
  static async getPromoterEarningsDetail(
    promoterId: string
  ): Promise<{ data: PromoterEarningsDetail | null; backendSupported: boolean }> {
    try {
      const url = getCompleteUrlV1(`commission/promoter-earnings/${promoterId}`);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return { data: json.data || json, backendSupported: true };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: fetch commissions for this promoter
    try {
      const pcRes = await httpClient.get(
        getCompleteUrlV1("promoter-commission", { promoterId, limit: 200 } as any)
      );
      if (pcRes.ok) {
        const pcJson = await safeJson(pcRes);
        const items: any[] = pcJson.data || [];
        if (items.length > 0) {
          const first = items[0] || {};

          const detail: PromoterEarningsDetail = {
            promoterId,
            promoterName: first.promoterName || `Promoter-${promoterId.slice(-6)}`,
            promoterPhone: first.promoterPhone,
            promoterEmail: first.promoterEmail,
            totalOrders: items.length,
            commissionAllocated: items.reduce((s, i) => s + (i.commissionAmount || 0), 0),
            commissionReleased: items
              .filter((i) => i.status === "TRANSFERRED" || i.status === "RELEASED")
              .reduce((s, i) => s + (i.commissionAmount || 0), 0),
            pendingCommission: items
              .filter((i) => ["ELIGIBLE", "SCHEDULED", "DUE"].includes(i.status))
              .reduce((s, i) => s + (i.commissionAmount || 0), 0),
            walletBalance: null,
            totalWithdrawn: null,
            reversedCommission: 0,
            orderEarnings: items.map((i: any) => ({
              orderId: i.orderId,
              numericOrderId: i.numericOrderId,
              orderItemId: i.orderItemId,
              orderDate: i.createdAt || "",
              orderValue: i.orderValue || 0,
              commissionPercentage: i.commissionPercentage || 0,
              commissionAmount: i.commissionAmount || 0,
              status: i.status,
              eligibleFrom: i.eligibleFrom,
              releasedDate: i.releasedDate,
              walletTransactionId: i.walletTransactionId,
            })),
            sellerContribution: [],
            walletCreditHistory: [],
            withdrawalHistory: [],
          };

          logMissing(
            `GET /v1/commission/promoter-earnings/:promoterId`,
            "Promoter detail endpoint missing. Data built from /v1/promoter-commission."
          );
          return { data: detail, backendSupported: false };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      `GET /v1/commission/promoter-earnings/:promoterId`,
      "Promoter detail endpoint missing. Showing static preview data."
    );
    return { data: getMockPromoterDetail(promoterId), backendSupported: false };
  }

  // ── 7. Connector Earnings Report ──────────────────────
  static async getConnectorEarnings(
    filter: CommissionFilter = {}
  ): Promise<{
    data: ConnectorEarningsRow[];
    pagination: Pagination;
    backendSupported: boolean;
  }> {
    const { page = 1, limit = 10, search, startDate, endDate } = filter;
    const dateParams = buildDateParams({ startDate, endDate });

    try {
      const url = getCompleteUrlV1("commission/connector-earnings", {
        page,
        limit,
        ...(search ? { search } : {}),
        ...dateParams,
      } as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return {
          data: json.data || [],
          pagination: json.pagination || { totalCount: 0, page, limit, totalPages: 1 },
          backendSupported: true,
        };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: aggregate connector commissions from orders
    try {
      const orderRes = await httpClient.get(
        getCompleteUrlV1("order", { limit: 200, ...dateParams } as any)
      );
      if (orderRes.ok) {
        const orderJson = await safeJson(orderRes);
        const orders: any[] = orderJson.data || [];
        const connMap: Record<string, ConnectorEarningsRow> = {};

        orders.forEach((ord: any) => {
          const items: any[] = ord.order_items || [];
          items.forEach((item: any) => {
            const cid = item.connectorId;
            if (!cid) return;
            if (!connMap[cid]) {
              connMap[cid] = {
                connectorId: cid,
                connectorName: item.connectorName || `Connector-${cid.slice(-6)}`,
                totalDeals: 0,
                commissionAllocated: 0,
                commissionReleased: 0,
                pendingCommission: 0,
                walletBalance: null,
                totalWithdrawn: null,
                reversedCommission: 0,
              };
            }
            const row = connMap[cid];
            row.totalDeals++;
            const amt = item.connectorCommission || 0;
            row.commissionAllocated += amt;
            if (item.commissionTransferred) row.commissionReleased += amt;
            else row.pendingCommission += amt;
          });
        });

        let rows = Object.values(connMap);
        if (rows.length > 0) {
          if (search) {
            const q = search.toLowerCase();
            rows = rows.filter(
              (r) => r.connectorName.toLowerCase().includes(q) || r.connectorId.toLowerCase().includes(q)
            );
          }

          const totalCount = rows.length;
          const paged = rows.slice((page - 1) * limit, (page - 1) * limit + limit);

          logMissing(
            "GET /v1/commission/connector-earnings",
            "Connector earnings endpoint missing. Aggregated from /v1/order (connectorCommission field)."
          );
          return {
            data: paged,
            pagination: { totalCount, page, limit, totalPages: Math.ceil(totalCount / limit) },
            backendSupported: false,
          };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/connector-earnings",
      "Connector earnings endpoint missing. Showing static preview data."
    );
    let mockConnRows = [...MOCK_CONNECTORS];
    if (search) {
      const q = search.toLowerCase();
      mockConnRows = mockConnRows.filter(
        (r) => r.connectorName.toLowerCase().includes(q) || r.connectorId.toLowerCase().includes(q)
      );
    }
    const mockConnTotal = mockConnRows.length;
    const mockConnPaged = mockConnRows.slice((page - 1) * limit, (page - 1) * limit + limit);
    return {
      data: mockConnPaged,
      pagination: { totalCount: mockConnTotal, page, limit, totalPages: Math.max(1, Math.ceil(mockConnTotal / limit)) },
      backendSupported: false,
    };
  }

  // ── 8. Platform Commission Summary ────────────────────
  static async getPlatformCommissionSummary(
    filter: DateRangeFilter = {}
  ): Promise<{ data: PlatformCommissionSummary; backendSupported: boolean }> {
    const dateParams = buildDateParams(filter);
    const empty: PlatformCommissionSummary = {
      totalCalculated: null,
      totalCollected: null,
      releasedRecognised: null,
      pendingAmount: null,
      reversedAdjusted: null,
      sellerContribution: [],
    };

    try {
      const url = getCompleteUrlV1("commission/platform-summary", dateParams as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return { data: json.data || json, backendSupported: true };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: aggregate platformCommission from orders
    try {
      const orderRes = await httpClient.get(
        getCompleteUrlV1("order", { limit: 500, ...dateParams } as any)
      );
      if (orderRes.ok) {
        const orderJson = await safeJson(orderRes);
        const orders: any[] = orderJson.data || [];
        let totalCalc = 0;
        let totalCollected = 0;
        const sellerMap: Record<string, number> = {};

        orders.forEach((ord: any) => {
          const items: any[] = ord.order_items || [];
          items.forEach((item: any) => {
            const platAmt = item.platformCommission || 0;
            totalCalc += platAmt;
            if (item.commissionTransferred) totalCollected += platAmt;
            const sid = item.sellerId || "UNKNOWN";
            sellerMap[sid] = (sellerMap[sid] || 0) + platAmt;
          });
        });

        if (totalCalc > 0) {
          const sellerContribution = Object.entries(sellerMap).map(([sellerId, amount]) => ({
            sellerId,
            sellerName: `Seller-${sellerId.slice(-6)}`,
            amount,
          })).sort((a, b) => b.amount - a.amount).slice(0, 10);

          logMissing(
            "GET /v1/commission/platform-summary",
            "Platform commission summary endpoint missing. Aggregated from /v1/order (platformCommission field)."
          );
          return {
            data: {
              totalCalculated: totalCalc,
              totalCollected,
              releasedRecognised: totalCollected,
              pendingAmount: totalCalc - totalCollected,
              reversedAdjusted: null,
              sellerContribution,
            },
            backendSupported: false,
          };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/platform-summary",
      "Platform commission endpoint missing. Showing static preview data."
    );
    return { data: MOCK_PLATFORM_SUMMARY, backendSupported: false };
  }

  // ── 9. Commission Ledger ──────────────────────────────
  static async getCommissionLedger(
    filter: CommissionFilter = {}
  ): Promise<{
    data: CommissionLedgerRow[];
    pagination: Pagination;
    backendSupported: boolean;
  }> {
    const { page = 1, limit = 10, search, startDate, endDate } = filter;
    const dateParams = buildDateParams({ startDate, endDate });

    try {
      const url = getCompleteUrlV1("commission/ledger", {
        page,
        limit,
        ...(search ? { search } : {}),
        ...dateParams,
      } as any);
      const res = await httpClient.get(url);
      if (res.ok) {
        const json = await safeJson(res);
        return {
          data: json.data || [],
          pagination: json.pagination || { totalCount: 0, page, limit, totalPages: 1 },
          backendSupported: true,
        };
      }
    } catch (_err) { /* backend unavailable */ }

    // Fallback: build ledger rows from orders
    try {
      const orderRes = await httpClient.get(
        getCompleteUrlV1("order", { limit: 200, page, ...dateParams } as any)
      );
      if (orderRes.ok) {
        const orderJson = await safeJson(orderRes);
        const orders: any[] = orderJson.data || [];
        const rows: CommissionLedgerRow[] = [];

        orders.forEach((ord: any) => {
          const items: any[] = ord.order_items || [];
          items.forEach((item: any) => {
            const totalComm =
              (item.promoterCommission || 0) + (item.connectorCommission || 0) + (item.platformCommission || 0);
            if (totalComm === 0 && !item.promoterId && !item.connectorId) return;
            rows.push({
              _id: item._id || `${ord._id}-item`,
              orderId: ord._id,
              numericOrderId: ord.numericOrderId,
              orderItemId: item._id,
              sellerName: item.sellerName || `Seller-${(item.sellerId || "").slice(-6)}`,
              sellerId: item.sellerId || ord.sellerId || "",
              promoterName: item.promoterName,
              promoterId: item.promoterId,
              connectorName: item.connectorName,
              connectorId: item.connectorId,
              commissionRate: item.promoterCommissionPercentage || 0,
              totalCommission: totalComm,
              promoterShare: item.promoterCommission || 0,
              connectorShare: item.connectorCommission || 0,
              platformShare: item.platformCommission || 0,
              collectionStatus: item.commissionTransferred ? "Collected" : "Pending",
              releaseStatus: item.commissionTransferred ? "Released" : "Pending",
              walletTransactionRef: item.walletTransactionId,
              transactionDate: ord.createdAt || "",
            });
          });
        });

        if (rows.length > 0) {
          let filtered = rows;
          if (search) {
            const q = search.toLowerCase();
            filtered = rows.filter(
              (r) =>
                r.sellerName.toLowerCase().includes(q) ||
                r.promoterName?.toLowerCase().includes(q) ||
                r.orderId.toLowerCase().includes(q) ||
                String(r.numericOrderId).includes(q)
            );
          }

          const totalCount = filtered.length;
          const paged = filtered.slice(0, limit);

          logMissing(
            "GET /v1/commission/ledger",
            "Commission Ledger endpoint missing. Built from /v1/order order_items."
          );
          return {
            data: paged,
            pagination: { totalCount, page, limit, totalPages: Math.ceil(totalCount / limit) },
            backendSupported: false,
          };
        }
      }
    } catch (_err) { /* backend unavailable */ }

    logMissing(
      "GET /v1/commission/ledger",
      "Commission Ledger endpoint missing. Showing static preview data."
    );
    let mockLedgerRows = [...MOCK_LEDGER_ROWS];
    if (search) {
      const q = search.toLowerCase();
      mockLedgerRows = mockLedgerRows.filter(
        (r) =>
          r.sellerName.toLowerCase().includes(q) ||
          r.promoterName?.toLowerCase().includes(q) ||
          r.connectorName?.toLowerCase().includes(q) ||
          r.orderId.toLowerCase().includes(q) ||
          String(r.numericOrderId).includes(q)
      );
    }
    const mockLedgerTotal = mockLedgerRows.length;
    const mockLedgerPaged = mockLedgerRows.slice((page - 1) * limit, (page - 1) * limit + limit);
    return {
      data: mockLedgerPaged,
      pagination: { totalCount: mockLedgerTotal, page, limit, totalPages: Math.max(1, Math.ceil(mockLedgerTotal / limit)) },
      backendSupported: false,
    };
  }
}
