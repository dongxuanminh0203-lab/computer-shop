"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { deleteAdminOrder, getAdminOrder, updateAdminOrderStatus, type Order } from "@/services/orderService";

const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;

export default function AdminOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
    const router = useRouter();
    const [orderId, setOrderId] = useState(0);
    const [order, setOrder] = useState<Order | null>(null);
    const [status, setStatus] = useState<Order["TrangThai"]>("ChoXuLy");
    const [paymentStatus, setPaymentStatus] = useState<Order["TrangThaiThanhToan"]>("ChuaThanhToan");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        params.then(({ orderId: value }) => {
            const id = Number(value);
            setOrderId(id);
            getAdminOrder(id)
                .then((item) => {
                    setOrder(item);
                    setStatus(item.TrangThai);
                    setPaymentStatus(item.TrangThaiThanhToan);
                })
                .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : "Không thể tải đơn hàng."))
                .finally(() => setLoading(false));
        });
    }, [params]);

    const saveStatus = async () => {
        setSaving(true);
        setError("");
        setMessage("");
        try {
            await updateAdminOrderStatus(orderId, status, paymentStatus);
            setOrder((current) => current ? { ...current, TrangThai: status, TrangThaiThanhToan: paymentStatus } : current);
            setMessage("Đã cập nhật trạng thái đơn hàng.");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể cập nhật.");
        } finally {
            setSaving(false);
        }
    };

    const deleteOrder = async () => {
        if (!window.confirm(`Xóa vĩnh viễn đơn hàng #DH${String(orderId).padStart(3, "0")} đã hủy?`)) return;
        setDeleting(true);
        setError("");
        try {
            await deleteAdminOrder(orderId);
            router.push("/admin/orders");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể xóa đơn hàng.");
            setDeleting(false);
        }
    };

    if (loading) return <p className="py-14 text-center text-sm text-slate-500">Đang tải chi tiết đơn hàng...</p>;
    if (!order) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error || "Không tìm thấy đơn hàng."}</p>;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold text-slate-900">Chi tiết đơn hàng #DH{String(order.MaDH).padStart(3, "0")}</h2>
                <Link href="/admin/orders" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">← Quay lại danh sách</Link>
            </div>

            {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="font-bold text-slate-900">Thông tin đơn hàng</h3>
                    <dl className="mt-4 space-y-3 text-sm">
                        <div><dt className="text-slate-500">Ngày đặt</dt><dd className="mt-1 font-medium">{new Date(order.NgayDat).toLocaleString("vi-VN")}</dd></div>
                        <div><dt className="text-slate-500">Thanh toán</dt><dd className="mt-1 font-medium">{order.PhuongThucThanhToan}</dd></div>
                        <div><dt className="text-slate-500">Vận chuyển</dt><dd className="mt-1 font-medium">{order.PhuongThucVanChuyen === "HoaToc" ? "Giao hỏa tốc" : "Giao tiêu chuẩn"} – {formatPrice(order.PhiVanChuyen)}</dd></div>
                    </dl>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-600">Trạng thái đơn
                            <select value={status} onChange={(event) => setStatus(event.target.value as Order["TrangThai"])} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900">
                                <option value="ChoXuLy">Chờ xử lý</option><option value="DaDuyet">Đã duyệt</option><option value="DangGiao">Đang giao</option><option value="HoanThanh">Hoàn thành</option><option value="DaHuy">Đã hủy</option>
                            </select>
                        </label>
                        <label className="text-xs font-semibold text-slate-600">Thanh toán
                            <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value as Order["TrangThaiThanhToan"])} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900">
                                <option value="ChuaThanhToan">Chưa thanh toán</option><option value="DaThanhToan">Đã thanh toán</option><option value="HoanTien">Hoàn tiền</option>
                            </select>
                        </label>
                    </div>
                    <button type="button" disabled={saving} onClick={() => void saveStatus()} className="mt-4 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Lưu trạng thái</button>
                    {order.TrangThai === "DaHuy" && (
                        <button
                            type="button"
                            disabled={deleting}
                            onClick={() => void deleteOrder()}
                            className="ml-3 mt-4 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50"
                        >
                            {deleting ? "Đang xóa..." : "Xóa đơn đã hủy"}
                        </button>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="font-bold text-slate-900">Thông tin khách hàng</h3>
                    <dl className="mt-4 space-y-3 text-sm">
                        <div><dt className="text-slate-500">Khách hàng</dt><dd className="mt-1 font-medium">{order.HoTenNguoiNhan}</dd></div>
                        <div><dt className="text-slate-500">Liên hệ</dt><dd className="mt-1 font-medium">{order.SDTNguoiNhan} · {order.EmailNguoiNhan || "-"}</dd></div>
                        <div><dt className="text-slate-500">Giao đến</dt><dd className="mt-1 font-medium">{order.DiaChiGiaoHang}</dd></div>
                        {order.GhiChu && <div><dt className="text-slate-500">Ghi chú</dt><dd className="mt-1 font-medium">{order.GhiChu}</dd></div>}
                    </dl>
                </section>
            </div>

            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <h3 className="px-5 py-4 font-bold text-slate-900">Sản phẩm trong đơn</h3>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                        <thead className="bg-slate-100 text-xs font-semibold text-slate-600"><tr><th className="px-5 py-3">Ảnh</th><th className="px-5 py-3">Sản phẩm</th><th className="px-5 py-3">Đơn giá</th><th className="px-5 py-3">SL</th><th className="px-5 py-3">Thành tiền</th></tr></thead>
                        <tbody>
                            {order.Items?.map((item) => (
                                <tr key={item.MaSP} className="border-t border-slate-100">
                                    <td className="px-5 py-3">{item.AnhChinh ? <Image src={item.AnhChinh} alt={item.TenSanPham} width={48} height={48} unoptimized className="h-12 w-12 rounded-lg object-contain" /> : <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">💻</span>}</td>
                                    <td className="px-5 py-3 font-medium">{item.TenSanPham}</td><td className="px-5 py-3">{formatPrice(item.DonGia)}</td><td className="px-5 py-3">{item.SoLuong}</td><td className="px-5 py-3 font-semibold">{formatPrice(item.ThanhTien)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="ml-auto w-full max-w-xs space-y-2 border-t border-slate-100 px-5 py-4 text-sm">
                    <div className="flex justify-between"><span className="text-slate-600">Tạm tính</span><strong>{formatPrice(order.TamTinh)}</strong></div>
                    <div className="flex justify-between"><span className="text-slate-600">Vận chuyển</span><strong>{formatPrice(order.PhiVanChuyen)}</strong></div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-base"><span className="font-bold">Tổng cộng</span><strong className="text-red-700">{formatPrice(order.TongTien)}</strong></div>
                </div>
            </section>
        </div>
    );
}
