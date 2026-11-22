"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
    getCurrentAccount,
    logout,
    updateCustomerProfile,
    type Account,
} from "@/services/authService";
import {
    AddressBook,
    ChangePasswordForm,
    FavoriteProducts,
    OrdersPanel,
} from "@/components/auth/CustomerAccountPanels";

const sections = [
    { id: "profile", label: "Thông tin cá nhân", icon: "👤" },
    { id: "orders", label: "Đơn hàng của tôi", icon: "🧾" },
    { id: "addresses", label: "Sổ địa chỉ", icon: "📍" },
    { id: "security", label: "Đổi mật khẩu", icon: "🔒" },
    { id: "favorites", label: "Sản phẩm yêu thích", icon: "♡" },
] as const;

type AccountSection = (typeof sections)[number]["id"];

const inputClassName =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

function initials(name: string) {
    return name.trim().split(/\s+/).slice(-2).map((part) => part[0]).join("").toUpperCase();
}

export default function CustomerAccount() {
    const router = useRouter();
    const [account, setAccount] = useState<Account | null>(null);
    const [section, setSection] = useState<AccountSection>("profile");
    const [checking, setChecking] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        getCurrentAccount()
            .then((current) => {
                if (current?.role === "nhan_vien") {
                    router.replace("/admin");
                    return;
                }
                if (current?.role === "khach_hang") setAccount(current);
            })
            .catch((requestError: unknown) => {
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Không thể kiểm tra phiên đăng nhập."
                );
            })
            .finally(() => setChecking(false));
    }, [router]);

    const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!account) return;

        setSaving(true);
        setError("");
        setMessage("");
        const values = new FormData(event.currentTarget);

        try {
            const result = await updateCustomerProfile({
                fullName: String(values.get("fullName") || ""),
                phone: String(values.get("phone") || ""),
                dateOfBirth: String(values.get("dateOfBirth") || ""),
                gender: String(values.get("gender") || ""),
            });
            if (!result.data?.account) {
                throw new Error("Không nhận được thông tin tài khoản sau khi cập nhật.");
            }
            setAccount(result.data.account);
            window.dispatchEvent(new CustomEvent("cptstore:account-updated", {
                detail: result.data.account,
            }));
            setMessage(result.message || "Đã cập nhật thông tin cá nhân.");
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Không thể cập nhật thông tin lúc này."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        setError("");
        try {
            await logout();
            router.replace("/login");
            router.refresh();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Không thể đăng xuất lúc này."
            );
            setLoggingOut(false);
        }
    };

    if (checking) {
        return (
            <div className="flex min-h-[65vh] items-center justify-center px-6 text-sm text-slate-500">
                Đang tải tài khoản của bạn...
            </div>
        );
    }

    if (!account) {
        return (
            <div className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-4 py-12 sm:px-6">
                <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl">👤</span>
                    <h1 className="mt-5 text-2xl font-bold text-slate-900">Tài khoản khách hàng</h1>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                        {error || "Đăng nhập để quản lý thông tin cá nhân và theo dõi đơn hàng."}
                    </p>
                    <div className="mt-6 flex flex-col gap-3">
                        <Link href="/login" className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800">
                            Đăng nhập
                        </Link>
                        <Link href="/register" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                            Tạo tài khoản mới
                        </Link>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div className="bg-[#f5f7fb] px-4 py-8 sm:px-6 lg:py-10">
            <div className="mx-auto max-w-7xl">
                <div className="mb-6">
                    <p className="text-sm text-slate-500">
                        <Link href="/" className="transition hover:text-blue-700">Trang chủ</Link>
                        <span className="mx-2">/</span>
                        <span className="font-medium text-slate-800">Tài khoản của tôi</span>
                    </p>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Tài khoản của tôi
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">Quản lý thông tin và hoạt động mua sắm của bạn.</p>
                </div>

                {error && (
                    <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </p>
                )}

                <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
                    <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex flex-col items-center border-b border-slate-100 px-5 py-7 text-center">
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-800 ring-4 ring-blue-50">
                                {initials(account.name)}
                            </div>
                            <h2 className="mt-4 max-w-full truncate text-base font-bold text-slate-900">{account.name}</h2>
                            <p className="mt-1 max-w-full truncate text-sm text-slate-500">{account.email}</p>
                            <span className="mt-3 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                Tài khoản khách hàng
                            </span>
                        </div>

                        <nav aria-label="Điều hướng tài khoản" className="space-y-1 p-3">
                            {sections.map((item) => {
                                const active = section === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        aria-current={active ? "page" : undefined}
                                        onClick={() => {
                                            setSection(item.id);
                                            setError("");
                                            setMessage("");
                                        }}
                                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                                            active
                                                ? "bg-blue-700 text-white shadow-sm"
                                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                        }`}
                                    >
                                        <span aria-hidden="true" className="text-base">{item.icon}</span>
                                        {item.label}
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="border-t border-slate-100 p-3">
                            <button
                                type="button"
                                disabled={loggingOut}
                                onClick={handleLogout}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                            >
                                <span aria-hidden="true">⏻</span>
                                {loggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                            </button>
                        </div>
                    </aside>

                    <section className="min-w-0 space-y-6">
                        {section === "profile" ? (
                            <>
                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                                    <div className="mb-6 border-b border-slate-100 pb-5">
                                        <h2 className="text-lg font-bold text-slate-900">Thông tin cá nhân</h2>
                                        <p className="mt-1 text-sm text-slate-500">Cập nhật thông tin liên hệ của bạn.</p>
                                    </div>
                                    {message && (
                                        <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                                            {message}
                                        </p>
                                    )}
                                    <form onSubmit={handleProfileSubmit} className="space-y-5">
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Họ và tên
                                                <input
                                                    name="fullName"
                                                    autoComplete="name"
                                                    required
                                                    maxLength={150}
                                                    defaultValue={account.name}
                                                    className={inputClassName}
                                                />
                                            </label>
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Email
                                                <input
                                                    type="email"
                                                    value={account.email}
                                                    readOnly
                                                    className={`${inputClassName} cursor-not-allowed bg-slate-50 text-slate-500`}
                                                />
                                                <span className="mt-1 block text-xs font-normal text-slate-400">Email đăng nhập không thể thay đổi.</span>
                                            </label>
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Số điện thoại
                                                <input
                                                    name="phone"
                                                    type="tel"
                                                    autoComplete="tel"
                                                    required
                                                    pattern="[\d\s()+-]{10,20}"
                                                    defaultValue={account.phone}
                                                    className={inputClassName}
                                                />
                                            </label>
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Ngày sinh
                                                <input
                                                    name="dateOfBirth"
                                                    type="date"
                                                    defaultValue={account.dateOfBirth}
                                                    className={inputClassName}
                                                />
                                            </label>
                                            <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
                                                Giới tính
                                                <select name="gender" defaultValue={account.gender} className={inputClassName}>
                                                    <option value="">Không chọn</option>
                                                    <option value="Nam">Nam</option>
                                                    <option value="Nữ">Nữ</option>
                                                    <option value="Khác">Khác</option>
                                                </select>
                                            </label>
                                        </div>
                                        <div className="flex flex-wrap gap-3 pt-1">
                                            <button
                                                type="submit"
                                                disabled={saving}
                                                className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                {saving ? "Đang lưu..." : "Lưu thay đổi"}
                                            </button>
                                            <button
                                                type="reset"
                                                onClick={() => setMessage("")}
                                                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                            >
                                                Hủy
                                            </button>
                                        </div>
                                    </form>
                                </div>

                            </>
                        ) : section === "orders" ? (
                            <OrdersPanel />
                        ) : section === "addresses" ? (
                            <AddressBook accountName={account.name} accountPhone={account.phone} />
                        ) : section === "security" ? (
                            <ChangePasswordForm />
                        ) : (
                            <FavoriteProducts />
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}
