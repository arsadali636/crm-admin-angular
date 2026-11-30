/**
 * SellerCommissionReport.tsx
 * ─────────────────────────────────────────────────────────
 * Dedicated seller-wise commission financial report.
 * Clearly distinguishes: Calculated vs Collected vs Pending.
 */

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumb from "../components/Breadcrumb";
import PaginationControl from "../components/PaginationControl";
import {
  CommissionFinanceService,
  SellerCommissionRow,
  CommissionFilter,
} from "../services/CommissionFinanceService";
import { formatIndianCurrency } from "../utils/utils";
import {
  Search,
  RefreshCw,
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Info,
  Calendar,
} from "lucide-react";

type SortField = keyof Pick<
  SellerCommissionRow,
  "sellerName" | "totalOrders" | "calculatedCommission" | "collectedCommission" | "collectionPending"
>;
type SortDir = "asc" | "desc";

const StatusPill: React.FC<{ label: string; color: string }> = ({ label, color }) => (
  <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${color}`}>{label}</span>
);

export const SellerCommissionReport: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [rows, setRows] = useState<SellerCommissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalCount: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [sortField, setSortField] = useState<SortField>("calculatedCommission");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(
    async (page = 1) => {
      setLoading(true);
      const filter: CommissionFilter = {
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };
      const res = await CommissionFinanceService.getSellerCommissionReport(filter);
      setRows(res.data);
      setPagination(res.pagination);
      setPartialData(!res.backendSupported);
      setLoading(false);
    },
    [debouncedSearch, startDate, endDate]
  );

  useEffect(() => {
    setCurrentPage(1);
    fetchData(1);
  }, [debouncedSearch, startDate, endDate, fetchData]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchData(page);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const sortedRows = [...rows].sort((a, b) => {
    const av = a[sortField];
    const bv = b[sortField];
    const cmp =
      typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return sortDir === "asc" ? cmp : -cmp;
  });

  const SortIcon: React.FC<{ field: SortField }> = ({ field }) => {
    if (sortField !== field) return <ArrowUpDown size={12} className="text-slate-300" />;
    return sortDir === "asc" ? (
      <ArrowUp size={12} className="text-blue-500" />
    ) : (
      <ArrowDown size={12} className="text-blue-500" />
    );
  };

  const th = "text-left py-3 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap";
  const td = "py-3 px-4 text-xs text-slate-700";

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "Wallet Module", to: "/wallet/dashboard" },
            { label: "Finance Overview", to: "/finance/overview" },
            { label: "Seller Commission Report", to: "/finance/seller-commission" },
          ]}
        />
        <button
          onClick={() => fetchData(currentPage)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-all cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-slate-800">Seller Commission Report</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Seller-wise breakdown: Calculated vs Collected vs Pending commission
        </p>
      </div>

      {/* Partial Data Notice */}
      {partialData && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
          <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <span>
            Partial data: Dedicated seller commission endpoint is pending. Data aggregated from Order API.
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search seller name or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none focus:border-blue-400 transition"
          />
        </div>
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-400"
          />
          <span className="text-slate-400 text-xs">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-400"
          />
        </div>
        {(search || startDate || endDate) && (
          <button
            onClick={() => { setSearch(""); setStartDate(""); setEndDate(""); }}
            className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className={th}>#</th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("sellerName")}>
                  <span className="flex items-center gap-1">Seller Name <SortIcon field="sellerName" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("totalOrders")}>
                  <span className="flex items-center gap-1">Orders <SortIcon field="totalOrders" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("calculatedCommission")}>
                  <span className="flex items-center gap-1">Calculated <SortIcon field="calculatedCommission" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("collectedCommission")}>
                  <span className="flex items-center gap-1">Collected <SortIcon field="collectedCommission" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("collectionPending")}>
                  <span className="flex items-center gap-1">Pending <SortIcon field="collectionPending" /></span>
                </th>
                <th className={th}>Promoter Share</th>
                <th className={th}>Connector Share</th>
                <th className={th}>Platform Share</th>
                <th className={th}>Released</th>
                <th className={th}>Reversed</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 12 }).map((__, j) => (
                      <td key={j} className={td}>
                        <div className="h-3 bg-slate-100 rounded w-16" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-sm text-slate-400">
                    No seller commission data found.
                  </td>
                </tr>
              ) : (
                sortedRows.map((row, idx) => {
                  const pendingPct =
                    row.calculatedCommission > 0
                      ? Math.round((row.collectionPending / row.calculatedCommission) * 100)
                      : 0;
                  return (
                    <tr key={row.sellerId} className="hover:bg-slate-50 transition-colors">
                      <td className={`${td} text-slate-400 font-medium`}>
                        {(currentPage - 1) * 10 + idx + 1}
                      </td>
                      <td className={td}>
                        <div>
                          <p className="font-bold text-slate-800">{row.sellerName}</p>
                          <span className="text-[10px] text-slate-400">{row.sellerId}</span>
                        </div>
                      </td>
                      <td className={`${td} font-semibold text-slate-700`}>{row.totalOrders}</td>
                      <td className={`${td} font-bold text-violet-700`}>
                        {formatIndianCurrency(row.calculatedCommission)}
                      </td>
                      <td className={`${td} font-bold text-emerald-600`}>
                        {formatIndianCurrency(row.collectedCommission)}
                      </td>
                      <td className={td}>
                        <div className="space-y-1">
                          <span className={`font-bold ${pendingPct > 50 ? "text-red-600" : "text-amber-600"}`}>
                            {formatIndianCurrency(row.collectionPending)}
                          </span>
                          {pendingPct > 0 && (
                            <StatusPill
                              label={`${pendingPct}% pending`}
                              color={pendingPct > 50 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}
                            />
                          )}
                        </div>
                      </td>
                      <td className={`${td} text-blue-600 font-semibold`}>
                        {formatIndianCurrency(row.promoterShare)}
                      </td>
                      <td className={`${td} text-indigo-600 font-semibold`}>
                        {formatIndianCurrency(row.connectorShare)}
                      </td>
                      <td className={`${td} text-rose-600 font-semibold`}>
                        {formatIndianCurrency(row.platformShare)}
                      </td>
                      <td className={`${td} text-teal-600 font-semibold`}>
                        {formatIndianCurrency(row.commissionReleased)}
                      </td>
                      <td className={`${td} text-slate-500`}>
                        {row.commissionReversed > 0
                          ? formatIndianCurrency(row.commissionReversed)
                          : <span className="text-slate-300">—</span>}
                      </td>
                      <td className={td}>
                        <button
                          onClick={() => navigate(`/finance/seller-commission/${row.sellerId}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition cursor-pointer"
                        >
                          <Eye size={11} /> View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div className="border-t border-slate-100">
            <PaginationControl pagination={pagination} onPageChange={handlePageChange} />
          </div>
        )}
      </div>
    </div>
  );
};
