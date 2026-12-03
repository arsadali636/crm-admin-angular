/**
 * PromoterEarningsDetail.tsx
 * ─────────────────────────────────────────────────────────
 * Per-promoter financial deep-dive with order earnings, seller
 * contribution, wallet credit history and withdrawal history.
 */

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Breadcrumb from "../components/Breadcrumb";
import {
  CommissionFinanceService,
  type PromoterEarningsDetail as PromoterEarningsDetailData,
} from "../services/CommissionFinanceService";
import { formatIndianCurrency } from "../utils/utils";
import { formatDateTime } from "../utils/formatters";
import { ArrowLeft, RefreshCw, Info } from "lucide-react";

const KPIBadge: React.FC<{ label: string; value: number | null; color: string; bg: string }> = ({ label, value, color, bg }) => (
  <div className={`rounded-xl p-4 ${bg}`}>
    <span className={`text-[10px] font-bold uppercase tracking-wider ${color} opacity-80 block`}>{label}</span>
    <span className={`text-lg font-black ${color}`}>
      {value === null ? "—" : formatIndianCurrency(value)}
    </span>
  </div>
);

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, string> = {
    TRANSFERRED: "bg-emerald-50 text-emerald-700",
    RELEASED: "bg-emerald-50 text-emerald-700",
    ELIGIBLE: "bg-blue-50 text-blue-700",
    SCHEDULED: "bg-indigo-50 text-indigo-700",
    DUE: "bg-amber-50 text-amber-700",
    ON_HOLD: "bg-red-50 text-red-700",
    NOT_ELIGIBLE: "bg-slate-100 text-slate-500",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${map[status] || "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
};

export const PromoterEarningsDetail: React.FC = () => {
  const { promoterId } = useParams<{ promoterId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PromoterEarningsDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);
  const [activeTab, setActiveTab] = useState<"orders" | "sellers" | "wallet" | "withdrawals">("orders");

  const fetchData = async () => {
    if (!promoterId) return;
    setLoading(true);
    const res = await CommissionFinanceService.getPromoterEarningsDetail(promoterId);
    setData(res.data);
    setPartialData(!res.backendSupported);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [promoterId]);

  const th = "text-left py-3 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap";
  const td = "py-3 px-4 text-xs text-slate-700";

  if (loading) {
    return (
      <div className="p-3 space-y-4">
        <div className="bg-white rounded-xl px-5 py-3 border border-slate-100 shadow-sm animate-pulse h-10" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="bg-white rounded-xl p-5 border border-slate-100 animate-pulse h-20" />)}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-3">
        <div className="bg-white rounded-xl p-10 text-center text-sm text-slate-400 border border-slate-100">
          Promoter data not found.
        </div>
      </div>
    );
  }

  const tabs = [
    { key: "orders", label: "Order-wise Earnings" },
    { key: "sellers", label: "Seller Contribution" },
    { key: "wallet", label: "Wallet Credits" },
    { key: "withdrawals", label: "Withdrawal History" },
  ] as const;

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-sm border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Finance Overview", to: "/finance/overview" },
          { label: "Promoter Earnings", to: "/finance/promoter-earnings" },
          { label: data.promoterName },
        ]} />
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer">
            <ArrowLeft size={13} /> Back
          </button>
          <button onClick={fetchData} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* Profile */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-white font-black text-xl flex-shrink-0">
            {data.promoterName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-black text-slate-800">{data.promoterName}</h2>
            <div className="flex flex-wrap gap-3 mt-2">
              <span className="text-xs text-slate-400">ID: <span className="text-slate-700 font-semibold font-mono">{data.promoterId}</span></span>
              {data.promoterEmail && <span className="text-xs text-slate-400">Email: <span className="text-slate-700">{data.promoterEmail}</span></span>}
              {data.promoterPhone && <span className="text-xs text-slate-400">Phone: <span className="text-slate-700">{data.promoterPhone}</span></span>}
              <span className="text-xs text-slate-400">Total Orders: <span className="text-slate-800 font-bold">{data.totalOrders}</span></span>
            </div>
          </div>
        </div>
      </div>

      {partialData && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
          <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <span>Partial data: Detailed promoter endpoint missing. Built from /v1/promoter-commission.</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPIBadge label="Commission Allocated" value={data.commissionAllocated} color="text-blue-800" bg="bg-blue-50" />
        <KPIBadge label="Commission Released" value={data.commissionReleased} color="text-teal-800" bg="bg-teal-50" />
        <KPIBadge label="Pending Commission" value={data.pendingCommission} color="text-amber-800" bg="bg-amber-50" />
        <KPIBadge label="Reversed Commission" value={data.reversedCommission} color="text-red-800" bg="bg-red-50" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
        <KPIBadge label="Wallet Balance" value={data.walletBalance} color="text-emerald-800" bg="bg-emerald-50" />
        <KPIBadge label="Total Withdrawn" value={data.totalWithdrawn} color="text-slate-700" bg="bg-slate-100" />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 flex flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-3.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === tab.key ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/40" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>Order ID</th>
                  <th className={th}>Date</th>
                  <th className={th}>Order Value</th>
                  <th className={th}>Rate %</th>
                  <th className={th}>Commission</th>
                  <th className={th}>Status</th>
                  <th className={th}>Eligible From</th>
                  <th className={th}>Released On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.orderEarnings.length === 0 ? (
                  <tr><td colSpan={8} className="py-10 text-center text-sm text-slate-400">No order earnings data.</td></tr>
                ) : data.orderEarnings.map((o) => (
                  <tr key={`${o.orderId}-${o.orderItemId}`} className="hover:bg-slate-50">
                    <td className={td}>
                      <button
                        onClick={() => window.open(`/orders/${o.orderId}`, "_blank")}
                        className="font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        {o.numericOrderId ? `#${o.numericOrderId}` : o.orderId.slice(-8)}
                      </button>
                    </td>
                    <td className={td}>{formatDateTime(o.orderDate)}</td>
                    <td className={`${td} font-semibold`}>{formatIndianCurrency(o.orderValue)}</td>
                    <td className={td}>{o.commissionPercentage}%</td>
                    <td className={`${td} font-bold text-blue-700`}>{formatIndianCurrency(o.commissionAmount)}</td>
                    <td className={td}><StatusPill status={o.status} /></td>
                    <td className={td}>{o.eligibleFrom ? formatDateTime(o.eligibleFrom) : "—"}</td>
                    <td className={td}>{o.releasedDate ? formatDateTime(o.releasedDate) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Seller Contribution Tab */}
        {activeTab === "sellers" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>#</th>
                  <th className={th}>Seller Name</th>
                  <th className={th}>Seller ID</th>
                  <th className={th}>Commission Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.sellerContribution.length === 0 ? (
                  <tr><td colSpan={4} className="py-10 text-center text-sm text-slate-400">
                    No seller contribution data. Requires dedicated backend endpoint.
                  </td></tr>
                ) : data.sellerContribution.map((s, idx) => (
                  <tr key={s.sellerId} className="hover:bg-slate-50">
                    <td className={`${td} text-slate-400`}>#{idx + 1}</td>
                    <td className={`${td} font-semibold text-slate-800`}>{s.sellerName}</td>
                    <td className={`${td} font-mono text-slate-400`}>{s.sellerId}</td>
                    <td className={`${td} font-bold text-blue-700`}>{formatIndianCurrency(s.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Wallet Credits Tab */}
        {activeTab === "wallet" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>Transaction ID</th>
                  <th className={th}>Date</th>
                  <th className={th}>Type</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Status</th>
                  <th className={th}>Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.walletCreditHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                      No wallet credit history available. Requires <strong className="text-slate-600">GET /v1/wallet/history?userId=:promoterId</strong>.
                    </td>
                  </tr>
                ) : data.walletCreditHistory.map((t) => (
                  <tr key={t.transactionId} className="hover:bg-slate-50">
                    <td className={`${td} font-mono text-[10px]`}>{t.transactionId}</td>
                    <td className={td}>{formatDateTime(t.date)}</td>
                    <td className={td}>{t.type}</td>
                    <td className={`${td} font-bold text-emerald-700`}>+{formatIndianCurrency(t.amount)}</td>
                    <td className={td}><StatusPill status={t.status} /></td>
                    <td className={`${td} text-slate-500`}>{t.reference || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Withdrawals Tab */}
        {activeTab === "withdrawals" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>Request ID</th>
                  <th className={th}>Date</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Mode</th>
                  <th className={th}>UTR</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.withdrawalHistory.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-sm text-slate-400">No withdrawal history available.</td></tr>
                ) : data.withdrawalHistory.map((w) => (
                  <tr key={w.requestId} className="hover:bg-slate-50">
                    <td className={`${td} font-mono text-[10px]`}>{w.requestId.slice(-10)}</td>
                    <td className={td}>{formatDateTime(w.requestDate)}</td>
                    <td className={`${td} font-bold`}>{formatIndianCurrency(w.amount)}</td>
                    <td className={td}>{w.paymentMode || "—"}</td>
                    <td className={td}>{w.utrNumber || "—"}</td>
                    <td className={td}>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        w.status === "accept" ? "bg-emerald-50 text-emerald-700"
                        : w.status === "reject" ? "bg-red-50 text-red-700"
                        : "bg-amber-50 text-amber-700"
                      }`}>{w.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
