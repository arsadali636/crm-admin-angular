/**
 * ConnectorEarnings.tsx
 * ─────────────────────────────────────────────────────────
 * Connector analytics & earnings report.
 * Uses connectorId – NOT promoterId – as distinct identity.
 * Same professional structure as PromoterEarnings.
 */

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumb from "../components/Breadcrumb";
import PaginationControl from "../components/PaginationControl";
import {
  CommissionFinanceService,
  ConnectorEarningsRow,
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
  Target,
} from "lucide-react";

type SortField = keyof Pick<
  ConnectorEarningsRow,
  "connectorName" | "totalDeals" | "commissionAllocated" | "commissionReleased" | "pendingCommission"
>;
type SortDir = "asc" | "desc";

export const ConnectorEarnings: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<ConnectorEarningsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ totalCount: 0, page: 1, limit: 10, totalPages: 1 });
  const [sortField, setSortField] = useState<SortField>("commissionAllocated");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    const filter: CommissionFilter = {
      page, limit: 10,
      search: debouncedSearch || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };
    const res = await CommissionFinanceService.getConnectorEarnings(filter);
    setRows(res.data);
    setPagination(res.pagination);
    setPartialData(!res.backendSupported);
    setLoading(false);
  }, [debouncedSearch, startDate, endDate]);

  useEffect(() => { setCurrentPage(1); fetchData(1); }, [debouncedSearch, startDate, endDate, fetchData]);

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const sortedRows = [...rows].sort((a, b) => {
    const av = a[sortField];
    const bv = b[sortField];
    const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return sortDir === "asc" ? cmp : -cmp;
  });

  const SortIcon: React.FC<{ field: SortField }> = ({ field }) => {
    if (sortField !== field) return <ArrowUpDown size={12} className="text-slate-300" />;
    return sortDir === "asc" ? <ArrowUp size={12} className="text-blue-500" /> : <ArrowDown size={12} className="text-blue-500" />;
  };

  const th = "text-left py-3 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap";
  const td = "py-3 px-4 text-xs text-slate-700";

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Finance Overview", to: "/finance/overview" },
          { label: "Connector Earnings", to: "/finance/connector-earnings" },
        ]} />
        <button onClick={() => fetchData(currentPage)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer">
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center">
          <Target size={18} />
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Connector Earnings</h1>
          <p className="text-xs text-slate-500 mt-0.5">Individual connector commission allocation, release and withdrawal analytics</p>
        </div>
      </div>

      {partialData && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
          <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <span>
            Partial data: Dedicated connector earnings endpoint pending. Aggregated from Order API (connectorCommission field).
            Note: connectorId is treated as distinct from promoterId.
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search connector name or ID…" value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none focus:border-blue-400" />
        </div>
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-slate-400" />
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-400" />
          <span className="text-slate-400 text-xs">to</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-400" />
        </div>
        {(search || startDate || endDate) && (
          <button onClick={() => { setSearch(""); setStartDate(""); setEndDate(""); }}
            className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer">Clear</button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className={th}>#</th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("connectorName")}>
                  <span className="flex items-center gap-1">Connector <SortIcon field="connectorName" /></span>
                </th>
                <th className={th}>Connector ID</th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("totalDeals")}>
                  <span className="flex items-center gap-1">Deals <SortIcon field="totalDeals" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("commissionAllocated")}>
                  <span className="flex items-center gap-1">Allocated <SortIcon field="commissionAllocated" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("commissionReleased")}>
                  <span className="flex items-center gap-1">Released <SortIcon field="commissionReleased" /></span>
                </th>
                <th className={`${th} cursor-pointer`} onClick={() => handleSort("pendingCommission")}>
                  <span className="flex items-center gap-1">Pending <SortIcon field="pendingCommission" /></span>
                </th>
                <th className={th}>Wallet Balance</th>
                <th className={th}>Total Withdrawn</th>
                <th className={th}>Reversed</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      {Array.from({ length: 11 }).map((__, j) => (
                        <td key={j} className={td}><div className="h-3 bg-slate-100 rounded w-16" /></td>
                      ))}
                    </tr>
                  ))
                : sortedRows.length === 0
                ? (
                    <tr>
                      <td colSpan={11} className="py-16 text-center text-sm text-slate-400">
                        No connector earnings data found.{" "}
                        {rows.length === 0 && !loading && (
                          <span className="block mt-1 text-[11px]">
                            Connectors appear when order_items contain connectorId and connectorCommission fields.
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                : sortedRows.map((row, idx) => (
                    <tr key={row.connectorId} className="hover:bg-slate-50 transition-colors">
                      <td className={`${td} text-slate-400 font-medium`}>{(currentPage - 1) * 10 + idx + 1}</td>
                      <td className={td}>
                        <div>
                          <p className="font-bold text-slate-800">{row.connectorName}</p>
                          {row.connectorPhone && <span className="text-[10px] text-slate-400">{row.connectorPhone}</span>}
                        </div>
                      </td>
                      <td className={`${td} font-mono text-[10px] text-slate-500`}>{row.connectorId}</td>
                      <td className={`${td} font-semibold`}>{row.totalDeals}</td>
                      <td className={`${td} font-bold text-indigo-700`}>{formatIndianCurrency(row.commissionAllocated)}</td>
                      <td className={`${td} font-bold text-teal-600`}>{formatIndianCurrency(row.commissionReleased)}</td>
                      <td className={`${td} font-bold text-amber-600`}>{formatIndianCurrency(row.pendingCommission)}</td>
                      <td className={td}>
                        {row.walletBalance !== null ? formatIndianCurrency(row.walletBalance) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className={td}>
                        {row.totalWithdrawn !== null ? formatIndianCurrency(row.totalWithdrawn) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className={td}>
                        {row.reversedCommission > 0
                          ? <span className="text-red-600 font-semibold">{formatIndianCurrency(row.reversedCommission)}</span>
                          : <span className="text-slate-300">—</span>}
                      </td>
                      <td className={td}>
                        <button
                          onClick={() => navigate(`/finance/connector-earnings/${row.connectorId}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer"
                        >
                          <Eye size={11} /> View
                        </button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
        {!loading && pagination.totalPages > 1 && (
          <div className="border-t border-slate-100">
            <PaginationControl pagination={pagination} onPageChange={(p) => { setCurrentPage(p); fetchData(p); }} />
          </div>
        )}
      </div>
    </div>
  );
};
