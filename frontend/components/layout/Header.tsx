"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { getCurrentAccount, type Account } from "@/services/authService";
import {
    CART_UPDATED_EVENT,
    CartApiError,
    getCart,
    type CartItem,
} from "@/services/cartService";

export default function Header() {
    const pathname = usePathname();
    const [account, setAccount] = useState<Account | null>(null);
    const [cartCount, setCartCount] = useState(0);

    useEffect(() => {
        let isCurrent = true;
        const handleAccountUpdate = (event: Event) => {
            const updatedAccount = (event as CustomEvent<Account>).detail;
            if (updatedAccount) setAccount(updatedAccount);
        };

        window.addEventListener("cptstore:account-updated", handleAccountUpdate);
        getCurrentAccount()
            .then((current) => {
                if (isCurrent) setAccount(current || null);
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                setAccount(null);
                if (!(error instanceof Error) ||
                    !["Vui lòng đăng nhập.", "Phiên đăng nhập không còn hợp lệ."].includes(error.message)) {
                    console.error("Không thể tải tài khoản trên thanh điều hướng:", error);
                }
            });

        return () => {
            isCurrent = false;
            window.removeEventListener("cptstore:account-updated", handleAccountUpdate);
        };
    }, [pathname]);

    useEffect(() => {
        if (account?.role !== "khach_hang") {
            return;
        }

        let isCurrent = true;
        let requestVersion = 0;
        const handleCartUpdate = (event: Event) => {
            const items = (event as CustomEvent<CartItem[]>).detail;
            if (!Array.isArray(items)) {
                return;
            }

            requestVersion += 1;
            setCartCount(items.reduce((total, item) => total + item.SoLuong, 0));
        };

        const currentRequest = ++requestVersion;
        getCart()
            .then((items) => {
                if (isCurrent && requestVersion === currentRequest) {
                    setCartCount(items.reduce((total, item) => total + item.SoLuong, 0));
                }
            })
            .catch((error: unknown) => {
                if (!isCurrent || requestVersion !== currentRequest) return;
                setCartCount(0);
                if (!(error instanceof CartApiError && error.status === 401)) {
                    console.error("Không thể tải số lượng giỏ hàng:", error);
                }
            });

        window.addEventListener(CART_UPDATED_EVENT, handleCartUpdate);

        return () => {
            isCurrent = false;
            window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdate);
        };
    }, [account]);

    if (pathname.startsWith("/admin")) {
        return null;
    }

    const visibleCartCount = account?.role === "khach_hang" ? cartCount : 0;

    return (
        <header className="sticky top-0 z-50 bg-white shadow-sm">
            {/* TOP HEADER */}
            <div className="bg-blue-700 text-white">
                <div className="mx-auto flex h-20 max-w-7xl items-center gap-8 px-6">
                    {/* LOGO */}
                    <Link
                        href="/"
                        className="flex shrink-0 items-center gap-2"
                    >
                        <span className="text-3xl">💻</span>

                        <span className="text-2xl font-extrabold tracking-tight">
                            CPTStore
                        </span>
                    </Link>

                    {/* SEARCH */}
                    <div className="hidden flex-1 md:block">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Tìm laptop, PC, linh kiện..."
                                className="w-full rounded-lg border-0 bg-white px-5 py-3 pr-12 text-sm text-gray-800 outline-none placeholder:text-gray-400"
                            />

                            <button
                                type="button"
                                className="absolute right-0 top-0 flex h-full w-12 items-center justify-center rounded-r-lg text-gray-500 hover:text-blue-600"
                            >
                                🔍
                            </button>
                        </div>
                    </div>

                    {/* MENU */}
                    <nav className="hidden items-center gap-6 lg:flex">
                        <Link
                            href="/"
                            className="font-medium hover:text-blue-200"
                        >
                            Trang chủ
                        </Link>

                        <Link
                            href="/products"
                            className="font-medium hover:text-blue-200"
                        >
                            Sản phẩm
                        </Link>

                        <Link
                            href="/cart"
                            aria-label={`Giỏ hàng${visibleCartCount > 0 ? `, ${visibleCartCount} sản phẩm` : ""}`}
                            className="inline-flex items-center gap-1.5 font-medium hover:text-blue-200"
                        >
                            <span>🛒 Giỏ hàng</span>
                            {visibleCartCount > 0 && (
                                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold leading-none text-white">
                                    {visibleCartCount > 99 ? "99+" : visibleCartCount}
                                </span>
                            )}
                        </Link>

                        <Link
                            href="/account"
                            aria-label={account ? `Tài khoản của ${account.name}` : "Tài khoản"}
                            title={account?.name}
                            className="max-w-44 truncate font-medium hover:text-blue-200"
                        >
                            👤 {account?.name || "Tài khoản"}
                        </Link>
                    </nav>
                </div>
            </div>

            {/* MANAGEMENT ACCESS */}
            <div className="border-b bg-white">
                <div className="mx-auto flex max-w-7xl justify-end gap-5 px-6">
                    <Link
                        href={account?.role === "nhan_vien" ? "/admin" : "/employee/login"}
                        className="py-2 text-sm text-gray-600 transition hover:text-blue-600"
                    >
                        {account?.role === "nhan_vien"
                            ? "🏬 Vào trang quản lý"
                            : "🔑 Đăng nhập quản lý"}
                    </Link>
                </div>
            </div>
        </header>
    );
}