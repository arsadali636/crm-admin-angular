/**
 * FinanceOverview.tsx
 * ─────────────────────────────────────────────────────────
 * Super Admin Finance Intelligence – Overview Dashboard
 * Matches existing Lottmart CRM design language exactly.
 */

import React, { useState, useEffect, useCallback } from "react";
import Breadcrumb from "../components/Breadcrumb";
import {
  CommissionFinanceService,
  FinanceOverviewKPIs,
  FinanceOverviewCharts,
  TrendPoint,
  DateRangeFilter,
} from "../services/CommissionFinanceService";
import {
  TrendingUp,
  TrendingDown,
  Percent,
  Wallet,
  Users,
  ArrowDownCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Calendar,
  Info,
} from "lucide-react";
import { formatIndianCurrency } from "../utils/utils";

// ─── Date Preset Button ───────────────────────────────
const PRESETS = [
  { key: "today", label: "Today" },
  { key: "last7", label: "Last 7 Days" },
  { key: "last30", label: "Last 30 Days" },
  { key: "thisMonth", label: "This Month" },
  { key: "custom", label: "Custom" },
] as const;

type Preset = (typeof PRESETS)[number]["key"];

// ─── KPI Card ─────────────────────────────────────────
interface KPICardProps {
  label: string;
  value: number | null;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
  note?: string;
}

const KPICard: React.FC<KPICardProps> = ({ label, value, icon, color, bgColor, borderColor, note }) => (
  <div className={`bg-white rounded-2xl p-5 border ${borderColor} shadow-sm flex flex-col gap-3`}>
    <div className="flex items-start justify-between">
      <div className="space-y-1 flex-1 min-w-0">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{label}</span>
        {value === null ? (
          <span className="text-lg font-black text-slate-300">—</span>
        ) : (
          <h3 className="text-xl font-black text-slate-800 truncate">{formatIndianCurrency(value)}</h3>
        )}
        {note && <p className="text-[9px] text-slate-400 font-medium">{note}</p>}
      </div>
      <div className={`w-10 h-10 rounded-xl ${bgColor} ${color} flex items-center justify-center flex-shrink-0 ml-2`}>
        {icon}
      </div>
    </div>
  </div>
);

// ─── Count Card ───────────────────────────────────────
const CountCard: React.FC<{ label: string; value: number | null; icon: React.ReactNode; bgColor: string; color: string }> = ({
  label,
  value,
  icon,
  bgColor,
  color,
}) => (
  <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
    <div className={`w-11 h-11 rounded-xl ${bgColor} ${color} flex items-center justify-center flex-shrink-0`}>
      {icon}
    </div>
    <div>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{label}</span>
      {value === null ? (
        <span className="text-lg font-black text-slate-300">—</span>
      ) : (
        <span className="text-xl font-black text-slate-800">{value.toLocaleString("en-IN")}</span>
      )}
    </div>
  </div>
);

// ─── Mini SVG Line Chart ──────────────────────────────
const MiniLineChart: React.FC<{ data: TrendPoint[]; color: string }> = ({ data, color }) => {
  if (!data.length) return <div className="flex items-center justify-center h-24 text-xs text-slate-400">No data</div>;
  const max = Math.max(...data.map((d) => d.value), 1);
  const W = 280;
  const H = 80;
  const pts = data.map((d, i) => ({
    x: (i / Math.max(data.length - 1, 1)) * W,
    y: H - (d.value / max) * H * 0.9,
  }));
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const fillPath = `${path} L${pts[pts.length - 1].x},${H} L0,${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillPath} fill={`url(#grad-${color})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="white" stroke={color} strokeWidth="1.5" />
      ))}
    </svg>
  );
};

// ─── Horizontal Bar ──────────────────────────────────
const HBar: React.FC<{ label: string; amount: number; total: number; color: string }> = ({
  label,
  amount,
  total,
  color,
}) => {
  const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px] font-semibold text-slate-700">
        <span className="capitalize">{label}</span>
        <span className="text-slate-400">{pct}% · {formatIndianCurrency(amount)}</span>
      </div>
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

// ─── Backend Notice Banner ────────────────────────────
const BackendNotice: React.FC<{ show: boolean }> = ({ show }) =>
  show ? (
    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
      <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
      <span>
        <strong>Static Preview Mode:</strong> Backend commission endpoints are not yet deployed — showing sample preview data.
        Once APIs are ready, live backend data will load automatically.
      </span>
    </div>
  ) : null;

// ════════════════════════════════════════════════════════
//  Main Component
// ════════════════════════════════════════════════════════
export const FinanceOverview: React.FC = () => {
  const [preset, setPreset] = useState<Preset>("thisMonth");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [kpis, setKpis] = useState<FinanceOverviewKPIs | null>(null);
  const [charts, setCharts] = useState<FinanceOverviewCharts | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);

  const buildFilter = useCallback((): DateRangeFilter => {
    if (preset === "custom") return { startDate, endDate };
    return { preset: preset as any };
  }, [preset, startDate, endDate]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setChartsLoading(true);
    const filter = buildFilter();

    const [kpiRes, chartRes] = await Promise.all([
      CommissionFinanceService.getFinanceOverviewKPIs(filter),
      CommissionFinanceService.getFinanceOverviewCharts(filter),
    ]);

    setKpis(kpiRes.data);
    setCharts(chartRes.data);
    setPartialData(!kpiRes.backendSupported || !chartRes.backendSupported);
    setLoading(false);
    setChartsLoading(false);
  }, [buildFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const kpiCards: KPICardProps[] = kpis
    ? [
        {
          label: "Total Calculated Commission",
          value: kpis.totalCalculatedCommission,
          icon: <TrendingUp size={18} strokeWidth={2.2} />,
          color: "text-violet-600",
          bgColor: "bg-violet-50",
          borderColor: "border-violet-100",
          note: "Commission calculated from all seller orders",
        },
        {
          label: "Actually Collected / Debited",
          value: kpis.totalCollectedCommission,
          icon: <CheckCircle2 size={18} strokeWidth={2.2} />,
          color: "text-emerald-600",
          bgColor: "bg-emerald-50",
          borderColor: "border-emerald-100",
          note: "Commission actually debited from sellers",
        },
        {
          label: "Collection Pending",
          value: kpis.collectionPending,
          icon: <Clock size={18} strokeWidth={2.2} />,
          color: "text-amber-600",
          bgColor: "bg-amber-50",
          borderColor: "border-amber-100",
          note: "Calculated but not yet debited",
        },
        {
          label: "Promoter Commission",
          value: kpis.promoterCommission,
          icon: <Percent size={18} strokeWidth={2.2} />,
          color: "text-blue-600",
          bgColor: "bg-blue-50",
          borderColor: "border-blue-100",
          note: "Total allocated to Promoters",
        },
        {
          label: "Connector Commission",
          value: kpis.connectorCommission,
          icon: <Users size={18} strokeWidth={2.2} />,
          color: "text-indigo-600",
          bgColor: "bg-indigo-50",
          borderColor: "border-indigo-100",
          note: "Total allocated to Connectors",
        },
        {
          label: "Platform Commission",
          value: kpis.platformCommission,
          icon: <TrendingDown size={18} strokeWidth={2.2} />,
          color: "text-rose-600",
          bgColor: "bg-rose-50",
          borderColor: "border-rose-100",
          note: "Lottmart's own share from orders",
        },
        {
          label: "Commission Released to Wallet",
          value: kpis.commissionReleasedToWallet,
          icon: <Wallet size={18} strokeWidth={2.2} />,
          color: "text-teal-600",
          bgColor: "bg-teal-50",
          borderColor: "border-teal-100",
          note: "Actually credited into user wallets",
        },
        {
          label: "Total Withdrawn",
          value: kpis.totalWithdrawn,
          icon: <ArrowDownCircle size={18} strokeWidth={2.2} />,
          color: "text-slate-600",
          bgColor: "bg-slate-100",
          borderColor: "border-slate-200",
          note: "Successfully completed withdrawals",
        },
        {
          label: "Pending Withdrawals",
          value: kpis.pendingWithdrawals,
          icon: <AlertCircle size={18} strokeWidth={2.2} />,
          color: "text-orange-600",
          bgColor: "bg-orange-50",
          borderColor: "border-orange-100",
          note: "Withdrawal requests awaiting approval",
        },
      ]
    : [];

  const rolePalette = ["bg-blue-500", "bg-indigo-400", "bg-violet-400", "bg-teal-400"];

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "Wallet Module", to: "/wallet/dashboard" },
            { label: "Finance Overview", to: "/finance/overview" },
          ]}
        />
        <button
          onClick={fetchData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-all cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-800">Finance Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete commission & financial intelligence for Lottmart Super Admin
          </p>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                preset === p.key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-blue-300"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Range */}
      {preset === "custom" && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <Calendar size={15} className="text-slate-400" />
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 font-medium">From</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 font-medium">To</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-400"
            />
          </div>
          <button
            onClick={fetchData}
            disabled={!startDate || !endDate}
            className="px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            Apply
          </button>
        </div>
      )}

      <BackendNotice show={partialData} />

      {/* KPI Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm animate-pulse">
              <div className="h-3 bg-slate-100 rounded w-1/2 mb-3" />
              <div className="h-6 bg-slate-100 rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpiCards.map((card) => (
            <KPICard key={card.label} {...card} />
          ))}
        </div>
      )}

      {/* Count Cards */}
      {!loading && kpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CountCard
            label="Active Promoters"
            value={kpis.activePromoters}
            icon={<Users size={18} strokeWidth={2.2} />}
            bgColor="bg-blue-50"
            color="text-blue-600"
          />
          <CountCard
            label="Active Connectors"
            value={kpis.activeConnectors}
            icon={<Users size={18} strokeWidth={2.2} />}
            bgColor="bg-indigo-50"
            color="text-indigo-600"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Commission Generation Trend */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Commission Generation Trend
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">Monthly calculated commission</p>
          {chartsLoading ? (
            <div className="h-20 bg-slate-50 animate-pulse rounded-lg" />
          ) : (
            <>
              <MiniLineChart data={charts?.commissionGenerationTrend || []} color="#2563eb" />
              <div className="flex justify-between mt-2">
                {(charts?.commissionGenerationTrend || []).map((d, i) => (
                  <span key={i} className="text-[10px] text-slate-400">{d.label}</span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Commission Collection Trend */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Commission Collection Trend
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">Monthly actually collected/debited</p>
          {chartsLoading ? (
            <div className="h-20 bg-slate-50 animate-pulse rounded-lg" />
          ) : (
            <>
              <MiniLineChart data={charts?.commissionCollectionTrend || []} color="#10b981" />
              <div className="flex justify-between mt-2">
                {(charts?.commissionCollectionTrend || []).map((d, i) => (
                  <span key={i} className="text-[10px] text-slate-400">{d.label}</span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Distribution + Top Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Role Distribution */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Commission Distribution by Role
          </h3>
          <p className="text-[11px] text-slate-400 mb-5">Promoter vs Connector vs Platform</p>
          {chartsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-6 bg-slate-50 animate-pulse rounded" />
              ))}
            </div>
          ) : charts?.roleDistribution?.length ? (
            <div className="space-y-4">
              {charts.roleDistribution.map((item, idx) => {
                const total = charts.roleDistribution.reduce((s, r) => s + r.amount, 0);
                return (
                  <HBar
                    key={item.role}
                    label={item.role}
                    amount={item.amount}
                    total={total}
                    color={rolePalette[idx % rolePalette.length]}
                  />
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-slate-400 text-center py-8">No distribution data available</div>
          )}
        </div>

        {/* Top Sellers */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Top Commission-Contributing Sellers
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">Sellers generating the most commission</p>
          {chartsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 bg-slate-50 animate-pulse rounded" />
              ))}
            </div>
          ) : charts?.topSellersByCommission?.length ? (
            <div className="divide-y divide-slate-50">
              {charts.topSellersByCommission.map((s, idx) => (
                <div key={s.sellerId} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-300 w-5">#{idx + 1}</span>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{s.sellerName}</p>
                      <span className="text-[10px] text-slate-400">{s.sellerId}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">{formatIndianCurrency(s.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-400 text-center py-8">No seller data available</div>
          )}
        </div>
      </div>

      {/* Promoter vs Connector */}
      {!chartsLoading && charts?.promoterVsConnector?.length ? (
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Promoter vs Connector Earnings
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">Monthly comparison</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left pb-2 text-slate-400 font-semibold">Period</th>
                  <th className="text-right pb-2 text-blue-500 font-semibold">Promoter</th>
                  <th className="text-right pb-2 text-indigo-500 font-semibold">Connector</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {charts.promoterVsConnector.map((r) => (
                  <tr key={r.label}>
                    <td className="py-2 text-slate-700 font-medium">{r.label}</td>
                    <td className="py-2 text-right font-bold text-blue-600">{formatIndianCurrency(r.promoter)}</td>
                    <td className="py-2 text-right font-bold text-indigo-600">{formatIndianCurrency(r.connector)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
};
