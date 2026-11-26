"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { deleteAdminOrder, getAdminOrders, type Order } from "@/services/orderService";

const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;

const statusLabels: Record<Order["TrangThai"], { label: string; className: string }> = {
    ChoXuLy: { label: "Chờ xử lý", className: "bg-amber-50 text-amber-700" },
    DaDuyet: { label: "Đã duyệt", className: "bg-blue-50 text-blue-700" },
    DangGiao: { label: "Đang giao", className: "bg-violet-50 text-violet-700" },
    HoanThanh: { label: "Hoàn thành", className: "bg-emerald-50 text-emerald-700" },
    DaHuy: { label: "Đã hủy", className: "bg-red-50 text-red-700" },
};

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");
    const [payment, setPayment] = useState("");
    const [search, setSearch] = useState("");
    const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);

    useEffect(() => {
        getAdminOrders()
            .then(setOrders)
            .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : "Không thể tải đơn hàng."))
            .finally(() => setLoading(false));
    }, []);

    const loadOrders = async () => {
        setLoading(true);
        setError("");
        try {
            setOrders(await getAdminOrders({ status, payment, search }));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể tải đơn hàng.");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteOrder = async (order: Order) => {
        if (!window.confirm(`Xóa vĩnh viễn đơn hàng #DH${String(order.MaDH).padStart(3, "0")} đã hủy?`)) return;
        setDeletingOrderId(order.MaDH);
        setError("");
        try {
            await deleteAdminOrder(order.MaDH);
            setOrders((current) => current.filter((item) => item.MaDH !== order.MaDH));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể xóa đơn hàng.");
        } finally {
            setDeletingOrderId(null);
        }
    };

    const counts = useMemo(() => ({
        all: orders.length,
        ChoXuLy: orders.filter((order) => order.TrangThai === "ChoXuLy").length,
        DaDuyet: orders.filter((order) => order.TrangThai === "DaDuyet").length,
        DangGiao: orders.filter((order) => order.TrangThai === "DangGiao").length,
        HoanThanh: orders.filter((order) => order.TrangThai === "HoanThanh").length,
        DaHuy: orders.filter((order) => order.TrangThai === "DaHuy").length,
    }), [orders]);

    return (
        <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Bán hàng</p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">Quản lý đơn hàng</h2>
                </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
                {[
                    ["", `Tất cả (${counts.all})`],
                    ["ChoXuLy", `Chờ xử lý (${counts.ChoXuLy})`],
                    ["DaDuyet", `Đã duyệt (${counts.DaDuyet})`],
                    ["DangGiao", `Đang giao (${counts.DangGiao})`],
                    ["HoanThanh", `Hoàn thành (${counts.HoanThanh})`],
                    ["DaHuy", `Đã hủy (${counts.DaHuy})`],
                ].map(([value, label]) => (
                    <button key={value} type="button" onClick={() => { setStatus(value); void getAdminOrders({ status: value, payment, search }).then(setOrders).catch((e) => setError(e instanceof Error ? e.message : "Không thể tải đơn hàng.")); }}
                        className={`rounded-full px-4 py-2 text-xs font-semibold ${status === value ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                        {label}
                    </button>
                ))}
            </div>

            <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(180px,1fr)_160px_160px_auto]">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Mã đơn / tên khách" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500" />
                <select value={payment} onChange={(event) => setPayment(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                    <option value="">Tất cả thanh toán</option>
                    <option value="COD">COD</option>
                    <option value="ChuyenKhoan">Chuyển khoản</option>
                </select>
                <button type="button" onClick={() => void loadOrders()} className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Tìm kiếm</button>
            </div>

            {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {loading ? (
                    <p className="px-5 py-14 text-center text-sm text-slate-500">Đang tải đơn hàng...</p>
                ) : orders.length === 0 ? (
                    <p className="px-5 py-14 text-center text-sm text-slate-500">Không có đơn hàng phù hợp.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="bg-slate-100 text-xs font-semibold uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">Mã đơn</th><th className="px-4 py-3">Khách hàng</th><th className="px-4 py-3">Ngày đặt</th><th className="px-4 py-3">Tổng tiền</th><th className="px-4 py-3">Thanh toán</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order.MaDH} className="border-t border-slate-100">
                                        <td className="px-4 py-4 font-semibold text-slate-900">#DH{String(order.MaDH).padStart(3, "0")}</td>
                                        <td className="px-4 py-4">{order.HoTenNguoiNhan}</td>
                                        <td className="px-4 py-4 text-slate-600">{new Date(order.NgayDat).toLocaleDateString("vi-VN")}</td>
                                        <td className="px-4 py-4 font-semibold">{formatPrice(order.TongTien)}</td>
                                        <td className="px-4 py-4">{order.PhuongThucThanhToan}</td>
                                        <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusLabels[order.TrangThai].className}`}>{statusLabels[order.TrangThai].label}</span></td>
                                        <td className="flex items-center gap-2 px-4 py-4">
                                            <Link href={`/admin/orders/${order.MaDH}`} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">Xem chi tiết</Link>
                                            {order.TrangThai === "DaHuy" && (
                                                <button
                                                    type="button"
                                                    disabled={deletingOrderId === order.MaDH}
                                                    onClick={() => void handleDeleteOrder(order)}
                                                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    {deletingOrderId === order.MaDH ? "Đang xóa..." : "Xóa"}
                                                </button>
                                            )}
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
}
