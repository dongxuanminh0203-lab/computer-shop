"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { getCurrentAccount, type Account } from "@/services/authService";
import { getCart, type CartItem } from "@/services/cartService";
import { getCustomerAddresses, type CustomerAddress } from "@/services/customerAccountService";
import {
    checkout,
    getCustomerOrder,
    getPayosPendingStatus,
    cancelPayosPending,
    type CheckoutData,
    type Order,
    type PayosPaymentLink,
} from "@/services/orderService";

const SHIPPING = { TieuChuan: 30000, HoaToc: 60000 };
const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;

export default function CheckoutPage() {
    const [account, setAccount] = useState<Account | null>(null);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [address, setAddress] = useState<CustomerAddress | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
    const [paymentLink, setPaymentLink] = useState<PayosPaymentLink | null>(null);
    const [pendingPaymentId, setPendingPaymentId] = useState<number | null>(null);
    const [cancellingPayment, setCancellingPayment] = useState(false);
    const [shippingMethod, setShippingMethod] = useState<"TieuChuan" | "HoaToc">("TieuChuan");
    const [paymentMethod, setPaymentMethod] = useState<CheckoutData["paymentMethod"]>("COD");

    useEffect(() => {
        Promise.all([getCurrentAccount(), getCart(), getCustomerAddresses()])
            .then(([current, items, addresses]) => {
                setAccount(current || null);
                let productIds: number[] | null = null;
                try {
                    const stored = window.sessionStorage.getItem("checkoutProductIds");
                    const parsed = stored ? JSON.parse(stored) : null;
                    if (Array.isArray(parsed)) {
                        productIds = parsed
                            .map((id) => Number(id))
                            .filter((id) => Number.isSafeInteger(id) && id > 0);
                    }
                } catch {
                    productIds = null;
                }
                const selectedCart = productIds
                    ? items.filter((item) => productIds?.includes(item.MaSP))
                    : items;
                setCart(selectedCart);
                setAddress(addresses.find((item) => item.MacDinh) || addresses[0] || null);
            })
            .catch((requestError: unknown) => {
                setError(requestError instanceof Error ? requestError.message : "Không thể tải dữ liệu thanh toán.");
            })
            .finally(() => setLoading(false));
    }, []);

    const subtotal = useMemo(
        () => cart.reduce((total, item) => total + item.GiaBan * item.SoLuong, 0),
        [cart],
    );
    const shippingFee = cart.length ? SHIPPING[shippingMethod] : 0;
    const total = subtotal + shippingFee;

    useEffect(() => {
        if (!pendingPaymentId) return;

        let active = true;
        const checkPayment = async () => {
            try {
                const pending = await getPayosPendingStatus(pendingPaymentId);
                if (!active) return;
                if (pending.status === "DaThanhToan" && pending.orderId) {
                    setCreatedOrder(await getCustomerOrder(pending.orderId));
                    setPendingPaymentId(null);
                }
            } catch {
                // Thử lại ở lần polling tiếp theo.
            }
        };
        void checkPayment();
        const timer = window.setInterval(() => void checkPayment(), 4000);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [pendingPaymentId]);

    const handleClosePayment = async () => {
        if (!pendingPaymentId || cancellingPayment) return;
        setCancellingPayment(true);
        setError("");
        try {
            await cancelPayosPending(pendingPaymentId);
            setCart(await getCart());
            setCreatedOrder(null);
            setPaymentLink(null);
            setPendingPaymentId(null);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể hủy thanh toán.");
        } finally {
            setCancellingPayment(false);
        }
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        setSubmitting(true);
        setError("");
        try {
            const result = await checkout({
                fullName: String(values.get("fullName") || ""),
                phone: String(values.get("phone") || ""),
                email: String(values.get("email") || ""),
                address: String(values.get("address") || ""),
                note: String(values.get("note") || ""),
                shippingMethod,
                paymentMethod,
                productIds: cart.map((item) => item.MaSP),
            });
            if (result.paymentLink) {
                setPaymentLink(result.paymentLink);
                setPendingPaymentId(result.paymentId || null);
            } else {
                if (result.order) window.location.assign(`/account?order=${result.order.MaDH}`);
            }
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể đặt hàng.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">Đang tải thanh toán...</div>;
    }

    if (!account) {
        return (
            <div className="mx-auto max-w-lg px-4 py-16 text-center">
                <h1 className="text-2xl font-bold text-slate-900">Vui lòng đăng nhập</h1>
                <p className="mt-2 text-slate-500">Bạn cần đăng nhập để tiến hành thanh toán.</p>
                <Link href="/login" className="mt-6 inline-flex rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white">Đăng nhập</Link>
            </div>
        );
    }

    return (
        <>
        <div className="bg-slate-50 px-4 py-8 sm:px-6 lg:py-10">
            <div className="mx-auto max-w-7xl">
                <nav className="mb-5 text-sm text-slate-500">
                    <Link href="/" className="hover:text-blue-700">Trang chủ</Link>
                    <span className="mx-2">/</span>
                    <Link href="/cart" className="hover:text-blue-700">Giỏ hàng</Link>
                    <span className="mx-2">/</span>
                    <span className="font-medium text-slate-700">Thanh toán</span>
                </nav>
                <h1 className="mb-6 text-2xl font-bold text-slate-900 sm:text-3xl">Thanh toán</h1>

                {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

                {cart.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                        <p className="text-lg font-semibold text-slate-800">Giỏ hàng đang trống</p>
                        <Link href="/products" className="mt-5 inline-flex rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white">Tiếp tục mua sắm</Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
                        <div className="space-y-5">
                            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                <h2 className="text-lg font-bold text-slate-900">1. Thông tin giao hàng</h2>
                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <label className="text-sm font-medium text-slate-700">Họ và tên
                                        <input name="fullName" required defaultValue={address?.HoTenNguoiNhan || account.name} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                    </label>
                                    <label className="text-sm font-medium text-slate-700">Số điện thoại
                                        <input name="phone" required defaultValue={address?.SoDienThoai || account.phone} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                    </label>
                                    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Email
                                        <input name="email" type="email" required defaultValue={account.email} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                    </label>
                                    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Địa chỉ cụ thể
                                        <input name="address" required defaultValue={address?.DiaChi || ""} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                    </label>
                                    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Ghi chú
                                        <textarea name="note" rows={3} placeholder="Ghi chú cho đơn hàng" className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                    </label>
                                </div>
                            </section>

                            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                <h2 className="text-lg font-bold text-slate-900">2. Phương thức vận chuyển</h2>
                                <div className="mt-4 space-y-3">
                                    {([["TieuChuan", "Giao tiêu chuẩn (2-4 ngày)", 30000], ["HoaToc", "Giao hỏa tốc (trong 24h)", 60000]] as const).map(([value, label, fee]) => (
                                        <label key={value} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 text-sm">
                                            <span><input type="radio" name="shipping" checked={shippingMethod === value} onChange={() => setShippingMethod(value)} className="mr-3" />{label}</span>
                                            <strong>{formatPrice(fee)}</strong>
                                        </label>
                                    ))}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                <h2 className="text-lg font-bold text-slate-900">3. Phương thức thanh toán</h2>
                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                    {([["COD", "Thanh toán khi nhận hàng (COD)"], ["ChuyenKhoan", "Chuyển khoản ngân hàng"]] as const).map(([value, label]) => (
                                        <label key={value} className="cursor-pointer rounded-xl border border-slate-200 p-4 text-sm">
                                            <input type="radio" name="payment" checked={paymentMethod === value} onChange={() => setPaymentMethod(value)} className="mr-3" />{label}
                                        </label>
                                    ))}
                                </div>
                            </section>
                        </div>

                        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-28">
                            <h2 className="text-lg font-bold text-slate-900">Đơn hàng của bạn</h2>
                            <div className="mt-4 max-h-72 space-y-4 overflow-y-auto">
                                {cart.map((item) => (
                                    <div key={item.MaSP} className="flex gap-3">
                                        {item.AnhChinh ? <Image src={item.AnhChinh} alt={item.TenSP} width={56} height={56} unoptimized className="h-14 w-14 rounded-lg object-contain" /> : <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100">💻</span>}
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-slate-800">{item.TenSP}</p>
                                            {item.TenMau && <p className="mt-1 text-xs text-slate-500">Màu: {item.TenMau}</p>}
                                            <p className="mt-1 text-xs text-slate-500">Số lượng: {item.SoLuong}</p>
                                        </div>
                                        <strong className="text-sm text-slate-900">{formatPrice(item.GiaBan * item.SoLuong)}</strong>
                                    </div>
                                ))}
                            </div>
                            <dl className="mt-5 space-y-3 border-t border-slate-200 pt-4 text-sm">
                                <div className="flex justify-between"><dt className="text-slate-600">Tạm tính</dt><dd className="font-semibold">{formatPrice(subtotal)}</dd></div>
                                <div className="flex justify-between"><dt className="text-slate-600">Phí vận chuyển</dt><dd className="font-semibold">{formatPrice(shippingFee)}</dd></div>
                                <div className="flex justify-between border-t border-slate-200 pt-3"><dt className="font-bold text-slate-900">TỔNG CỘNG</dt><dd className="text-lg font-bold text-red-700">{formatPrice(total)}</dd></div>
                            </dl>
                            <button disabled={submitting} type="submit" className="mt-5 w-full rounded-xl bg-green-700 px-4 py-3 font-semibold text-white transition hover:bg-green-800 disabled:opacity-50">
                                {submitting ? "Đang xử lý..." : "Đặt hàng"}
                            </button>
                        </aside>
                    </form>
                )}
            </div>
        </div>
        {paymentLink && (
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Thanh toán PayOS"
                className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4"
            >
                <div className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-center shadow-2xl sm:p-6">
                    {!createdOrder && (
                        <div className="mb-2 flex justify-end">
                            <button
                                type="button"
                                disabled={cancellingPayment}
                                onClick={() => void handleClosePayment()}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                                aria-label="Đóng và hủy thanh toán"
                            >
                                ×
                            </button>
                        </div>
                    )}
                    {createdOrder ? (
                        <>
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl">✓</div>
                            <h2 className="mt-4 text-xl font-bold text-emerald-700">Thanh toán thành công</h2>
                            <p className="mt-2 text-sm text-slate-600">
                                Đơn hàng #{createdOrder.MaDH} đã được xác nhận bởi PayOS.
                            </p>
                            <button
                                type="button"
                                onClick={() => window.location.assign(`/account?order=${createdOrder.MaDH}`)}
                                className="mt-5 w-full rounded-xl bg-green-700 px-4 py-3 font-semibold text-white"
                            >
                                Xem đơn hàng
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-700">Thanh toán PayOS</p>
                            <h2 className="mt-2 text-xl font-bold text-slate-900">Quét mã QR để thanh toán</h2>
                            <div className="mt-4 mx-auto flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white p-4">
                                {paymentLink.qrCode ? (
                                    <img
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(paymentLink.qrCode)}`}
                                        alt="Mã QR thanh toán PayOS"
                                        className="h-70 w-70 max-w-full"
                                    />
                                ) : (
                                    <p className="text-sm text-slate-500">Không thể hiển thị mã QR.</p>
                                )}
                            </div>
                            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-left text-sm">
                                <div className="flex justify-between gap-3"><span className="text-slate-500">Số tiền</span><strong className="text-red-700">{formatPrice(paymentLink.amount)}</strong></div>
                                <div className="mt-2 flex justify-between gap-3"><span className="text-slate-500">Mã thanh toán</span><strong>PAY{String(pendingPaymentId).padStart(6, "0")}</strong></div>
                            </div>
                            <p className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-3 py-3 text-sm text-blue-800">
                                Cửa sổ sẽ tự chuyển sang “Thanh toán thành công” sau khi PayOS gửi webhook.
                            </p>
                            <a
                                href={paymentLink.checkoutUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-4 block w-full rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white"
                            >
                                Mở trang thanh toán PayOS
                            </a>
                            <button
                                type="button"
                                onClick={() => void handleClosePayment()}
                                className="mt-3 text-sm font-semibold text-slate-600 underline"
                            >
                                Đóng và hủy thanh toán
                            </button>
                        </>
                    )}
                </div>
            </div>
        )}
        </>
    );
}
