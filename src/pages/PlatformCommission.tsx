/**
 * PlatformCommission.tsx
 * ─────────────────────────────────────────────────────────
 * Lottmart Platform's own commission share report.
 * Clearly separate from promoter/connector allocation.
 */

import React, { useState, useEffect, useCallback } from "react";
import Breadcrumb from "../components/Breadcrumb";
import {
  CommissionFinanceService,
  PlatformCommissionSummary,
  DateRangeFilter,
} from "../services/CommissionFinanceService";
import { formatIndianCurrency } from "../utils/utils";
import { RefreshCw, Info, Calendar, TrendingUp, CheckCircle2, Clock, RotateCcw, Building2 } from "lucide-react";

const PRESETS = [
  { key: "today", label: "Today" },
  { key: "last7", label: "Last 7 Days" },
  { key: "last30", label: "Last 30 Days" },
  { key: "thisMonth", label: "This Month" },
  { key: "custom", label: "Custom" },
] as const;
type Preset = (typeof PRESETS)[number]["key"];

const KPICard: React.FC<{
  label: string;
  value: number | null;
  note: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  border: string;
}> = ({ label, value, note, icon, color, bg, border }) => (
  <div className={`bg-white rounded-2xl p-5 border ${border} shadow-sm flex flex-col gap-3`}>
    <div className="flex items-start justify-between">
      <div className="space-y-1 flex-1 min-w-0">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{label}</span>
        {value === null ? (
          <span className="text-lg font-black text-slate-300">—</span>
        ) : (
          <h3 className="text-xl font-black text-slate-800">{formatIndianCurrency(value)}</h3>
        )}
        <p className="text-[9px] text-slate-400">{note}</p>
      </div>
      <div className={`w-10 h-10 rounded-xl ${bg} ${color} flex items-center justify-center flex-shrink-0 ml-2`}>
        {icon}
      </div>
    </div>
  </div>
);

export const PlatformCommission: React.FC = () => {
  const [preset, setPreset] = useState<Preset>("thisMonth");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<PlatformCommissionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);

  const buildFilter = useCallback((): DateRangeFilter => {
    if (preset === "custom") return { startDate, endDate };
    return { preset: preset as any };
  }, [preset, startDate, endDate]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const res = await CommissionFinanceService.getPlatformCommissionSummary(buildFilter());
    setData(res.data);
    setPartialData(!res.backendSupported);
    setLoading(false);
  }, [buildFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const th = "text-left py-3 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider";
  const td = "py-3 px-4 text-xs text-slate-700";

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Finance Overview", to: "/finance/overview" },
          { label: "Platform Commission", to: "/finance/platform-commission" },
        ]} />
        <button onClick={fetchData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer">
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Header + Presets */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <Building2 size={18} />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-800">Platform Commission</h1>
            <p className="text-xs text-slate-500 mt-0.5">Lottmart's own share from orders – separate from promoter and connector allocations</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.key} onClick={() => setPreset(p.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                preset === p.key ? "bg-blue-600 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:border-blue-300"
              }`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {preset === "custom" && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <Calendar size={15} className="text-slate-400" />
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 font-medium">From</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-blue-400" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 font-medium">To</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-blue-400" />
          </div>
          <button onClick={fetchData} disabled={!startDate || !endDate}
            className="px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer">
            Apply
          </button>
        </div>
      )}

      {/* Disclaimer */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-800 flex items-start gap-2">
        <Info size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
        <span>
          <strong>Important:</strong> Platform Commission is Lottmart's own share only. It does not include promoter or connector allocations.
          Total = Promoter + Connector + Platform.
        </span>
      </div>

      {partialData && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
          <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <span>Partial data: Platform commission summary aggregated from Order API (platformCommission field on order items).</span>
        </div>
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-100 animate-pulse h-28" />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <KPICard label="Total Platform Commission Calculated" value={data.totalCalculated}
            note="Sum of platformCommission on all order items" icon={<TrendingUp size={18} />}
            color="text-rose-600" bg="bg-rose-50" border="border-rose-100" />
          <KPICard label="Platform Commission Collected" value={data.totalCollected}
            note="Actually debited / confirmed collected" icon={<CheckCircle2 size={18} />}
            color="text-emerald-600" bg="bg-emerald-50" border="border-emerald-100" />
          <KPICard label="Platform Share Released / Recognised" value={data.releasedRecognised}
            note="Credited/recognised per existing records" icon={<CheckCircle2 size={18} />}
            color="text-teal-600" bg="bg-teal-50" border="border-teal-100" />
          <KPICard label="Pending Amount" value={data.pendingAmount}
            note="Calculated but not yet collected" icon={<Clock size={18} />}
            color="text-amber-600" bg="bg-amber-50" border="border-amber-100" />
          <KPICard label="Reversed / Adjusted Amount" value={data.reversedAdjusted}
            note="Commission reversed or adjusted" icon={<RotateCcw size={18} />}
            color="text-slate-600" bg="bg-slate-100" border="border-slate-200" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-10 text-center text-sm text-slate-400 border border-slate-100">
          No platform commission data available.
        </div>
      )}

      {/* Top Sellers by Platform Commission */}
      {!loading && data && data.sellerContribution.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-700">Seller-wise Platform Commission Contribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">Top sellers contributing to Lottmart platform earnings</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className={th}>#</th>
                  <th className={th}>Seller Name</th>
                  <th className={th}>Seller ID</th>
                  <th className={th}>Platform Commission</th>
                  <th className={th}>Share %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.sellerContribution.map((s, idx) => {
                  const total = data.totalCalculated || 1;
                  const pct = Math.round((s.amount / total) * 100);
                  return (
                    <tr key={s.sellerId} className="hover:bg-slate-50">
                      <td className={`${td} text-slate-400`}>#{idx + 1}</td>
                      <td className={`${td} font-semibold text-slate-800`}>{s.sellerName}</td>
                      <td className={`${td} font-mono text-[10px] text-slate-400`}>{s.sellerId}</td>
                      <td className={`${td} font-bold text-rose-700`}>{formatIndianCurrency(s.amount)}</td>
                      <td className={td}>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-rose-400 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] text-slate-500 font-semibold">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
