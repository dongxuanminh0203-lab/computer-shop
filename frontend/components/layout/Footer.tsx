"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
    defaultFooterSettings,
    getFooterSettings,
    type FooterSettings,
} from "@/services/footerService";
import { getCurrentAccount } from "@/services/authService";

export default function Footer() {
    const pathname = usePathname();
    const [settings, setSettings] = useState<FooterSettings>(defaultFooterSettings);
    const [isCustomerLoggedIn, setIsCustomerLoggedIn] = useState<boolean | null>(null);

    useEffect(() => {
        let isCurrent = true;
        getFooterSettings()
            .then((data) => {
                if (isCurrent) setSettings(data);
            })
            .catch((error: unknown) => {
                console.error("Không thể tải nội dung cuối trang:", error);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    useEffect(() => {
        let isCurrent = true;
        getCurrentAccount()
            .then((account) => {
                if (isCurrent) setIsCustomerLoggedIn(account?.role === "khach_hang");
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                setIsCustomerLoggedIn(false);
                if (!(error instanceof Error) ||
                    !["Vui lòng đăng nhập.", "Phiên đăng nhập không còn hợp lệ."].includes(error.message)) {
                    console.error("Không thể kiểm tra tài khoản cho liên kết cuối trang:", error);
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [pathname]);

    if (pathname.startsWith("/admin")) {
        return null;
    }

    const links = settings.LienKet.filter((item) =>
        !(isCustomerLoggedIn && (
            item.TieuDe.trim().toLocaleLowerCase("vi") === "đăng nhập" ||
            item.DuongDan === "/login"
        ))
    );

    return (
        <footer className="border-t bg-gray-900 text-white">
            <div className="mx-auto max-w-7xl px-6 py-10">
                <div className="grid gap-8 md:grid-cols-3">
                    <div>
                        <h2 className="mb-3 text-xl font-bold">{settings.TenCuaHang}</h2>

                        <p className="text-sm text-gray-400">{settings.MoTa}</p>
                    </div>

                    <div>
                        <h3 className="mb-3 font-semibold">
                            Liên kết
                        </h3>

                        <div className="flex flex-col items-start gap-2 text-sm text-gray-400">
                            {links.map((item) => item.DuongDan.startsWith("/") ? (
                                <Link
                                    key={`${item.TieuDe}-${item.DuongDan}`}
                                    href={item.DuongDan}
                                    className="transition hover:text-white"
                                >
                                    {item.TieuDe}
                                </Link>
                            ) : (
                                <a
                                    key={`${item.TieuDe}-${item.DuongDan}`}
                                    href={item.DuongDan}
                                    className="transition hover:text-white"
                                >
                                    {item.TieuDe}
                                </a>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-3 font-semibold">
                            Liên hệ
                        </h3>

                        <div className="space-y-2 text-sm text-gray-400">
                            <p>
                                Email: <a className="hover:text-white" href={`mailto:${settings.Email}`}>{settings.Email}</a>
                            </p>
                            <p>
                                Hotline: <a className="hover:text-white" href={`tel:${settings.DienThoai.replace(/[^\d+]/g, "")}`}>{settings.DienThoai}</a>
                            </p>
                            <p>Địa chỉ: {settings.DiaChi}</p>
                        </div>
                    </div>
                </div>

                <div className="mt-8 border-t border-gray-700 pt-6 text-center text-sm text-gray-500">
                    {settings.BanQuyen}
                </div>
            </div>
        </footer>
    );
}