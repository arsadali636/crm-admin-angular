/**
 * CommissionLedger.tsx
 * ─────────────────────────────────────────────────────────
 * Detailed financial transaction ledger for all commission
 * activity. Order → Seller → Promoter → Connector → Platform.
 */

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumb from "../components/Breadcrumb";
import PaginationControl from "../components/PaginationControl";
import {
  CommissionFinanceService,
  CommissionLedgerRow,
  CommissionFilter,
} from "../services/CommissionFinanceService";
import { formatIndianCurrency } from "../utils/utils";
import { formatDateTime } from "../utils/formatters";
import { Search, RefreshCw, Info, Calendar, ExternalLink, BookOpen } from "lucide-react";

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, string> = {
    Collected: "bg-emerald-50 text-emerald-700",
    Released: "bg-teal-50 text-teal-700",
    Pending: "bg-amber-50 text-amber-700",
    Failed: "bg-red-50 text-red-700",
    Reversed: "bg-red-50 text-red-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${map[status] || "bg-slate-100 text-slate-500"}`}>
      {status}
    </span>
  );
};

export const CommissionLedger: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<CommissionLedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [partialData, setPartialData] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ totalCount: 0, page: 1, limit: 10, totalPages: 1 });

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
    const res = await CommissionFinanceService.getCommissionLedger(filter);
    setRows(res.data);
    setPagination(res.pagination);
    setPartialData(!res.backendSupported);
    setLoading(false);
  }, [debouncedSearch, startDate, endDate]);

  useEffect(() => { setCurrentPage(1); fetchData(1); }, [debouncedSearch, startDate, endDate, fetchData]);

  const th = "text-left py-3 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap";
  const td = "py-3 px-3 text-xs text-slate-700";

  return (
    <div className="p-3 space-y-6">
      {/* Breadcrumb */}
      <div className="bg-white rounded-xl px-5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-wrap justify-between items-center gap-3">
        <Breadcrumb items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Finance Overview", to: "/finance/overview" },
          { label: "Commission Ledger", to: "/finance/commission-ledger" },
        ]} />
        <button onClick={() => fetchData(currentPage)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer">
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
          <BookOpen size={18} />
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Commission Ledger</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Detailed financial record: Order → Seller → Promoter → Connector → Platform per line item
          </p>
        </div>
      </div>

      {partialData && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
          <Info size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <span>Partial data: Commission Ledger endpoint pending. Data extracted from /v1/order order_items.</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search order ID, seller, promoter…" value={search}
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
        <div className="ml-auto text-xs text-slate-400 font-medium">
          {pagination.totalCount} records
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Date</th>
                <th className={th}>Seller</th>
                <th className={th}>Promoter</th>
                <th className={th}>Connector</th>
                <th className={th}>Rate %</th>
                <th className={th}>Total Comm.</th>
                <th className={th}>Promoter ₹</th>
                <th className={th}>Connector ₹</th>
                <th className={th}>Platform ₹</th>
                <th className={th}>Collection</th>
                <th className={th}>Release</th>
                <th className={th}>Wallet Ref</th>
                <th className={th}>Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      {Array.from({ length: 14 }).map((__, j) => (
                        <td key={j} className={td}><div className="h-3 bg-slate-100 rounded w-14" /></td>
                      ))}
                    </tr>
                  ))
                : rows.length === 0
                ? (
                    <tr>
                      <td colSpan={14} className="py-16 text-center text-sm text-slate-400">
                        No ledger entries found. Try adjusting date range or search.
                      </td>
                    </tr>
                  )
                : rows.map((row) => (
                    <tr key={row._id} className="hover:bg-slate-50 transition-colors">
                      <td className={td}>
                        <div>
                          <button
                            onClick={() => navigate(`/orders/${row.orderId}`)}
                            className="font-bold text-blue-600 hover:underline cursor-pointer"
                          >
                            {row.numericOrderId ? `#${row.numericOrderId}` : row.orderId.slice(-8)}
                          </button>
                          {row.orderItemId && (
                            <div className="text-[9px] text-slate-400 font-mono">{row.orderItemId.slice(-8)}</div>
                          )}
                        </div>
                      </td>
                      <td className={td}>{formatDateTime(row.transactionDate)}</td>
                      <td className={td}>
                        <button
                          onClick={() => navigate(`/finance/seller-commission/${row.sellerId}`)}
                          className="font-semibold text-slate-800 hover:text-blue-600 transition cursor-pointer text-left"
                        >
                          {row.sellerName}
                        </button>
                      </td>
                      <td className={td}>
                        {row.promoterName ? (
                          <button
                            onClick={() => navigate(`/finance/promoter-earnings/${row.promoterId}`)}
                            className="text-blue-600 hover:underline cursor-pointer"
                          >
                            {row.promoterName}
                          </button>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className={td}>
                        {row.connectorName ? (
                          <button
                            onClick={() => navigate(`/finance/connector-earnings/${row.connectorId}`)}
                            className="text-indigo-600 hover:underline cursor-pointer"
                          >
                            {row.connectorName}
                          </button>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className={`${td} text-center`}>{row.commissionRate > 0 ? `${row.commissionRate}%` : "—"}</td>
                      <td className={`${td} font-bold text-slate-800`}>{formatIndianCurrency(row.totalCommission)}</td>
                      <td className={`${td} font-semibold text-blue-600`}>{row.promoterShare > 0 ? formatIndianCurrency(row.promoterShare) : <span className="text-slate-300">—</span>}</td>
                      <td className={`${td} font-semibold text-indigo-600`}>{row.connectorShare > 0 ? formatIndianCurrency(row.connectorShare) : <span className="text-slate-300">—</span>}</td>
                      <td className={`${td} font-semibold text-rose-600`}>{row.platformShare > 0 ? formatIndianCurrency(row.platformShare) : <span className="text-slate-300">—</span>}</td>
                      <td className={td}><StatusPill status={row.collectionStatus} /></td>
                      <td className={td}><StatusPill status={row.releaseStatus} /></td>
                      <td className={`${td} font-mono text-[10px] text-slate-400`}>
                        {row.walletTransactionRef ? row.walletTransactionRef.slice(-10) : <span className="text-slate-200">—</span>}
                      </td>
                      <td className={td}>
                        <button
                          onClick={() => navigate(`/orders/${row.orderId}`)}
                          title="View Order"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                        >
                          <ExternalLink size={10} /> Order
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
