"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import {
    changeCustomerPassword,
    deleteCustomerAddress,
    getCustomerAddresses,
    getFavoriteProducts,
    removeFavoriteProduct,
    saveCustomerAddress,
    type CustomerAddress,
    type FavoriteProduct,
} from "@/services/customerAccountService";

const inputClassName =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
const cardClassName =
    "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

function Feedback({ error, message }: { error: string; message: string }) {
    return (
        <>
            {error && (
                <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </p>
            )}
            {message && (
                <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {message}
                </p>
            )}
        </>
    );
}

export function OrdersPanel({
    compact = false,
    onViewAll,
}: {
    compact?: boolean;
    onViewAll?: () => void;
}) {
    return (
        <section className={cardClassName}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-slate-900">Đơn hàng của tôi</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Theo dõi các đơn hàng gần đây của bạn.
                    </p>
                </div>
                {compact && onViewAll && (
                    <button
                        type="button"
                        onClick={onViewAll}
                        className="text-sm font-semibold text-blue-700 hover:text-blue-900"
                    >
                        Xem tất cả
                    </button>
                )}
            </div>
            <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
                <span className="text-3xl" aria-hidden="true">📦</span>
                <p className="mt-3 text-sm font-semibold text-slate-700">Chưa có đơn hàng</p>
                <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
                    Lịch sử đơn hàng sẽ hiển thị tại đây sau khi chức năng đặt hàng được kết nối.
                </p>
                <Link
                    href="/products"
                    className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                    Khám phá sản phẩm
                </Link>
            </div>
        </section>
    );
}

export function AddressBook({
    accountName,
    accountPhone,
}: {
    accountName: string;
    accountPhone: string;
}) {
    const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
    const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        let active = true;
        getCustomerAddresses()
            .then((items) => {
                if (active) setAddresses(items);
            })
            .catch((requestError: unknown) => {
                if (active) {
                    setError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Không thể tải sổ địa chỉ.",
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const items = await saveCustomerAddress({
                HoTenNguoiNhan: String(values.get("recipientName") || ""),
                SoDienThoai: String(values.get("phone") || ""),
                DiaChi: String(values.get("address") || ""),
                MacDinh: values.get("isDefault") === "on",
            }, editingAddress?.MaDC);
            setAddresses(items);
            setEditingAddress(null);
            form.reset();
            setMessage("Đã lưu địa chỉ giao hàng.");
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Không thể lưu địa chỉ lúc này.",
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (addressId: number) => {
        setError("");
        setMessage("");
        try {
            setAddresses(await deleteCustomerAddress(addressId));
            if (editingAddress?.MaDC === addressId) setEditingAddress(null);
            setMessage("Đã xóa địa chỉ.");
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Không thể xóa địa chỉ lúc này.",
            );
        }
    };

    return (
        <section className={cardClassName}>
            <h2 className="text-lg font-bold text-slate-900">Sổ địa chỉ</h2>
            <p className="mt-1 text-sm text-slate-500">
                Lưu địa chỉ nhận hàng để thuận tiện cho những lần mua sắm sau.
            </p>
            <div className="mt-6">
                <Feedback error={error} message={message} />
                {loading ? (
                    <p className="py-6 text-center text-sm text-slate-500">Đang tải địa chỉ...</p>
                ) : (
                    <div className="space-y-3">
                        {addresses.map((address) => (
                            <article key={address.MaDC} className="rounded-xl border border-slate-200 p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-semibold text-slate-900">{address.HoTenNguoiNhan}</h3>
                                            {address.MacDinh && (
                                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                    Mặc định
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-sm text-slate-600">{address.SoDienThoai}</p>
                                        <p className="mt-1 text-sm leading-6 text-slate-600">{address.DiaChi}</p>
                                    </div>
                                    <div className="flex gap-3 text-sm font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingAddress(address);
                                                setError("");
                                                setMessage("");
                                            }}
                                            className="text-blue-700 hover:text-blue-900"
                                        >
                                            Sửa
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleDelete(address.MaDC)}
                                            className="text-red-600 hover:text-red-800"
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                        {addresses.length === 0 && (
                            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                                Bạn chưa lưu địa chỉ giao hàng nào.
                            </p>
                        )}
                    </div>
                )}
            </div>

            <form key={editingAddress?.MaDC ?? "new"} onSubmit={handleSubmit} className="mt-7 border-t border-slate-100 pt-6">
                <h3 className="font-semibold text-slate-900">
                    {editingAddress ? "Cập nhật địa chỉ" : "Thêm địa chỉ mới"}
                </h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold text-slate-700">
                        Người nhận
                        <input
                            name="recipientName"
                            required
                            maxLength={150}
                            defaultValue={editingAddress?.HoTenNguoiNhan ?? accountName}
                            autoComplete="name"
                            className={inputClassName}
                        />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">
                        Số điện thoại
                        <input
                            name="phone"
                            type="tel"
                            required
                            pattern="[\d\s()+-]{10,20}"
                            defaultValue={editingAddress?.SoDienThoai ?? accountPhone}
                            autoComplete="tel"
                            className={inputClassName}
                        />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
                        Địa chỉ
                        <textarea
                            name="address"
                            required
                            maxLength={500}
                            rows={3}
                            defaultValue={editingAddress?.DiaChi ?? ""}
                            autoComplete="street-address"
                            className={inputClassName}
                        />
                    </label>
                </div>
                <label className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                    <input
                        name="isDefault"
                        type="checkbox"
                        defaultChecked={editingAddress?.MacDinh ?? addresses.length === 0}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                    />
                    Đặt làm địa chỉ mặc định
                </label>
                <div className="mt-5 flex flex-wrap gap-3">
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? "Đang lưu..." : editingAddress ? "Cập nhật địa chỉ" : "Thêm địa chỉ"}
                    </button>
                    {editingAddress && (
                        <button
                            type="button"
                            onClick={() => setEditingAddress(null)}
                            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            Hủy
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
}

export function ChangePasswordForm() {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        setSaving(true);
        setError("");
        setMessage("");

        try {
            setMessage(await changeCustomerPassword({
                currentPassword: String(values.get("currentPassword") || ""),
                newPassword: String(values.get("newPassword") || ""),
                confirmPassword: String(values.get("confirmPassword") || ""),
            }));
            form.reset();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Không thể đổi mật khẩu lúc này.",
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className={cardClassName}>
            <h2 className="text-lg font-bold text-slate-900">Đổi mật khẩu</h2>
            <p className="mt-1 text-sm text-slate-500">
                Dùng mật khẩu hiện tại để xác nhận thay đổi.
            </p>
            <div className="mt-6">
                <Feedback error={error} message={message} />
                <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
                    <label className="block text-sm font-semibold text-slate-700">
                        Mật khẩu hiện tại
                        <input
                            name="currentPassword"
                            type="password"
                            required
                            autoComplete="current-password"
                            className={inputClassName}
                        />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">
                        Mật khẩu mới
                        <input
                            name="newPassword"
                            type="password"
                            required
                            minLength={8}
                            maxLength={128}
                            autoComplete="new-password"
                            className={inputClassName}
                        />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">
                        Nhập lại mật khẩu mới
                        <input
                            name="confirmPassword"
                            type="password"
                            required
                            minLength={8}
                            maxLength={128}
                            autoComplete="new-password"
                            className={inputClassName}
                        />
                    </label>
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                    </button>
                </form>
            </div>
        </section>
    );
}

export function FavoriteProducts() {
    const [products, setProducts] = useState<FavoriteProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getFavoriteProducts()
            .then((items) => {
                if (active) setProducts(items);
            })
            .catch((requestError: unknown) => {
                if (active) {
                    setError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Không thể tải sản phẩm yêu thích.",
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleRemove = async (productId: number) => {
        setError("");
        try {
            await removeFavoriteProduct(productId);
            setProducts((current) => current.filter((product) => product.MaSP !== productId));
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Không thể xóa sản phẩm yêu thích.",
            );
        }
    };

    return (
        <section className={cardClassName}>
            <h2 className="text-lg font-bold text-slate-900">Sản phẩm yêu thích</h2>
            <p className="mt-1 text-sm text-slate-500">
                Những sản phẩm bạn đã lưu sẽ được hiển thị tại đây.
            </p>
            {error && (
                <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </p>
            )}
            {loading ? (
                <p className="py-8 text-center text-sm text-slate-500">Đang tải sản phẩm yêu thích...</p>
            ) : products.length > 0 ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {products.map((product) => (
                        <article key={product.MaSP} className="overflow-hidden rounded-xl border border-slate-200">
                            <Link href={`/products/${product.MaSP}`} className="block">
                                <div className="flex h-44 items-center justify-center bg-slate-50">
                                    {product.AnhChinh ? (
                                        <Image
                                            src={product.AnhChinh}
                                            alt={product.TenSP}
                                            width={320}
                                            height={220}
                                            unoptimized
                                            className="h-full w-full object-contain p-4"
                                        />
                                    ) : (
                                        <span className="text-sm text-slate-400">Chưa có hình ảnh</span>
                                    )}
                                </div>
                                <div className="p-4">
                                    <h3 className="line-clamp-2 min-h-10 font-semibold text-slate-800">{product.TenSP}</h3>
                                    <p className="mt-2 font-bold text-rose-600">
                                        {new Intl.NumberFormat("vi-VN").format(product.GiaBan)}đ
                                    </p>
                                    <p className={`mt-1 text-xs ${product.SoLuongTon > 0 ? "text-emerald-700" : "text-slate-500"}`}>
                                        {product.SoLuongTon > 0 ? "Còn hàng" : "Tạm hết hàng"}
                                    </p>
                                </div>
                            </Link>
                            <button
                                type="button"
                                onClick={() => void handleRemove(product.MaSP)}
                                className="w-full border-t border-slate-100 px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                            >
                                Xóa khỏi yêu thích
                            </button>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
                    <p className="text-sm text-slate-600">Bạn chưa lưu sản phẩm yêu thích nào.</p>
                    <Link href="/products" className="mt-4 inline-flex rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800">
                        Khám phá sản phẩm
                    </Link>
                </div>
            )}
        </section>
    );
}
