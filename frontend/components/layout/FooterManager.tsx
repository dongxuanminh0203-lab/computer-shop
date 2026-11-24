"use client";

import { useEffect, useState } from "react";

import {
    defaultFooterSettings,
    getFooterSettings,
    saveFooterSettings,
    type FooterSettings,
} from "@/services/footerService";

export default function FooterManager() {
    const [settings, setSettings] = useState<FooterSettings>(defaultFooterSettings);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrent = true;
        getFooterSettings()
            .then((data) => {
                if (isCurrent) setSettings(data);
            })
            .catch((requestError: unknown) => {
                if (isCurrent) {
                    setError(requestError instanceof Error
                        ? requestError.message
                        : "Không thể tải nội dung cuối trang.");
                }
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    const updateField = (field: keyof Omit<FooterSettings, "LienKet">, value: string) => {
        setSettings((current) => ({ ...current, [field]: value }));
    };

    const updateLink = (index: number, field: "TieuDe" | "DuongDan", value: string) => {
        setSettings((current) => ({
            ...current,
            LienKet: current.LienKet.map((link, linkIndex) =>
                linkIndex === index ? { ...link, [field]: value } : link
            ),
        }));
    };

    const save = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const saved = await saveFooterSettings({
                ...settings,
                LienKet: settings.LienKet.filter((link) =>
                    link.TieuDe.trim() && link.DuongDan.trim()
                ),
            });
            setSettings(saved);
            setMessage("Đã lưu nội dung cuối trang.");
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Không thể lưu nội dung cuối trang.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <p className="text-sm text-slate-500">Đang tải cấu hình...</p>;
    }

    return (
        <form onSubmit={save} className="space-y-6">
            <header>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Cửa hàng</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">Nội dung cuối trang</h2>
                <p className="mt-1 text-sm text-slate-500">
                    Chỉnh phần footer hiển thị cuối trang chủ và các trang cửa hàng.
                </p>
            </header>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-bold text-slate-900">Thông tin cửa hàng</h3>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <label className="text-sm font-medium text-slate-700">
                        Tên cửa hàng
                        <input required maxLength={100} value={settings.TenCuaHang} onChange={(event) => updateField("TenCuaHang", event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                        Email
                        <input type="email" maxLength={254} value={settings.Email} onChange={(event) => updateField("Email", event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                    </label>
                    <label className="text-sm font-medium text-slate-700 md:col-span-2">
                        Mô tả
                        <textarea maxLength={500} rows={2} value={settings.MoTa} onChange={(event) => updateField("MoTa", event.target.value)} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                        Hotline
                        <input maxLength={50} value={settings.DienThoai} onChange={(event) => updateField("DienThoai", event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                        Địa chỉ
                        <input maxLength={255} value={settings.DiaChi} onChange={(event) => updateField("DiaChi", event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                    </label>
                    <label className="text-sm font-medium text-slate-700 md:col-span-2">
                        Dòng bản quyền
                        <input maxLength={200} value={settings.BanQuyen} onChange={(event) => updateField("BanQuyen", event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
                    </label>
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="font-bold text-slate-900">Liên kết</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Dùng đường dẫn nội bộ như /products hoặc URL https://, mailto:, tel:.
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={settings.LienKet.length >= 12}
                        onClick={() => setSettings((current) => ({
                            ...current,
                            LienKet: [...current.LienKet, { TieuDe: "", DuongDan: "" }],
                        }))}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
                    >
                        + Thêm liên kết
                    </button>
                </div>

                <div className="mt-4 space-y-3">
                    {settings.LienKet.map((link, index) => (
                        <div key={index} className="grid gap-3 rounded-xl border border-slate-100 p-3 md:grid-cols-[minmax(160px,0.8fr)_minmax(220px,1.2fr)_auto]">
                            <label className="text-xs font-semibold text-slate-500">
                                Tên hiển thị
                                <input required maxLength={50} value={link.TieuDe} onChange={(event) => updateLink(index, "TieuDe", event.target.value)} placeholder="Ví dụ: Chính sách bảo hành" className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900" />
                            </label>
                            <label className="text-xs font-semibold text-slate-500">
                                Đường dẫn
                                <input required maxLength={500} value={link.DuongDan} onChange={(event) => updateLink(index, "DuongDan", event.target.value)} placeholder="/products hoặc https://example.com" className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900" />
                            </label>
                            <button
                                type="button"
                                onClick={() => setSettings((current) => ({
                                    ...current,
                                    LienKet: current.LienKet.filter((_, linkIndex) => linkIndex !== index),
                                }))}
                                className="self-end rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                            >
                                Xóa
                            </button>
                        </div>
                    ))}
                    {settings.LienKet.length === 0 && (
                        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Chưa có liên kết. Có thể thêm liên kết mới.</p>
                    )}
                </div>
            </section>

            <button disabled={saving} type="submit" className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? "Đang lưu..." : "Lưu nội dung footer"}
            </button>
        </form>
    );
}
