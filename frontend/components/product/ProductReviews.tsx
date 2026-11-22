"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { getCurrentAccount, type Account } from "@/services/authService";
import {
    getMyProductReview,
    getProductReviews,
    saveProductReview,
    type ProductReview,
    type ProductReviewSummary,
} from "@/services/reviewService";

interface ProductReviewsProps {
    productId: number;
}

const emptySummary: ProductReviewSummary = {
    SoLuong: 0,
    DiemTrungBinh: 0,
    NamSao: 0,
    BonSao: 0,
    BaSao: 0,
    HaiSao: 0,
    MotSao: 0,
};

function formatReviewDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
    }).format(date);
}

function isUnauthenticated(error: unknown) {
    return error instanceof Error && [
        "Vui lòng đăng nhập.",
        "Phiên đăng nhập không còn hợp lệ.",
    ].includes(error.message);
}

function Stars({
    value,
    label,
}: {
    value: number;
    label: string;
}) {
    return (
        <span aria-label={label} className="inline-flex gap-0.5 text-amber-500">
            {[1, 2, 3, 4, 5].map((star) => (
                <span aria-hidden="true" key={star}>
                    {star <= value ? "★" : "☆"}
                </span>
            ))}
        </span>
    );
}

export default function ProductReviews({ productId }: ProductReviewsProps) {
    const [account, setAccount] = useState<Account | null>(null);
    const [summary, setSummary] = useState(emptySummary);
    const [reviews, setReviews] = useState<ProductReview[]>([]);
    const [myReview, setMyReview] = useState<ProductReview | null>(null);
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadReviews = useCallback(async () => {
        const data = await getProductReviews(productId);
        setSummary({
            ...emptySummary,
            ...data.summary,
            SoLuong: Number(data.summary.SoLuong),
            DiemTrungBinh: Number(data.summary.DiemTrungBinh),
        });
        setReviews(data.reviews);
    }, [productId]);

    useEffect(() => {
        let active = true;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                const data = await getProductReviews(productId);
                if (!active) {
                    return;
                }

                setSummary({
                    ...emptySummary,
                    ...data.summary,
                    SoLuong: Number(data.summary.SoLuong),
                    DiemTrungBinh: Number(data.summary.DiemTrungBinh),
                });
                setReviews(data.reviews);

                let currentAccount: Account | undefined;
                try {
                    currentAccount = await getCurrentAccount();
                } catch (accountError) {
                    if (!isUnauthenticated(accountError)) {
                        throw accountError;
                    }
                }

                if (currentAccount?.role === "khach_hang") {
                    setAccount(currentAccount);
                    const ownReview = await getMyProductReview(productId);
                    if (active) {
                        setMyReview(ownReview);
                        if (ownReview) {
                            setRating(ownReview.SoSao);
                            setContent(ownReview.NoiDung ?? "");
                        }
                    }
                } else if (active) {
                    setAccount(null);
                }
            } catch (loadError) {
                if (active) {
                    setError(
                        loadError instanceof Error
                            ? loadError.message
                            : "Không thể tải đánh giá sản phẩm.",
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        void load();
        return () => {
            active = false;
        };
    }, [productId]);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const result = await saveProductReview(productId, {
                SoSao: rating,
                NoiDung: content.trim(),
            });
            setMyReview(result.data);
            await loadReviews();
            setMessage(result.message || "Đã lưu đánh giá của bạn.");
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : "Không thể lưu đánh giá.",
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">
                        Đánh giá của khách hàng
                    </h2>
                    {summary.SoLuong > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                            <span className="text-lg font-bold text-slate-900">
                                {summary.DiemTrungBinh.toFixed(1)}
                            </span>
                            <Stars
                                value={Math.round(summary.DiemTrungBinh)}
                                label={`Trung bình ${summary.DiemTrungBinh.toFixed(1)} trên 5 sao`}
                            />
                            <span>({summary.SoLuong} đánh giá)</span>
                        </div>
                    )}
                </div>
                {summary.SoLuong === 0 && (
                    <Stars value={5} label="Đánh giá tối đa 5 sao" />
                )}
            </div>

            {error && (
                <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
                    {error}
                </p>
            )}
            {message && (
                <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
                    {message}
                </p>
            )}

            {account ? (
                <form
                    onSubmit={handleSubmit}
                    className="mt-5 rounded-xl bg-slate-50 p-4 sm:p-5"
                >
                    <h3 className="font-semibold text-slate-900">
                        {myReview ? "Cập nhật đánh giá của bạn" : "Chia sẻ đánh giá của bạn"}
                    </h3>
                    <fieldset className="mt-3">
                        <legend className="text-sm font-medium text-slate-700">
                            Mức đánh giá
                        </legend>
                        <div
                            className="mt-1 flex gap-1"
                            onMouseLeave={() => setHoverRating(0)}
                        >
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    aria-label={`${star} sao`}
                                    aria-pressed={rating === star}
                                    className={`text-3xl transition ${
                                        star <= (hoverRating || rating)
                                            ? "text-amber-500"
                                            : "text-slate-300"
                                    }`}
                                    key={star}
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoverRating(star)}
                                    type="button"
                                >
                                    ★
                                </button>
                            ))}
                        </div>
                    </fieldset>
                    <label className="mt-3 block text-sm font-medium text-slate-700">
                        Nhận xét (không bắt buộc)
                        <textarea
                            value={content}
                            onChange={(event) => setContent(event.target.value)}
                            maxLength={2000}
                            rows={4}
                            placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm..."
                            className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </label>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-slate-500">
                            Đang đánh giá với {rating} trên 5 sao
                        </span>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
                        >
                            {saving ? "Đang lưu..." : myReview ? "Cập nhật đánh giá" : "Gửi đánh giá"}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="mt-5 rounded-xl bg-slate-50 px-5 py-6 text-center">
                    <p className="text-sm text-slate-600">
                        Đăng nhập bằng tài khoản khách hàng để gửi đánh giá sản phẩm.
                    </p>
                    <Link
                        href="/login"
                        className="mt-3 inline-flex rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                    >
                        Đăng nhập để đánh giá
                    </Link>
                </div>
            )}

            <div className="mt-6">
                {loading ? (
                    <p className="rounded-xl bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
                        Đang tải đánh giá...
                    </p>
                ) : reviews.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 px-5 py-8 text-center">
                        <p className="text-3xl text-amber-400" aria-hidden="true">★★★★★</p>
                        <p className="mt-3 text-sm font-medium text-slate-700">
                            Chưa có đánh giá nào
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            Hãy là người đầu tiên chia sẻ cảm nhận về sản phẩm này.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-slate-200">
                        {reviews.map((review) => (
                            <li className="py-5 first:pt-0 last:pb-0" key={review.MaDG}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold text-slate-800">
                                            {review.TenKhachHang || "Khách hàng"}
                                        </span>
                                        <Stars
                                            value={review.SoSao}
                                            label={`${review.SoSao} trên 5 sao`}
                                        />
                                    </div>
                                    <time
                                        className="text-xs text-slate-500"
                                        dateTime={review.NgayTao}
                                    >
                                        {formatReviewDate(review.NgayTao)}
                                    </time>
                                </div>
                                {review.NoiDung && (
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                        {review.NoiDung}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </article>
    );
}
