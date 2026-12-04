"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
    CART_UPDATED_EVENT,
    CartApiError,
    clearCart as clearCartRequest,
    getCart,
    removeCartItem,
    updateCartItem,
    type CartItem,
} from "@/services/cartService";

const SHIPPING_FEE = 30_000;

function formatPrice(price: number): string {
    return `${new Intl.NumberFormat("vi-VN").format(price)}đ`;
}

export default function CartPage() {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [statusMessage, setStatusMessage] = useState("");
    const [couponCode, setCouponCode] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);
    const [needsLogin, setNeedsLogin] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);

    const loadCart = useCallback(async () => {
        setIsLoading(true);
        try {
            const items = await getCart();
            setCart(items);
            setSelectedIds(items.map((item) => item.MaSP));
            setStatusMessage("");
            setNeedsLogin(false);
            setLoadFailed(false);
        } catch (error) {
            setCart([]);
            setNeedsLogin(error instanceof CartApiError && error.status === 401);
            setLoadFailed(true);
            setStatusMessage(
                error instanceof CartApiError && error.status === 401
                    ? "Vui lòng đăng nhập bằng tài khoản khách hàng để xem giỏ hàng."
                    : error instanceof Error
                        ? error.message
                        : "Không thể tải giỏ hàng. Vui lòng thử lại.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const initialLoad = window.setTimeout(() => void loadCart(), 0);
        const handleCartUpdate = (event: Event) => {
            const items = (event as CustomEvent<CartItem[]>).detail;
            if (Array.isArray(items)) {
                setCart(items);
                setSelectedIds((current) =>
                    current.filter((productId) =>
                        items.some((item) => item.MaSP === productId),
                    ),
                );
            }
        };
        window.addEventListener(CART_UPDATED_EVENT, handleCartUpdate);

        return () => {
            window.clearTimeout(initialLoad);
            window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdate);
        };
    }, [loadCart]);

    const quantityTotal = useMemo(
        () => cart.reduce((total, item) => total + item.SoLuong, 0),
        [cart],
    );
    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
    const selectedCart = useMemo(
        () => cart.filter((item) => selectedSet.has(item.MaSP)),
        [cart, selectedSet],
    );
    const subtotal = useMemo(
        () => selectedCart.reduce((total, item) => total + item.GiaBan * item.SoLuong, 0),
        [selectedCart],
    );
    const shippingFee = selectedCart.length > 0 ? SHIPPING_FEE : 0;
    const total = subtotal + shippingFee;

    const updateCart = async (
        action: () => Promise<CartItem[]>,
        successMessage = "",
    ) => {
        setIsUpdating(true);
        setStatusMessage("");
        try {
            setCart(await action());
            setStatusMessage(successMessage);
        } catch (error) {
            setNeedsLogin(error instanceof CartApiError && error.status === 401);
            setStatusMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật giỏ hàng. Vui lòng thử lại.",
            );
        } finally {
            setIsUpdating(false);
        }
    };

    const changeQuantity = (productId: number, change: number) => {
        const item = cart.find((cartItem) => cartItem.MaSP === productId);
        if (!item) {
            return;
        }

        const nextQuantity = Math.max(1, item.SoLuong + change);
        void updateCart(() => updateCartItem(productId, nextQuantity));
    };

    const handleRemoveItem = (productId: number) => {
        void updateCart(
            () => removeCartItem(productId),
            "Đã xóa sản phẩm khỏi giỏ hàng.",
        );
    };

    const handleClearCart = () => {
        void updateCart(
            clearCartRequest,
            "Đã xóa tất cả sản phẩm khỏi giỏ hàng.",
        );
    };

    const toggleSelected = (productId: number) => {
        setSelectedIds((current) =>
            current.includes(productId)
                ? current.filter((id) => id !== productId)
                : [...current, productId],
        );
    };

    const toggleSelectAll = () => {
        setSelectedIds((current) =>
            current.length === cart.length ? [] : cart.map((item) => item.MaSP),
        );
    };

    const goToCheckout = () => {
        window.sessionStorage.setItem("checkoutProductIds", JSON.stringify(selectedIds));
        window.location.assign("/checkout");
    };

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:py-10">
            <div className="mx-auto max-w-7xl">
                <nav aria-label="Điều hướng" className="mb-5 text-sm text-slate-500">
                    <ol className="flex items-center gap-2">
                        <li><Link className="hover:text-blue-700" href="/">Trang chủ</Link></li>
                        <li aria-hidden="true">/</li>
                        <li className="font-medium text-slate-700">Giỏ hàng</li>
                    </ol>
                </nav>

                <h1 className="mb-6 text-2xl font-bold text-slate-900 sm:text-3xl">
                    <span aria-hidden="true">🛒</span> Giỏ hàng của bạn
                    <span className="ml-2 text-lg font-medium text-slate-500">
                        ({quantityTotal} sản phẩm)
                    </span>
                </h1>

                {statusMessage && (
                    <div
                        aria-live="polite"
                        className={`mb-4 rounded-lg px-4 py-3 text-sm ${
                            needsLogin || statusMessage.startsWith("Không")
                                ? "bg-rose-50 text-rose-800"
                                : "bg-blue-50 text-blue-800"
                        }`}
                        role="status"
                    >
                        {statusMessage}
                        {needsLogin && (
                            <>
                                {" "}
                                <Link className="font-semibold underline" href="/login">
                                    Đăng nhập
                                </Link>
                            </>
                        )}
                    </div>
                )}

                {isLoading ? (
                    <div aria-live="polite" className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-slate-500" role="status">
                        Đang tải giỏ hàng...
                    </div>
                ) : needsLogin ? (
                    <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                        <span aria-hidden="true" className="text-5xl">👤</span>
                        <h2 className="mt-4 text-xl font-semibold text-slate-900">
                            Đăng nhập để xem giỏ hàng
                        </h2>
                        <p className="mt-2 text-slate-500">
                            Giỏ hàng được lưu theo tài khoản khách hàng trong hệ thống.
                        </p>
                        <Link
                            className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
                            href="/login"
                        >
                            Đăng nhập khách hàng
                        </Link>
                    </section>
                ) : loadFailed ? (
                    <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                        <h2 className="text-xl font-semibold text-slate-900">
                            Không thể tải giỏ hàng
                        </h2>
                        <p className="mt-2 text-slate-500">
                            Vui lòng thử lại sau ít phút.
                        </p>
                        <button
                            className="mt-6 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
                            onClick={() => void loadCart()}
                            type="button"
                        >
                            Thử lại
                        </button>
                    </section>
                ) : cart.length === 0 ? (
                    <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                        <span aria-hidden="true" className="text-5xl">🛒</span>
                        <h2 className="mt-4 text-xl font-semibold text-slate-900">
                            Giỏ hàng đang trống
                        </h2>
                        <p className="mt-2 text-slate-500">
                            Hãy chọn sản phẩm bạn yêu thích và thêm vào giỏ hàng nhé.
                        </p>
                        <Link
                            className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
                            href="/products"
                        >
                            ← Tiếp tục mua sắm
                        </Link>
                    </section>
                ) : (
                    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                        <section aria-label="Danh sách sản phẩm trong giỏ hàng" className="min-w-0">
                            <div className="mb-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                                <input
                                    aria-label="Chọn tất cả sản phẩm"
                                    checked={cart.length > 0 && selectedIds.length === cart.length}
                                    className="h-5 w-5 accent-blue-700"
                                    onChange={toggleSelectAll}
                                    type="checkbox"
                                />
                                <span className="font-medium text-slate-800">
                                    Tất cả ({cart.length})
                                </span>
                            </div>
                            <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
                                <div className="grid grid-cols-[52px_88px_minmax(180px,1fr)_130px_150px_140px_90px] bg-slate-100 text-sm font-semibold text-slate-700">
                                    <div className="px-3 py-4"></div>
                                    <div className="px-3 py-4">Ảnh</div>
                                    <div className="px-3 py-4">Sản phẩm</div>
                                    <div className="px-3 py-4">Đơn giá</div>
                                    <div className="px-3 py-4">Số lượng</div>
                                    <div className="px-3 py-4">Thành tiền</div>
                                    <div className="px-3 py-4">Thao tác</div>
                                </div>
                                {cart.map((item) => (
                                    <div
                                        className="grid grid-cols-[52px_88px_minmax(180px,1fr)_130px_150px_140px_90px] items-center border-t border-slate-200 text-sm"
                                        key={item.MaSP}
                                    >
                                        <div className="px-3 py-3">
                                            <input
                                                aria-label={`Chọn ${item.TenSP}`}
                                                checked={selectedSet.has(item.MaSP)}
                                                className="h-5 w-5 accent-blue-700"
                                                onChange={() => toggleSelected(item.MaSP)}
                                                type="checkbox"
                                            />
                                        </div>
                                        <div className="px-3 py-3">
                                            {item.AnhChinh ? (
                                                <Image
                                                    alt={item.TenSP}
                                                    className="h-16 w-16 rounded-lg object-contain"
                                                    height={64}
                                                    src={item.AnhChinh}
                                                    unoptimized
                                                    width={64}
                                                />
                                            ) : (
                                                <div aria-label="Chưa có ảnh sản phẩm" className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-2xl" role="img">
                                                    💻
                                                </div>
                                            )}
                                        </div>
                                        <Link className="px-3 py-3 font-medium text-slate-800 hover:text-blue-700" href={`/products/${item.MaSP}`}>
                                            {item.TenSP}
                                            {item.TenMau && <span className="mt-1 block text-xs text-slate-500">Màu: {item.TenMau}</span>}
                                        </Link>
                                        <div className="px-3 py-3 text-slate-700">{formatPrice(item.GiaBan)}</div>
                                        <QuantityControl item={item} isUpdating={isUpdating} onChange={changeQuantity} />
                                        <div className="px-3 py-3 font-semibold text-slate-900">
                                            {formatPrice(item.GiaBan * item.SoLuong)}
                                        </div>
                                        <div className="px-3 py-3">
                                            <RemoveButton isUpdating={isUpdating} item={item} onRemove={handleRemoveItem} />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-3 md:hidden">
                                {cart.map((item) => (
                                    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={item.MaSP}>
                                        <div className="flex gap-4">
                                            <input
                                                aria-label={`Chọn ${item.TenSP}`}
                                                checked={selectedSet.has(item.MaSP)}
                                                className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
                                                onChange={() => toggleSelected(item.MaSP)}
                                                type="checkbox"
                                            />
                                            {item.AnhChinh ? (
                                                <Image
                                                    alt={item.TenSP}
                                                    className="h-20 w-20 shrink-0 rounded-lg object-contain"
                                                    height={80}
                                                    src={item.AnhChinh}
                                                    unoptimized
                                                    width={80}
                                                />
                                            ) : (
                                                <div aria-label="Chưa có ảnh sản phẩm" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-2xl" role="img">
                                                    💻
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <Link className="font-semibold text-slate-800 hover:text-blue-700" href={`/products/${item.MaSP}`}>
                                                    {item.TenSP}
                                                </Link>
                                                {item.TenMau && <p className="mt-1 text-xs text-slate-500">Màu: {item.TenMau}</p>}
                                                <p className="mt-1 text-sm text-slate-500">{formatPrice(item.GiaBan)}</p>
                                                <p className="mt-1 font-semibold text-slate-900">
                                                    Thành tiền: {formatPrice(item.GiaBan * item.SoLuong)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                            <QuantityControl item={item} isUpdating={isUpdating} onChange={changeQuantity} />
                                            <RemoveButton isUpdating={isUpdating} item={item} onRemove={handleRemoveItem} />
                                        </div>
                                    </article>
                                ))}
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-3">
                                <Link
                                    className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                                    href="/products"
                                >
                                    ← Tiếp tục mua sắm
                                </Link>
                                <button
                                    className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={isUpdating}
                                    onClick={() => void loadCart()}
                                    type="button"
                                >
                                    ⟳ Cập nhật giỏ
                                </button>
                                <button
                                    className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={isUpdating}
                                    onClick={handleClearCart}
                                    type="button"
                                >
                                    🗑 Xóa tất cả
                                </button>
                            </div>
                        </section>

                        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-28">
                            <h2 className="text-lg font-bold text-slate-900">Tóm tắt đơn hàng</h2>
                            <dl className="mt-5 space-y-3 text-sm">
                                <div className="flex justify-between gap-4">
                                    <dt className="text-slate-600">Tạm tính</dt>
                                    <dd className="font-semibold text-slate-900">{formatPrice(subtotal)}</dd>
                                </div>
                                <div className="flex justify-between gap-4">
                                    <dt className="text-slate-600">Phí vận chuyển</dt>
                                    <dd className="font-semibold text-slate-900">{formatPrice(shippingFee)}</dd>
                                </div>
                                <div className="flex justify-between gap-4">
                                    <dt className="text-slate-600">Giảm giá</dt>
                                    <dd className="font-semibold text-slate-900">- 0đ</dd>
                                </div>
                            </dl>

                            <form
                                className="mt-5 flex gap-2"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    setStatusMessage(
                                        couponCode.trim()
                                            ? "Mã giảm giá chưa được cấu hình."
                                            : "Vui lòng nhập mã giảm giá.",
                                    );
                                }}
                            >
                                <label className="sr-only" htmlFor="coupon-code">Mã giảm giá</label>
                                <input
                                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                                    id="coupon-code"
                                    onChange={(event) => setCouponCode(event.target.value)}
                                    placeholder="Mã giảm giá"
                                    value={couponCode}
                                />
                                <button className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-800" type="submit">
                                    Áp dụng
                                </button>
                            </form>

                            <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                                <span className="font-bold text-slate-900">TỔNG CỘNG</span>
                                <span className="text-lg font-bold text-red-700">{formatPrice(total)}</span>
                            </div>

                            <button
                                className="mt-5 w-full rounded-lg bg-green-700 px-4 py-3 font-semibold text-white transition hover:bg-green-800"
                                disabled={selectedCart.length === 0}
                                type="button"
                                onClick={goToCheckout}
                            >
                                Tiến hành thanh toán →
                            </button>
                        </aside>
                    </div>
                )}
            </div>
        </main>
    );
}

function QuantityControl({
    item,
    isUpdating,
    onChange,
}: {
    item: CartItem;
    isUpdating: boolean;
    onChange: (productId: number, change: number) => void;
}) {
    return (
        <div className="px-3 py-3">
            <div aria-label={`Số lượng ${item.TenSP}`} className="inline-flex items-center rounded-lg border border-slate-300">
                <button
                    aria-label={`Giảm số lượng ${item.TenSP}`}
                    className="h-9 w-9 rounded-l-lg text-lg text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={isUpdating || item.SoLuong <= 1}
                    onClick={() => onChange(item.MaSP, -1)}
                    type="button"
                >
                    −
                </button>
                <span aria-live="polite" className="min-w-8 text-center text-sm font-semibold text-slate-800">
                    {item.SoLuong}
                </span>
                <button
                    aria-label={`Tăng số lượng ${item.TenSP}`}
                    className="h-9 w-9 rounded-r-lg text-lg text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={isUpdating || item.SoLuong >= item.SoLuongTon}
                    onClick={() => onChange(item.MaSP, 1)}
                    type="button"
                >
                    +
                </button>
            </div>
        </div>
    );
}

function RemoveButton({
    isUpdating,
    item,
    onRemove,
}: {
    isUpdating: boolean;
    item: CartItem;
    onRemove: (productId: number) => void;
}) {
    return (
        <button
            aria-label={`Xóa ${item.TenSP} khỏi giỏ hàng`}
            className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isUpdating}
            onClick={() => onRemove(item.MaSP)}
            type="button"
        >
            Xóa
        </button>
    );
}
