"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { getStoreReport, type ReportGroupBy, type StoreReport } from "@/services/reportService";

const formatNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value || 0);
const formatPrice = (value: number) => `${formatNumber(value)} ₫`;
const localDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const statusNames: Record<string, string> = {
    ChoXuLy: "Chờ xử lý",
    DaDuyet: "Đã duyệt",
    DangGiao: "Đang giao",
    HoanThanh: "Hoàn thành",
    DaHuy: "Đã hủy",
};

function MetricCard({ label, value, note, color }: { label: string; value: string; note: string; color: string }) {
    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className={`mt-3 text-2xl font-bold tracking-tight ${color}`}>{value}</p>
            <p className="mt-1 text-xs text-slate-400">{note}</p>
        </article>
    );
}

export default function AdminPage() {
    const today = useMemo(() => new Date(), []);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const [startDate, setStartDate] = useState(localDate(monthStart));
    const [endDate, setEndDate] = useState(localDate(today));
    const [groupBy, setGroupBy] = useState<ReportGroupBy>("day");
    const [report, setReport] = useState<StoreReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let active = true;
        getStoreReport({ startDate, endDate, groupBy })
            .then((data) => {
                if (!active) return;
                setReport(data);
                setError("");
            })
            .catch((requestError: unknown) => {
                if (!active) return;
                setError(requestError instanceof Error ? requestError.message : "Không thể tải báo cáo thống kê.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [startDate, endDate, groupBy, refreshKey]);

    const maxRevenue = Math.max(...(report?.trend.map((point) => point.revenue) || [0]), 1);
    const averageOrder = report?.summary.orderCount
        ? report.summary.revenue / report.summary.orderCount
        : 0;

    return (
        <div className="space-y-7">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-blue-700">Bảng điều khiển</p>
                    <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Báo cáo thống kê</h2>
                    <p className="mt-2 text-sm text-slate-500">Tổng hợp doanh thu, lợi nhuận, đơn hàng và hiệu quả sản phẩm.</p>
                </div>
                <Link href="/admin/orders" className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800">
                    Quản lý đơn hàng
                </Link>
            </section>

            <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_1fr_190px_auto] lg:items-end">
                <label className="text-xs font-semibold text-slate-600">Từ ngày
                    <input type="date" value={startDate} max={endDate} onChange={(event) => { setLoading(true); setStartDate(event.target.value); }} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Đến ngày
                    <input type="date" value={endDate} min={startDate} max={localDate(today)} onChange={(event) => { setLoading(true); setEndDate(event.target.value); }} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Nhóm biểu đồ
                    <select value={groupBy} onChange={(event) => { setLoading(true); setGroupBy(event.target.value as ReportGroupBy); }} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800">
                        <option value="day">Theo ngày</option>
                        <option value="month">Theo tháng</option>
                        <option value="year">Theo năm</option>
                    </select>
                </label>
                <button type="button" onClick={() => { setLoading(true); setError(""); setRefreshKey((key) => key + 1); }} disabled={loading} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                    {loading ? "Đang tải..." : "Lọc báo cáo"}
                </button>
            </section>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            {loading && !report ? (
                <p className="py-16 text-center text-sm text-slate-500">Đang tải số liệu báo cáo...</p>
            ) : report && (
                <>
                    <section aria-label="Chỉ số báo cáo" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <MetricCard label="Doanh thu" value={formatPrice(report.summary.revenue)} note="Đơn không bị hủy, gồm phí vận chuyển" color="text-blue-700" />
                        <MetricCard label="Lợi nhuận ước tính" value={formatPrice(report.summary.estimatedProfit)} note="Tạm tính theo giá nhập hiện tại" color="text-emerald-700" />
                        <MetricCard label="Đơn hàng" value={formatNumber(report.summary.orderCount)} note={`${formatNumber(report.summary.cancelledOrders)} đơn đã hủy`} color="text-violet-700" />
                        <MetricCard label="Giá trị đơn trung bình" value={formatPrice(averageOrder)} note="Doanh thu / số đơn hợp lệ" color="text-indigo-700" />
                        <MetricCard label="Khách hàng" value={formatNumber(report.summary.totalCustomers)} note={`+${formatNumber(report.summary.newCustomers)} khách mới trong kỳ`} color="text-cyan-700" />
                        <MetricCard label="Sản phẩm" value={formatNumber(report.summary.productCount)} note={`${formatNumber(report.summary.totalStock)} sản phẩm còn trong kho`} color="text-slate-800" />
                        <MetricCard label="Sắp hết hàng" value={formatNumber(report.summary.lowStock)} note="Cần theo dõi nhập hàng" color="text-amber-700" />
                        <MetricCard label="Hết hàng" value={formatNumber(report.summary.outOfStock)} note="Sản phẩm đang có tồn kho bằng 0" color="text-red-700" />
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h3 className="font-bold text-slate-900">Doanh thu {groupBy === "day" ? "theo ngày" : groupBy === "month" ? "theo tháng" : "theo năm"}</h3>
                                <p className="mt-1 text-xs text-slate-500">{startDate} — {endDate}</p>
                            </div>
                            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">{report.trend.length} mốc thời gian</span>
                        </div>
                        {report.trend.length ? (
                            <div className="mt-6 overflow-x-auto pb-2">
                                <div className="flex h-56 min-w-full items-end gap-2" style={{ minWidth: `${Math.max(report.trend.length * 58, 480)}px` }}>
                                    {report.trend.map((point) => (
                                        <div key={point.period} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                                            <div className="invisible whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-[10px] text-white group-hover:visible">{formatPrice(point.revenue)}</div>
                                            <div title={`${point.period}: ${formatPrice(point.revenue)}`} className="w-full max-w-12 rounded-t-md bg-blue-600 transition hover:bg-blue-800" style={{ height: `${Math.max((point.revenue / maxRevenue) * 100, point.revenue > 0 ? 3 : 0)}%` }} />
                                            <span className="max-w-full truncate text-[10px] text-slate-500">{point.period}</span>
                                            <span className="text-[10px] text-slate-400">{formatNumber(point.orderCount)} đơn</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : <p className="py-14 text-center text-sm text-slate-500">Không có đơn hàng trong khoảng thời gian này.</p>}
                    </section>

                    <section className="grid gap-5 xl:grid-cols-2">
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-5 py-4">
                                <h3 className="font-bold text-slate-900">Doanh thu theo hãng</h3>
                            </div>
                            {report.brands.length ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[480px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-5 py-3">Hãng</th><th className="px-4 py-3 text-right">Số lượng</th><th className="px-5 py-3 text-right">Doanh thu</th></tr></thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {report.brands.map((brand) => <tr key={brand.brand}><td className="px-5 py-3 font-medium text-slate-800">{brand.brand}</td><td className="px-4 py-3 text-right text-slate-600">{formatNumber(brand.quantity)}</td><td className="px-5 py-3 text-right font-semibold text-slate-800">{formatPrice(brand.revenue)}</td></tr>)}
                                        </tbody>
                                    </table>
                                </div>
                            ) : <p className="px-5 py-10 text-center text-sm text-slate-500">Chưa có dữ liệu doanh thu theo hãng.</p>}
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-5 py-4">
                                <h3 className="font-bold text-slate-900">Top sản phẩm bán chạy</h3>
                            </div>
                            {report.topProducts.length ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[480px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-5 py-3">Sản phẩm</th><th className="px-4 py-3 text-right">Đã bán</th><th className="px-5 py-3 text-right">Doanh thu</th></tr></thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {report.topProducts.map((product) => <tr key={product.productId}><td className="px-5 py-3"><p className="max-w-[220px] truncate font-medium text-slate-800">{product.productName}</p><p className="mt-0.5 text-xs text-slate-400">{product.brand}</p></td><td className="px-4 py-3 text-right font-semibold text-blue-700">{formatNumber(product.quantity)}</td><td className="px-5 py-3 text-right text-slate-700">{formatPrice(product.revenue)}</td></tr>)}
                                        </tbody>
                                    </table>
                                </div>
                            ) : <p className="px-5 py-10 text-center text-sm text-slate-500">Chưa có sản phẩm bán ra trong kỳ.</p>}
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h3 className="font-bold text-slate-900">Trạng thái đơn hàng trong kỳ</h3>
                        <div className="mt-4 flex flex-wrap gap-3">
                            {report.orderStatuses.map((item) => <div key={item.status} className="min-w-36 rounded-xl bg-slate-50 px-4 py-3"><p className="text-xs text-slate-500">{statusNames[item.status] || item.status}</p><p className="mt-1 text-xl font-bold text-slate-900">{formatNumber(item.count)}</p></div>)}
                            {!report.orderStatuses.length && <p className="text-sm text-slate-500">Chưa có đơn hàng.</p>}
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
