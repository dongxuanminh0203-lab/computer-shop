"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { addCartItem } from "@/services/cartService";
import {
    addFavoriteProduct,
    CustomerAccountApiError,
    isFavoriteProduct,
    removeFavoriteProduct,
} from "@/services/customerAccountService";
import type { Product } from "@/services/productService";
import ProductReviews from "@/components/product/ProductReviews";

interface ProductDetailProps {
    product: Product;
}

function formatPrice(price: number): string {
    return `${new Intl.NumberFormat("vi-VN").format(price)}đ`;
}

function getTechnicalSpecs(description: string | null): Array<[string, string]> {
    if (!description?.trim()) {
        return [];
    }

    return description
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, index) => {
            const separatorIndex = line.indexOf(":");
            if (separatorIndex < 1) {
                return [`Thông tin ${index + 1}`, line] as [string, string];
            }

            const label = line.slice(0, separatorIndex).trim();
            const value = line.slice(separatorIndex + 1).trim();
            return label && value
                ? [label, value]
                : [`Thông tin ${index + 1}`, line];
        });
}

export default function ProductDetail({ product }: ProductDetailProps) {
    const router = useRouter();
    const [quantity, setQuantity] = useState(1);
    const [isFavorite, setIsFavorite] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState(true);
    const [favoriteBusy, setFavoriteBusy] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [selectedColorId, setSelectedColorId] = useState<number | null>(
        () => product.MauSac?.[0]?.MaMau ?? null,
    );
    const [isGalleryPaused, setIsGalleryPaused] = useState(false);
    const selectedColor = product.MauSac?.find(
        (option) => option.MaMau === selectedColorId,
    ) ?? null;
    const images = Array.from(
        new Set([selectedColor?.Anh, product.AnhChinh, ...(product.DanhSachAnh ?? [])].filter(
            (image): image is string => Boolean(image),
        )),
    );

    useEffect(() => {
        let active = true;
        isFavoriteProduct(product.MaSP)
            .then((favorite) => {
                if (active) setIsFavorite(favorite);
            })
            .catch((error: unknown) => {
                if (active &&
                    !(error instanceof CustomerAccountApiError && error.status === 401)) {
                    setStatusMessage(
                        error instanceof Error
                            ? error.message
                            : "Không thể kiểm tra trạng thái yêu thích.",
                    );
                }
            })
            .finally(() => {
                if (active) setFavoriteLoading(false);
            });
        return () => {
            active = false;
        };
    }, [product.MaSP]);

    useEffect(() => {
        if (images.length < 2 || isGalleryPaused) {
            return;
        }

        const timer = window.setInterval(() => {
            setSelectedImageIndex((current) => (current + 1) % images.length);
        }, 3000);

        return () => window.clearInterval(timer);
    }, [images.length, isGalleryPaused]);

    const addToCart = async (goToCart = false) => {
        try {
            if (product.MauSac?.length && !selectedColor) {
                setStatusMessage("Vui lòng chọn màu sắc trước khi thêm vào giỏ hàng.");
                return;
            }
            await addCartItem(product.MaSP, quantity, selectedColor?.MaMau);
            if (goToCart) {
                router.push("/cart");
                return;
            }
            setStatusMessage("Đã thêm sản phẩm vào giỏ hàng.");
        } catch (error) {
            console.error("Không thể thêm sản phẩm vào giỏ hàng:", error);
            setStatusMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật giỏ hàng. Vui lòng thử lại.",
            );
        }
    };

    const toggleFavorite = async () => {
        setFavoriteBusy(true);
        try {
            if (isFavorite) {
                await removeFavoriteProduct(product.MaSP);
                setIsFavorite(false);
                setStatusMessage("Đã xóa sản phẩm khỏi danh sách yêu thích.");
            } else {
                await addFavoriteProduct(product.MaSP);
                setIsFavorite(true);
                setStatusMessage("Đã thêm sản phẩm vào danh sách yêu thích.");
            }
        } catch (error) {
            console.error("Không thể cập nhật sản phẩm yêu thích:", error);
            setStatusMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật sản phẩm yêu thích.",
            );
        } finally {
            setFavoriteBusy(false);
        }
    };

    const stockLabel =
        product.SoLuongTon > 0
            ? product.SoLuongTon <= 5
                ? `Sắp hết hàng (${product.SoLuongTon})`
                : `Còn hàng (${product.SoLuongTon})`
            : "Hết hàng";
    const currentPrice = selectedColor?.GiaBan ?? product.GiaBan;
    const oldPrice = selectedColor ? null : product.GiaCu;
    const descriptionSpecs = getTechnicalSpecs(product.MoTa);
    const technicalSpecs = descriptionSpecs;
    const thumbnailIndexes = Array.from(
        { length: Math.min(4, images.length) },
        (_, offset) => (selectedImageIndex + offset) % images.length,
    );

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:py-10">
            <div className="mx-auto max-w-7xl">
                <nav aria-label="Điều hướng" className="mb-6 text-sm text-slate-500">
                    <ol className="flex flex-wrap items-center gap-2">
                        <li><Link className="hover:text-blue-700" href="/">Trang chủ</Link></li>
                        <li aria-hidden="true">/</li>
                        <li><Link className="hover:text-blue-700" href="/products">Sản phẩm</Link></li>
                        <li aria-hidden="true">/</li>
                        <li className="font-medium text-slate-700">{product.TenSP}</li>
                    </ol>
                </nav>

                <section className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12">
                    <div
                        className="min-w-0"
                        onBlur={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget)) {
                                setIsGalleryPaused(false);
                            }
                        }}
                        onFocus={() => setIsGalleryPaused(true)}
                        onMouseEnter={() => setIsGalleryPaused(true)}
                        onMouseLeave={() => setIsGalleryPaused(false)}
                    >
                        <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl bg-slate-50 p-6 sm:min-h-[440px]">
                            {images.length > 0 ? (
                                <Image
                                    alt={product.TenSP}
                                    className="max-h-[420px] w-full object-contain"
                                    height={1000}
                                    src={images[selectedImageIndex] ?? images[0]}
                                    unoptimized
                                    width={1000}
                                />
                            ) : (
                                <div className="text-center text-slate-300">
                                    <svg aria-hidden="true" className="mx-auto h-20 w-20" fill="none" stroke="currentColor" strokeWidth="1.2" viewBox="0 0 24 24">
                                        <rect height="13" rx="1.5" width="18" x="3" y="3" />
                                        <path d="M2 20h20M8 16l-1 4m9-4 1 4" />
                                    </svg>
                                    <p className="mt-3 text-sm text-slate-500">Chưa có hình ảnh sản phẩm</p>
                                </div>
                            )}
                            {images.length > 1 && (
                                <>
                                    <button
                                        aria-label="Ảnh trước"
                                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-slate-700 shadow transition hover:bg-white"
                                        onClick={() => setSelectedImageIndex((current) => (current - 1 + images.length) % images.length)}
                                        type="button"
                                    >
                                        ‹
                                    </button>
                                    <button
                                        aria-label="Ảnh tiếp theo"
                                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-slate-700 shadow transition hover:bg-white"
                                        onClick={() => setSelectedImageIndex((current) => (current + 1) % images.length)}
                                        type="button"
                                    >
                                        ›
                                    </button>
                                    <span className="absolute bottom-3 right-3 rounded-full bg-slate-900/65 px-3 py-1 text-xs font-medium text-white">
                                        {selectedImageIndex + 1} / {images.length}
                                    </span>
                                </>
                            )}
                        </div>
                        {thumbnailIndexes.length > 0 && (
                            <div aria-label="Ảnh sản phẩm" className="mt-3 grid grid-cols-4 gap-3">
                                {thumbnailIndexes.map((imageIndex) => (
                                    <button
                                        aria-label={`Xem ảnh ${imageIndex + 1}`}
                                        aria-pressed={selectedImageIndex === imageIndex}
                                        className={`flex h-20 items-center justify-center overflow-hidden rounded-lg border-2 bg-slate-50 p-2 transition sm:h-24 ${
                                            selectedImageIndex === imageIndex
                                                ? "border-blue-600 ring-2 ring-blue-100"
                                                : "border-slate-200 hover:border-blue-300"
                                        }`}
                                        key={`${imageIndex}-${images[imageIndex]}`}
                                        onClick={() => setSelectedImageIndex(imageIndex)}
                                        type="button"
                                    >
                                        <Image
                                            alt={`${product.TenSP} - ảnh ${imageIndex + 1}`}
                                            className="h-full w-full object-contain"
                                            height={240}
                                            src={images[imageIndex]}
                                            unoptimized
                                            width={240}
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
                                {product.TenHang}
                            </span>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                product.SoLuongTon > 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700"
                            }`}>
                                {stockLabel}
                            </span>
                        </div>

                        <h1 className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                            {product.TenSP}
                        </h1>
                        <p className="mt-2 text-sm text-slate-500">
                            Mã sản phẩm: <span className="font-medium text-slate-700">{product.MaSKU}</span>
                            <span className="px-2 text-slate-300">|</span>
                            Danh mục: <span className="font-medium text-slate-700">{product.TenDM}</span>
                        </p>

                        {product.MauSac && product.MauSac.length > 0 && (
                            <fieldset className="mt-5">
                                <legend className="mb-2 text-sm font-semibold text-slate-800">
                                    Chọn màu sắc
                                </legend>
                                <div className="flex flex-wrap gap-2">
                                    {product.MauSac.map((option) => (
                                        <button
                                            aria-pressed={selectedColorId === option.MaMau}
                                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                                selectedColorId === option.MaMau
                                                    ? "border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600"
                                                    : "border-slate-300 text-slate-700 hover:border-blue-300"
                                            }`}
                                            key={option.MaMau}
                                            onClick={() => {
                                                setSelectedColorId(option.MaMau ?? null);
                                                setSelectedImageIndex(0);
                                            }}
                                            type="button"
                                        >
                                            {option.Anh && (
                                                <Image
                                                    alt=""
                                                    className="h-8 w-8 rounded object-cover"
                                                    height={32}
                                                    src={option.Anh}
                                                    unoptimized
                                                    width={32}
                                                />
                                            )}
                                            <span className="flex flex-col items-start">
                                                <span>{option.TenMau}</span>
                                                <span className="text-xs font-semibold text-rose-600">
                                                    {formatPrice(option.GiaBan)}
                                                </span>
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </fieldset>
                        )}

                        <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <p className="text-3xl font-extrabold tracking-tight text-rose-600">
                                {formatPrice(currentPrice)}
                            </p>
                            {oldPrice !== null && oldPrice > currentPrice && (
                                <>
                                    <p className="text-base text-slate-400 line-through">
                                        {formatPrice(oldPrice)}
                                    </p>
                                    <span className="rounded-md bg-rose-50 px-2 py-1 text-xs font-bold text-rose-600">
                                        Giảm {Math.round((1 - currentPrice / oldPrice) * 100)}%
                                    </span>
                                </>
                            )}
                        </div>

                        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
                            {[
                                ["Hãng", product.TenHang],
                                ["Mã sản phẩm", product.MaSKU],
                                ["Danh mục", product.TenDM],
                                ["Bảo hành", product.BaoHanh ? `${product.BaoHanh} tháng` : "Đang cập nhật"],
                                ["Tình trạng", stockLabel],
                            ].map(([label, value]) => (
                                <div className="grid grid-cols-[minmax(110px,0.4fr)_1fr] border-b border-slate-200 last:border-b-0" key={label}>
                                    <div className="bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">{label}</div>
                                    <div className="px-4 py-3 text-sm text-slate-600">{value}</div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-4">
                            <span className="text-sm font-semibold text-slate-800">Số lượng</span>
                            <div className="inline-flex items-center rounded-lg border border-slate-300">
                                <button
                                    aria-label="Giảm số lượng"
                                    className="h-10 w-10 text-lg text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    disabled={quantity <= 1}
                                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                                    type="button"
                                >
                                    −
                                </button>
                                <span aria-live="polite" className="min-w-10 text-center text-sm font-semibold text-slate-800">
                                    {quantity}
                                </span>
                                <button
                                    aria-label="Tăng số lượng"
                                    className="h-10 w-10 text-lg text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    disabled={quantity >= product.SoLuongTon}
                                    onClick={() => setQuantity((current) => Math.min(product.SoLuongTon, current + 1))}
                                    type="button"
                                >
                                    +
                                </button>
                            </div>
                            <span className="text-xs text-slate-500">Tối đa {product.SoLuongTon} sản phẩm</span>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                            <button
                                className="rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                                disabled={product.SoLuongTon < 1 || Boolean(product.MauSac?.length && !selectedColor)}
                                onClick={() => addToCart()}
                                type="button"
                            >
                                🛒 Thêm vào giỏ hàng
                            </button>
                            <button
                                className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                                disabled={product.SoLuongTon < 1 || Boolean(product.MauSac?.length && !selectedColor)}
                                onClick={() => addToCart(true)}
                                type="button"
                            >
                                Mua ngay
                            </button>
                            <button
                                aria-pressed={isFavorite}
                                disabled={favoriteLoading || favoriteBusy}
                                className={`rounded-xl border px-4 py-3 font-semibold transition ${
                                    isFavorite
                                        ? "border-rose-200 bg-rose-50 text-rose-700"
                                        : "border-slate-300 text-slate-600 hover:bg-slate-50"
                                } disabled:cursor-not-allowed disabled:opacity-60`}
                                onClick={toggleFavorite}
                                type="button"
                            >
                                {favoriteLoading
                                    ? "Đang kiểm tra..."
                                    : favoriteBusy
                                        ? "Đang lưu..."
                                        : isFavorite
                                            ? "♥ Đã thích"
                                            : "♡ Yêu thích"}
                            </button>
                        </div>
                        <p
                            aria-live="polite"
                            className={`mt-3 min-h-5 text-sm ${
                                statusMessage.startsWith("Không") ||
                                statusMessage.startsWith("Bạn cần đăng nhập") ||
                                statusMessage.startsWith("Số lượng") ||
                                statusMessage.startsWith("Giỏ hàng") ||
                                statusMessage.startsWith("Màu sắc")
                                    ? "text-rose-600"
                                    : "text-emerald-700"
                            }`}
                            role="status"
                        >
                            {statusMessage}
                            {statusMessage.includes("đăng nhập") && (
                                <>
                                    {" "}
                                    <Link className="font-semibold underline" href="/login">
                                        Đăng nhập
                                    </Link>
                                </>
                            )}
                        </p>
                    </div>
                </section>

                <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-slate-900">Thông số kỹ thuật</h2>
                        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-sm">
                                <tbody>
                                    {technicalSpecs.map(([label, value]) => (
                                        <tr className="border-b border-slate-200 last:border-b-0" key={label}>
                                            <th className="w-2/5 bg-slate-50 px-4 py-3 font-semibold text-slate-700">
                                                {label}
                                            </th>
                                            <td className="px-4 py-3 text-slate-600">{value}</td>
                                        </tr>
                                    ))}
                                    {descriptionSpecs.length === 0 && (
                                        <tr>
                                            <td className="px-4 py-4 text-slate-500" colSpan={2}>
                                                Thông số chi tiết đang được cập nhật.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </article>
                    <ProductReviews productId={product.MaSP} />
                </section>
            </div>
        </main>
    );
}
