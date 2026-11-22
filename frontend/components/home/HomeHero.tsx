"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { Product } from "@/services/homeService";

interface HomeHeroProps {
    featuredProduct?: Product;
}

const headlines = [
    "Bứt phá mọi giới hạn",
    "Làm chủ mọi cuộc chơi",
    "Tối ưu từng khoảnh khắc",
];

function formatPrice(price: number) {
    return `${new Intl.NumberFormat("vi-VN").format(price)}đ`;
}

export default function HomeHero({ featuredProduct }: HomeHeroProps) {
    const [headlineIndex, setHeadlineIndex] = useState(0);

    useEffect(() => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        if (reduceMotion.matches) {
            return;
        }

        const interval = window.setInterval(() => {
            setHeadlineIndex((current) => (current + 1) % headlines.length);
        }, 4200);

        return () => window.clearInterval(interval);
    }, []);

    return (
        <section className="relative isolate overflow-hidden bg-slate-950 text-white">
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_45%,rgba(37,99,235,0.44),transparent_48%),linear-gradient(115deg,#020617_0%,#0f172a_52%,#172554_100%)]"
            />
            <div
                aria-hidden="true"
                className="absolute -right-32 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full border border-blue-300/10"
            />
            <div
                aria-hidden="true"
                className="absolute -right-16 -top-24 -z-10 h-[27rem] w-[27rem] rounded-full border border-blue-300/10"
            />

            <div className="mx-auto grid min-h-[500px] max-w-7xl items-center gap-8 px-6 py-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-4 lg:py-14">
                <div className="relative z-10 max-w-2xl">
                    <p className="inline-flex items-center gap-2 rounded-full border border-blue-300/25 bg-blue-400/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-blue-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_12px_3px_rgba(103,232,249,0.65)]" />
                        CPTStore · Công nghệ chính hãng
                    </p>

                    <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                        Công nghệ mở lối
                        <span
                            key={headlineIndex}
                            className="mt-2 block min-h-[1.12em] bg-gradient-to-r from-cyan-200 via-blue-300 to-violet-300 bg-clip-text text-transparent motion-safe:animate-hero-text"
                        >
                            {headlines[headlineIndex]}
                        </span>
                    </h1>

                    <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                        Chọn thiết bị phù hợp, nâng tầm công việc và giải trí với
                        laptop, PC cùng linh kiện chính hãng.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link
                            href="/products"
                            className="group inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/40 transition hover:-translate-y-0.5 hover:bg-blue-400"
                        >
                            Khám phá sản phẩm
                            <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                        </Link>
                        {featuredProduct && (
                            <Link
                                href={`/products/${featuredProduct.MaSP}`}
                                className="inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-white/30 hover:bg-white/10"
                            >
                                Sản phẩm nổi bật
                            </Link>
                        )}
                    </div>

                    <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-400 sm:text-sm">
                        <span className="inline-flex items-center gap-2">
                            <span className="text-emerald-300">✓</span> Chính hãng
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className="text-emerald-300">✓</span> Bảo hành uy tín
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className="text-emerald-300">✓</span> Giá tốt mỗi ngày
                        </span>
                    </div>
                </div>

                <div className="relative mx-auto flex w-full max-w-[560px] items-center justify-center py-4 lg:min-h-[390px]">
                    <div
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/25 blur-3xl sm:h-80 sm:w-80"
                    />
                    <div className="absolute right-4 top-4 h-20 w-20 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm sm:right-10 sm:top-8" />
                    <div className="absolute bottom-5 left-2 h-14 w-14 rounded-full border border-cyan-200/20 bg-cyan-300/10 blur-[1px] sm:left-8" />

                    <Link
                        href={featuredProduct ? `/products/${featuredProduct.MaSP}` : "/products"}
                        aria-label={
                            featuredProduct
                                ? `Xem ${featuredProduct.TenSP}`
                                : "Khám phá sản phẩm công nghệ"
                        }
                        className="group relative block w-full max-w-[500px] transition duration-500 hover:scale-[1.025]"
                    >
                        <div className="relative aspect-[1.18] overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/10 to-white/[0.02] p-5 shadow-2xl shadow-blue-950/50 backdrop-blur-sm sm:p-8">
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.08),transparent_42%,rgba(59,130,246,0.16))]"
                            />
                            <Image
                                alt={featuredProduct?.TenSP ?? "Thiết bị công nghệ CPTStore"}
                                className="relative z-10 h-full w-full object-contain drop-shadow-[0_28px_38px_rgba(0,0,0,0.42)] transition-transform duration-500 group-hover:scale-105"
                                fill
                                priority
                                sizes="(max-width: 1024px) 90vw, 500px"
                                src={featuredProduct?.AnhChinh || "/tech-banner.svg"}
                                unoptimized
                            />
                            <div className="absolute inset-x-5 bottom-5 z-20 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 backdrop-blur-md sm:inset-x-7 sm:bottom-7 sm:px-5 sm:py-4">
                                {featuredProduct ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                                                Đang được quan tâm
                                            </p>
                                            <p className="mt-1 truncate text-sm font-semibold text-white sm:text-base">
                                                {featuredProduct.TenSP}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-sm font-extrabold text-white sm:text-base">
                                            {formatPrice(featuredProduct.GiaBan)}
                                        </span>
                                    </div>
                                ) : (
                                    <p className="text-center text-sm font-semibold text-white">
                                        Khám phá công nghệ mới tại CPTStore
                                    </p>
                                )}
                            </div>
                        </div>
                    </Link>

                    <div aria-hidden="true" className="absolute -left-1 top-12 hidden rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-cyan-100 shadow-xl backdrop-blur sm:block lg:left-0">
                        ✦ Hiệu năng vượt trội
                    </div>
                    <div aria-hidden="true" className="absolute -right-1 bottom-12 hidden rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-blue-100 shadow-xl backdrop-blur sm:block lg:right-0">
                        ⚡ Sẵn sàng bứt phá
                    </div>
                </div>
            </div>

            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-300/40 to-transparent" />
        </section>
    );
}
