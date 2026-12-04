"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getCurrentAccount, logout, type Account } from "@/services/authService";

const navigation = [
    { href: "/admin", label: "Báo cáo thống kê", icon: "overview" },
    { href: "/admin/products", label: "Sản phẩm", icon: "products" },
    { href: "/admin/inventory", label: "Kho hàng", icon: "inventory" },
    { href: "/admin/purchases", label: "Phiếu nhập", icon: "purchases" },
    { href: "/admin/footer", label: "Nội dung cuối trang", icon: "footer" },
    { href: "/admin/orders", label: "Đơn hàng", icon: "orders" },
    { href: "/admin/customers", label: "Khách hàng", icon: "customers" },
    { href: "/admin/employees", label: "Nhân viên", icon: "employees" },
] as const;

function NavigationLinks({
    mobile = false,
    isManager,
}: {
    mobile?: boolean;
    isManager: boolean;
}) {
    const pathname = usePathname();
    const visibleNavigation = navigation.filter((item) =>
        isManager || (item.href !== "/admin" && item.href !== "/admin/employees"),
    );

    return (
        <nav
            aria-label="Điều hướng quản lý"
            className={mobile ? "flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden" : "space-y-1"}
        >
            {visibleNavigation.map((item) => {
                const active = item.href === "/admin"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={[
                            "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                            mobile ? "" : "w-full",
                            active
                                ? mobile
                                    ? "bg-blue-600 text-white"
                                    : "bg-blue-600/15 text-blue-300"
                                : mobile
                                    ? "text-slate-600 hover:bg-slate-100"
                                    : "text-slate-400 hover:bg-white/5 hover:text-white",
                        ].join(" ")}
                    >
                        <NavIcon name={item.icon} />
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}

function NavIcon({
    name,
}: {
    name: "overview" | "products" | "inventory" | "purchases" | "footer" | "orders" | "customers" | "employees";
}) {
    return (
        <svg
            aria-hidden="true"
            className="h-5 w-5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.7"
            viewBox="0 0 24 24"
        >
            {name === "overview" ? (
                <>
                    <rect height="8" rx="1.5" width="8" x="3" y="3" />
                    <rect height="5" rx="1.5" width="8" x="13" y="3" />
                    <rect height="8" rx="1.5" width="8" x="13" y="12" />
                    <rect height="5" rx="1.5" width="8" x="3" y="15" />
                </>
            ) : name === "orders" ? (
                <>
                    <path d="M6 3h12v18H6z" />
                    <path d="M9 7h6M9 11h6M9 15h4" />
                </>
            ) : name === "inventory" ? (
                <>
                    <path d="M3 9h18v11H3zM5 9l2-5h10l2 5" />
                    <path d="M8 14h8M12 11v6" />
                </>
            ) : name === "purchases" ? (
                <>
                    <path d="M4 4h16v16H4z" />
                    <path d="M8 8h8M8 12h8M8 16h4" />
                    <path d="M7 2v4m10-4v4" />
                </>
            ) : name === "footer" ? (
                <>
                    <path d="M4 4h16v16H4z" />
                    <path d="M4 14h16" />
                    <path d="M8 18h8" />
                </>
            ) : name === "customers" ? (
                <>
                    <circle cx="9" cy="8" r="3" />
                    <path d="M3.5 20v-1.5A5.5 5.5 0 0 1 9 13a5.5 5.5 0 0 1 5.5 5.5V20" />
                    <path d="M16 11a3 3 0 1 0 0-6M17.5 13.5A5.5 5.5 0 0 1 21 18.5V20" />
                </>
            ) : name === "employees" ? (
                <>
                    <rect height="8" rx="1.5" width="14" x="5" y="8" />
                    <path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8M5 12.5h14" />
                    <circle cx="12" cy="12.5" r="1.5" />
                    <path d="M7 16v2m10-2v2" />
                </>
            ) : (
                <>
                    <path d="m3 7 9-4 9 4-9 4-9-4Z" />
                    <path d="M3 7v10l9 4 9-4V7M12 11v10" />
                </>
            )}
        </svg>
    );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const [account, setAccount] = useState<Account | null>(null);
    const [checking, setChecking] = useState(true);
    const [error, setError] = useState("");
    const isManager = account?.staffLevel === "quan_ly";

    useEffect(() => {
        getCurrentAccount()
            .then((current) => {
                if (current?.role === "nhan_vien") {
                    setAccount(current);
                    if (current.staffLevel !== "quan_ly" && window.location.pathname === "/admin") {
                        router.replace("/admin/products");
                    }
                }
            })
            .catch((requestError: unknown) => {
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Không thể xác thực phiên đăng nhập."
                );
            })
            .finally(() => setChecking(false));
    }, [router]);

    const handleLogout = async () => {
        setError("");

        try {
            await logout();
            router.replace("/login");
            router.refresh();
        } catch (logoutError) {
            setError(
                logoutError instanceof Error
                    ? logoutError.message
                    : "Không thể đăng xuất lúc này."
            );
        }
    };

    if (checking) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-sm text-slate-500">
                Đang xác thực tài khoản quản lý...
            </div>
        );
    }

    if (!account) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
                <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                        <NavIcon name="overview" />
                    </div>
                    <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
                        CPTStore · Admin
                    </p>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                        Khu vực quản lý
                    </h1>
                    <p role="alert" className="mt-3 text-sm leading-6 text-slate-500">
                        {error || "Vui lòng đăng nhập bằng tài khoản nhân viên để tiếp tục."}
                    </p>
                    <Link
                        href="/login"
                        className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                    >
                        Đăng nhập
                    </Link>
                </section>
            </div>
        );
    }

    const restrictedPage = pathname === "/admin" || pathname.startsWith("/admin/employees");
    const redirectingEmployee = !isManager && pathname === "/admin";
    const pageTitle = pathname === "/admin"
        ? "Báo cáo thống kê"
        : pathname === "/admin/products"
        ? "Sản phẩm"
        : pathname.startsWith("/admin/inventory")
            ? "Kho hàng"
            : pathname.startsWith("/admin/purchases")
                ? "Phiếu nhập"
            : pathname.startsWith("/admin/footer")
                ? "Nội dung cuối trang"
            : pathname.startsWith("/admin/orders")
                ? "Đơn hàng"
                : pathname.startsWith("/admin/customers")
                    ? "Khách hàng"
                    : pathname.startsWith("/admin/employees")
                        ? "Nhân viên"
                        : "Tổng quan";

    return (
        <div className="min-h-screen bg-[#f6f8fb] text-slate-900">
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#101b34] px-4 py-6 lg:flex">
                <Link href="/admin" className="flex items-center gap-3 px-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                        <NavIcon name="products" />
                    </span>
                    <span>
                        <span className="block text-base font-bold tracking-tight text-white">CPTStore</span>
                        <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                            Management
                        </span>
                    </span>
                </Link>

                <div className="mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Cửa hàng
                </div>
                <div className="mt-3">
                    <NavigationLinks isManager={isManager} />
                </div>

                <div className="mt-auto space-y-4">
                    <Link
                        href="/"
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
                            <path d="M14 3h7v7m-11 4L21 3M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" />
                        </svg>
                        Xem cửa hàng
                    </Link>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                        <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600/20 text-sm font-bold text-blue-300">
                                {account.name.trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-white">{account.name}</span>
                                <span className="mt-0.5 block text-xs text-slate-400">
                                    {isManager ? "Quản lý" : "Nhân viên"}
                                </span>
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="mt-4 w-full rounded-lg border border-white/10 px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/5 hover:text-white"
                        >
                            Đăng xuất
                        </button>
                    </div>
                </div>
            </aside>

            <div className="lg:pl-64">
                <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
                    <div className="flex h-[68px] items-center justify-between px-4 sm:px-7 lg:px-9">
                        <div>
                            <p className="text-[11px] font-medium text-slate-400">CPTStore / Quản lý</p>
                            <h1 className="mt-0.5 text-sm font-semibold text-slate-800">{pageTitle}</h1>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Đang hoạt động
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                                {account.name.trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="hidden text-sm font-medium text-slate-700 sm:block">{account.name}</span>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                            >
                                Thoát
                            </button>
                        </div>
                    </div>
                    <NavigationLinks mobile isManager={isManager} />
                </header>

                {error && (
                    <p role="alert" className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-7 lg:mx-9">
                        {error}
                    </p>
                )}

                <div className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
                    {redirectingEmployee ? (
                        <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                            Đang chuyển đến trang sản phẩm...
                        </p>
                    ) : !isManager && restrictedPage ? (
                        <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                            Nhân viên không có quyền xem báo cáo thống kê hoặc quản lý tài khoản nhân viên.
                        </section>
                    ) : children}
                </div>
            </div>
        </div>
    );
}
