/**
 * SellerCommissionDetail.tsx
 * ─────────────────────────────────────────────────────────
 * Per-seller financial deep-dive: profile, KPIs, order history,
 * transaction history. All financial distinctions preserved.
 */

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Breadcrumb from "../components/Breadcrumb";
import {
  CommissionFinanceService,
  SellerCommissionDetail,
} from "../services/CommissionFinanceService";
import { formatIndianCurrency } from "../utils/utils";
import { formatDateTime, formatCurrency } from "../utils/formatters";
import {
  ArrowLeft,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Clock,
  Users,
  Percent,
  Wallet,
  Info,
} from "lucide-react";

const KPIBadge: React.FC<{
  label: string;
  value: number;
  color: string;
  bg: string;
}> = ({ label, value, color, bg }) => (
  <div className={`rounded-xl p-4 ${bg} flex flex-col gap-1`}>
    <span className={`text-[10px] font-bold uppercase tracking-wider ${color} opacity-80`}>{label}</span>
    <span className={`text-lg font-black ${color}`}>{formatIndianCurrency(value)}</span>
  </div>
);

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, string> = {
    Released: "bg-emerald-50 text-emerald-700",
    Collected: "bg-emerald-50 text-emerald-700",
    Pending: "bg-amber-50 text-amber-700",
    Reversed: "bg-red-50 text-red-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${map[status] || "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
};

export const SellerCommissionDetail: React.FC = () => {
  const { sellerId } = useParams<{ sellerId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<SellerCommissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);
  const [activeTab, setActiveTab] = useState<"orders" | "transactions">("orders");

  const fetchData = async () => {
    if (!sellerId) return;
    setLoading(true);
    const res = await CommissionFinanceService.getSellerCommissionDetail(sellerId);
    setData(res.data);
    setPartialData(!res.backendSupported);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [sellerId]);

  const th = "text-left py-3 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap";
  const td = "py-3 px-4 text-xs text-slate-700";

  if (loading) {
    return (
      <div className="p-3 space-y-6">
        <div className="bg-white rounded-xl px-5 py-3 border border-slate-100 shadow-sm animate-pulse h-10" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-xl p-5 border border-slate-100 animate-pulse h-20" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-3">
        <div className="bg-white rounded-xl p-10 text-center text-sm text-slate-400 border border-slate-100">
          Seller commission data not found.
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "Finance Overview", to: "/finance/overview" },
            { label: "Seller Commission", to: "/finance/seller-commission" },
            { label: data.sellerName },
          ]}
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            <ArrowLeft size={13} /> Back
          </button>
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* Seller Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-black text-xl flex-shrink-0">
            {data.sellerName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-black text-slate-800">{data.sellerName}</h2>
            {data.businessName && <p className="text-sm text-slate-500">{data.businessName}</p>}
            <div className="flex flex-wrap gap-3 mt-2">
              <span className="text-xs text-slate-400">ID: <span className="text-slate-700 font-semibold">{data.sellerId}</span></span>
              {data.sellerEmail && <span className="text-xs text-slate-400">Email: <span className="text-slate-700">{data.sellerEmail}</span></span>}
              {data.sellerPhone && <span className="text-xs text-slate-400">Phone: <span className="text-slate-700">{data.sellerPhone}</span></span>}
            </div>
          </div>
        </div>
      </div>

      {/* Partial Notice */}
      {partialData && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
          <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <span>Partial data: Detailed seller commission endpoint pending backend implementation.</span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPIBadge label="Calculated Commission" value={data.calculatedCommission} color="text-violet-800" bg="bg-violet-50" />
        <KPIBadge label="Actually Collected" value={data.collectedCommission} color="text-emerald-800" bg="bg-emerald-50" />
        <KPIBadge label="Collection Pending" value={data.collectionPending} color="text-amber-800" bg="bg-amber-50" />
        <KPIBadge label="Commission Released" value={data.commissionReleased} color="text-teal-800" bg="bg-teal-50" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPIBadge label="Promoter Allocation" value={data.promoterShare} color="text-blue-800" bg="bg-blue-50" />
        <KPIBadge label="Connector Allocation" value={data.connectorShare} color="text-indigo-800" bg="bg-indigo-50" />
        <KPIBadge label="Platform Allocation" value={data.platformShare} color="text-rose-800" bg="bg-rose-50" />
        <KPIBadge label="Commission Reversed" value={data.commissionReversed} color="text-slate-700" bg="bg-slate-100" />
      </div>

      {/* Total Orders Summary */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-5 py-3 flex items-center gap-2">
        <TrendingUp size={14} className="text-blue-500" />
        <span className="text-xs text-slate-700 font-semibold">Total Orders with Commission:</span>
        <span className="text-sm font-black text-slate-800">{data.totalOrders}</span>
      </div>

      {/* Tab Switcher */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 flex">
          {(["orders", "transactions"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === tab
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/40"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab === "orders" ? "Order-wise Commission History" : "Collection / Debit Transactions"}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>Order ID</th>
                  <th className={th}>Date</th>
                  <th className={th}>Order Value</th>
                  <th className={th}>Rate %</th>
                  <th className={th}>Calculated</th>
                  <th className={th}>Collected</th>
                  <th className={th}>Promoter</th>
                  <th className={th}>Connector</th>
                  <th className={th}>Platform</th>
                  <th className={th}>Collection</th>
                  <th className={th}>Release</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.orderHistory.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-sm text-slate-400">
                      No order commission history available.
                    </td>
                  </tr>
                ) : (
                  data.orderHistory.map((o) => (
                    <tr key={`${o.orderId}-${o.orderItemId}`} className="hover:bg-slate-50">
                      <td className={td}>
                        <div>
                          <button
                            onClick={() => window.open(`/orders/${o.orderId}`, "_blank")}
                            className="font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            {o.numericOrderId ? `#${o.numericOrderId}` : o.orderId.slice(-8)}
                          </button>
                          {o.orderItemId && <div className="text-[10px] text-slate-400">{o.orderItemId.slice(-8)}</div>}
                        </div>
                      </td>
                      <td className={td}>{formatDateTime(o.orderDate)}</td>
                      <td className={`${td} font-semibold`}>{formatIndianCurrency(o.orderValue)}</td>
                      <td className={td}>{o.commissionRate}%</td>
                      <td className={`${td} font-bold text-violet-700`}>{formatIndianCurrency(o.calculatedAmount)}</td>
                      <td className={`${td} font-bold text-emerald-600`}>{formatIndianCurrency(o.collectedAmount)}</td>
                      <td className={`${td} text-blue-600`}>{formatIndianCurrency(o.promoterShare)}</td>
                      <td className={`${td} text-indigo-600`}>{formatIndianCurrency(o.connectorShare)}</td>
                      <td className={`${td} text-rose-600`}>{formatIndianCurrency(o.platformShare)}</td>
                      <td className={td}><StatusBadge status={o.collectionStatus} /></td>
                      <td className={td}><StatusBadge status={o.releaseStatus} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Transactions Tab */}
        {activeTab === "transactions" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>Transaction ID</th>
                  <th className={th}>Date</th>
                  <th className={th}>Type</th>
                  <th className={th}>Direction</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Status</th>
                  <th className={th}>Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.transactionHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                      No transaction history available. Requires wallet transaction endpoint.
                    </td>
                  </tr>
                ) : (
                  data.transactionHistory.map((t) => (
                    <tr key={t.transactionId} className="hover:bg-slate-50">
                      <td className={`${td} font-mono text-xs`}>{t.transactionId.slice(-10)}</td>
                      <td className={td}>{formatDateTime(t.date)}</td>
                      <td className={td}>{t.type}</td>
                      <td className={td}>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.direction === "credit" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                          {t.direction}
                        </span>
                      </td>
                      <td className={`${td} font-bold ${t.direction === "credit" ? "text-emerald-700" : "text-red-700"}`}>
                        {t.direction === "credit" ? "+" : "−"}{formatIndianCurrency(t.amount)}
                      </td>
                      <td className={td}><StatusBadge status={t.status} /></td>
                      <td className={`${td} text-slate-400`}>{t.reference || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
