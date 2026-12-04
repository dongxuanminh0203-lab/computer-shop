"use client";

import { useEffect, useMemo, useState } from "react";

import {
    createPurchaseReceipt,
    createPurchaseSupplier,
    deletePurchaseSupplier,
    getPurchaseReceipt,
    getPurchaseReceipts,
    getPurchaseSuppliers,
    type PurchaseReceipt,
    type Supplier,
    updatePurchaseSupplier,
} from "@/services/purchaseService";
import { getProducts, type Product } from "@/services/productService";

interface PurchaseManagerProps {
    initialProducts: Product[];
}

interface PurchaseLine {
    MaSP: string;
    SoLuong: string;
    GiaNhap: string;
}

const formatPrice = (value: number) =>
    `${new Intl.NumberFormat("vi-VN").format(value)}đ`;

const emptyLine = (): PurchaseLine => ({
    MaSP: "",
    SoLuong: "1",
    GiaNhap: "",
});

export default function PurchaseManager({ initialProducts }: PurchaseManagerProps) {
    const [products, setProducts] = useState(initialProducts);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [receipts, setReceipts] = useState<PurchaseReceipt[]>([]);
    const [supplierId, setSupplierId] = useState("");
    const [note, setNote] = useState("");
    const [lines, setLines] = useState<PurchaseLine[]>([emptyLine()]);
    const [supplierName, setSupplierName] = useState("");
    const [supplierPhone, setSupplierPhone] = useState("");
    const [supplierAddress, setSupplierAddress] = useState("");
    const [editingSupplierId, setEditingSupplierId] = useState<number | null>(null);
    const [editingSupplierName, setEditingSupplierName] = useState("");
    const [editingSupplierPhone, setEditingSupplierPhone] = useState("");
    const [editingSupplierAddress, setEditingSupplierAddress] = useState("");
    const [showSupplierForm, setShowSupplierForm] = useState(false);
    const [savingReceipt, setSavingReceipt] = useState(false);
    const [savingSupplier, setSavingSupplier] = useState(false);
    const [deletingSupplierId, setDeletingSupplierId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [expandedReceiptId, setExpandedReceiptId] = useState<number | null>(null);
    const [expandedReceipt, setExpandedReceipt] = useState<PurchaseReceipt | null>(null);
    const [loadingReceiptId, setLoadingReceiptId] = useState<number | null>(null);

    useEffect(() => {
        Promise.all([getPurchaseSuppliers(), getPurchaseReceipts()])
            .then(([supplierData, receiptData]) => {
                setSuppliers(supplierData);
                setReceipts(receiptData);
            })
            .catch((requestError: unknown) => {
                setError(requestError instanceof Error
                    ? requestError.message
                    : "Không thể tải dữ liệu phiếu nhập.");
            })
            .finally(() => setLoading(false));
    }, []);

    const total = useMemo(() => lines.reduce((sum, line) => {
        const quantity = Number(line.SoLuong);
        const unitCost = Number(line.GiaNhap);
        if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(unitCost)) return sum;
        return sum + quantity * unitCost;
    }, 0), [lines]);

    const updateLine = (index: number, patch: Partial<PurchaseLine>) => {
        setLines((current) => current.map((line, lineIndex) =>
            lineIndex === index ? { ...line, ...patch } : line
        ));
    };

    const handleProductChange = (index: number, productId: string) => {
        updateLine(index, { MaSP: productId, GiaNhap: "" });
    };

    const submitSupplier = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSavingSupplier(true);
        setError("");
        setMessage("");

        try {
            const supplier = await createPurchaseSupplier({
                TenNCC: supplierName.trim(),
                SDT: supplierPhone.trim(),
                DiaChi: supplierAddress.trim(),
            });
            setSuppliers((current) => [...current, supplier].sort((a, b) =>
                a.TenNCC.localeCompare(b.TenNCC, "vi")
            ));
            setSupplierId(String(supplier.MaNCC));
            setSupplierName("");
            setSupplierPhone("");
            setSupplierAddress("");
            setShowSupplierForm(false);
            setMessage("Đã thêm nhà cung cấp.");
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Không thể thêm nhà cung cấp.");
        } finally {
            setSavingSupplier(false);
        }
    };

    const beginEditSupplier = (supplier: Supplier) => {
        setEditingSupplierId(supplier.MaNCC);
        setEditingSupplierName(supplier.TenNCC);
        setEditingSupplierPhone(supplier.SDT ?? "");
        setEditingSupplierAddress(supplier.DiaChi ?? "");
        setError("");
        setMessage("");
    };

    const saveSupplier = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (editingSupplierId === null) return;
        setSavingSupplier(true);
        setError("");
        setMessage("");

        try {
            const supplier = await updatePurchaseSupplier(editingSupplierId, {
                TenNCC: editingSupplierName.trim(),
                SDT: editingSupplierPhone.trim(),
                DiaChi: editingSupplierAddress.trim(),
            });
            setSuppliers((current) => current
                .map((item) => item.MaNCC === supplier.MaNCC ? supplier : item)
                .sort((a, b) => a.TenNCC.localeCompare(b.TenNCC, "vi")));
            setEditingSupplierId(null);
            setMessage("Đã cập nhật nhà cung cấp.");
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Không thể cập nhật nhà cung cấp.");
        } finally {
            setSavingSupplier(false);
        }
    };

    const removeSupplier = async (supplier: Supplier) => {
        if (!window.confirm(`Xóa nhà cung cấp "${supplier.TenNCC}"? Nhà cung cấp đã có phiếu nhập sẽ không thể xóa.`)) {
            return;
        }
        setDeletingSupplierId(supplier.MaNCC);
        setError("");
        setMessage("");
        try {
            await deletePurchaseSupplier(supplier.MaNCC);
            setSuppliers((current) => current.filter((item) => item.MaNCC !== supplier.MaNCC));
            if (supplierId === String(supplier.MaNCC)) setSupplierId("");
            if (editingSupplierId === supplier.MaNCC) setEditingSupplierId(null);
            setMessage("Đã xóa nhà cung cấp.");
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Không thể xóa nhà cung cấp.");
        } finally {
            setDeletingSupplierId(null);
        }
    };

    const submitReceipt = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setMessage("");

        const productIds = lines.map((line) => Number(line.MaSP));
        if (!supplierId || lines.some((line) =>
            !line.MaSP ||
            !Number.isSafeInteger(Number(line.SoLuong)) ||
            Number(line.SoLuong) < 1 ||
            !Number.isSafeInteger(Number(line.GiaNhap)) ||
            Number(line.GiaNhap) < 1
        )) {
            setError("Chọn nhà cung cấp, sản phẩm và nhập số lượng, giá nhập hợp lệ.");
            return;
        }
        if (new Set(productIds).size !== productIds.length) {
            setError("Mỗi sản phẩm chỉ được xuất hiện một lần trong một phiếu nhập.");
            return;
        }

        setSavingReceipt(true);
        try {
            const created = await createPurchaseReceipt({
                MaNCC: Number(supplierId),
                GhiChu: note.trim(),
                items: lines.map((line) => ({
                    MaSP: Number(line.MaSP),
                    SoLuong: Number(line.SoLuong),
                    GiaNhap: Number(line.GiaNhap),
                })),
            });
            setMessage(`Đã tạo phiếu nhập #${created.MaPN}; đang tải lại số liệu kho...`);
            setExpandedReceiptId(created.MaPN);
            setExpandedReceipt(null);
            setLines([emptyLine()]);
            setNote("");
            try {
                const [receiptData, updatedProducts, receiptDetails] = await Promise.all([
                    getPurchaseReceipts(),
                    getProducts(),
                    getPurchaseReceipt(created.MaPN),
                ]);
                setReceipts(receiptData);
                setProducts(updatedProducts);
                setExpandedReceipt(receiptDetails);
                setMessage(`Đã tạo phiếu nhập #${created.MaPN}; tồn kho và giá nhập mới nhất đã được cập nhật.`);
            } catch (refreshError) {
                setMessage(`Đã tạo phiếu nhập #${created.MaPN}, nhưng chưa tải lại được số liệu kho.`);
                setError(refreshError instanceof Error
                    ? refreshError.message
                    : "Phiếu đã tạo nhưng không thể tải lại số liệu kho.");
            }
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Không thể tạo phiếu nhập.");
        } finally {
            setSavingReceipt(false);
        }
    };

    const toggleReceipt = async (receiptId: number) => {
        if (expandedReceiptId === receiptId) {
            setExpandedReceiptId(null);
            setExpandedReceipt(null);
            return;
        }

        setExpandedReceiptId(receiptId);
        setExpandedReceipt(null);
        setLoadingReceiptId(receiptId);
        setError("");
        try {
            setExpandedReceipt(await getPurchaseReceipt(receiptId));
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Không thể tải chi tiết phiếu nhập.");
            setExpandedReceiptId(null);
        } finally {
            setLoadingReceiptId(null);
        }
    };

    return (
        <div className="space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Kho hàng</p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">Phiếu nhập kho</h2>
                    <p className="mt-1 max-w-2xl text-sm text-slate-500">
                        Giá nhập trong quản lý sản phẩm sẽ cập nhật theo lần nhập mới nhất; giá từng lần được lưu trong lịch sử phiếu.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowSupplierForm((current) => !current)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    {showSupplierForm ? "Đóng nhà cung cấp" : "Thêm nhà cung cấp"}
                </button>
            </header>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            {showSupplierForm && (
                <form onSubmit={submitSupplier} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="font-semibold text-slate-900">Thông tin nhà cung cấp</h3>
                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                        <input required maxLength={100} value={supplierName} onChange={(event) => setSupplierName(event.target.value)} placeholder="Tên nhà cung cấp" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                        <input maxLength={15} value={supplierPhone} onChange={(event) => setSupplierPhone(event.target.value)} placeholder="Số điện thoại" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                        <input maxLength={255} value={supplierAddress} onChange={(event) => setSupplierAddress(event.target.value)} placeholder="Địa chỉ" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                    </div>
                    <button disabled={savingSupplier} type="submit" className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                        {savingSupplier ? "Đang lưu..." : "Lưu nhà cung cấp"}
                    </button>
                </form>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-bold text-slate-900">Nhà cung cấp</h3>
                    <p className="mt-1 text-sm text-slate-500">Không thể xóa nhà cung cấp đã có phiếu nhập để bảo toàn lịch sử.</p>
                </div>
                {suppliers.length === 0 ? (
                    <p className="px-5 py-6 text-sm text-slate-500">Chưa có nhà cung cấp.</p>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {suppliers.map((supplier) => (
                            <div key={supplier.MaNCC} className="px-5 py-4">
                                {editingSupplierId === supplier.MaNCC ? (
                                    <form onSubmit={saveSupplier} className="grid gap-3 md:grid-cols-[1fr_180px_1fr_auto_auto] md:items-center">
                                        <input required maxLength={100} value={editingSupplierName} onChange={(event) => setEditingSupplierName(event.target.value)} aria-label="Tên nhà cung cấp" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                                        <input maxLength={15} value={editingSupplierPhone} onChange={(event) => setEditingSupplierPhone(event.target.value)} aria-label="Số điện thoại" placeholder="Số điện thoại" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                                        <input maxLength={255} value={editingSupplierAddress} onChange={(event) => setEditingSupplierAddress(event.target.value)} aria-label="Địa chỉ" placeholder="Địa chỉ" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                                        <button disabled={savingSupplier} type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingSupplier ? "Đang lưu..." : "Lưu"}</button>
                                        <button type="button" onClick={() => setEditingSupplierId(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600">Hủy</button>
                                    </form>
                                ) : (
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <p className="font-semibold text-slate-900">{supplier.TenNCC}</p>
                                            <p className="mt-1 text-sm text-slate-500">
                                                {[supplier.SDT, supplier.DiaChi].filter(Boolean).join(" · ") || "Chưa có số điện thoại hoặc địa chỉ"}
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => beginEditSupplier(supplier)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Sửa</button>
                                            <button type="button" disabled={deletingSupplierId === supplier.MaNCC} onClick={() => void removeSupplier(supplier)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">{deletingSupplierId === supplier.MaNCC ? "Đang xóa..." : "Xóa"}</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <form onSubmit={submitReceipt} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">Tạo phiếu nhập mới</h3>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <select required value={supplierId} onChange={(event) => setSupplierId(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
                        <option value="">Chọn nhà cung cấp</option>
                        {suppliers.map((supplier) => (
                            <option key={supplier.MaNCC} value={supplier.MaNCC}>{supplier.TenNCC}</option>
                        ))}
                    </select>
                    <input maxLength={255} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ghi chú (không bắt buộc)" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                </div>

                {suppliers.length === 0 && !loading && (
                    <p className="mt-3 text-sm text-amber-700">Chưa có nhà cung cấp. Thêm nhà cung cấp trước khi lập phiếu.</p>
                )}

                <div className="mt-5 space-y-3">
                    {lines.map((line, index) => (
                        <div key={index} className="grid gap-3 rounded-xl border border-slate-100 p-3 md:grid-cols-[minmax(220px,1fr)_130px_170px_150px_auto] md:items-end">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-500">Sản phẩm</label>
                                <select required value={line.MaSP} onChange={(event) => handleProductChange(index, event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                                    <option value="">Chọn sản phẩm</option>
                                    {products.map((product) => (
                                        <option key={product.MaSP} value={product.MaSP}>{product.MaSKU} · {product.TenSP}</option>
                                    ))}
                                </select>
                                {line.MaSP && (
                                    <p className="mt-1 text-xs text-slate-500">
                                        Giá nhập hiện tại: {formatPrice(Number(products.find((product) => product.MaSP === Number(line.MaSP))?.GiaNhap || 0))}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-500">Số lượng</label>
                                <input required type="number" min="1" step="1" value={line.SoLuong} onChange={(event) => updateLine(index, { SoLuong: event.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-500">Giá nhập / sản phẩm</label>
                                <input required type="number" min="1" step="1" value={line.GiaNhap} onChange={(event) => updateLine(index, { GiaNhap: event.target.value })} placeholder="Giá trên hóa đơn" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
                            </div>
                            <p className="pb-2 text-sm font-semibold text-slate-700">
                                {formatPrice((Number(line.SoLuong) || 0) * (Number(line.GiaNhap) || 0))}
                            </p>
                            <button
                                type="button"
                                disabled={lines.length === 1}
                                onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}
                                className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                            >
                                Bỏ dòng
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={() => setLines((current) => [...current, emptyLine()])} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                        + Thêm sản phẩm
                    </button>
                    <p className="text-lg font-bold text-slate-900">Tổng tiền: {formatPrice(total)}</p>
                </div>

                <button
                    disabled={savingReceipt || suppliers.length === 0 || products.length === 0}
                    type="submit"
                    className="mt-5 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {savingReceipt ? "Đang tạo phiếu..." : "Tạo phiếu nhập"}
                </button>
            </form>

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-bold text-slate-900">Lịch sử nhập kho</h3>
                    <p className="mt-1 text-sm text-slate-500">Hiển thị tối đa 100 phiếu gần nhất.</p>
                </div>
                {loading ? (
                    <p className="px-5 py-12 text-center text-sm text-slate-500">Đang tải phiếu nhập...</p>
                ) : receipts.length === 0 ? (
                    <p className="px-5 py-12 text-center text-sm text-slate-500">Chưa có phiếu nhập nào.</p>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {receipts.map((receipt) => (
                            <div key={receipt.MaPN}>
                                <button
                                    type="button"
                                    onClick={() => void toggleReceipt(receipt.MaPN)}
                                    className="grid w-full gap-2 px-5 py-4 text-left transition hover:bg-slate-50 md:grid-cols-[120px_1fr_180px_170px] md:items-center"
                                >
                                    <span className="font-semibold text-blue-700">#PN{receipt.MaPN}</span>
                                    <span>
                                        <span className="block font-medium text-slate-900">{receipt.TenNCC}</span>
                                        <span className="text-xs text-slate-500">{receipt.TenNhanVien} · {receipt.SoMatHang} mặt hàng · {receipt.TongSoLuong} sản phẩm</span>
                                    </span>
                                    <span className="text-sm text-slate-500">{new Date(receipt.NgayNhap).toLocaleString("vi-VN")}</span>
                                    <span className="font-bold text-slate-900">{formatPrice(receipt.TongTien)}</span>
                                </button>
                                {expandedReceiptId === receipt.MaPN && (
                                    <div className="bg-slate-50 px-5 py-4">
                                        {loadingReceiptId === receipt.MaPN || !expandedReceipt ? (
                                            <p className="text-sm text-slate-500">Đang tải chi tiết...</p>
                                        ) : (
                                            <>
                                                {expandedReceipt.GhiChu && <p className="mb-3 text-sm text-slate-600">Ghi chú: {expandedReceipt.GhiChu}</p>}
                                                <div className="overflow-x-auto">
                                                    <table className="w-full min-w-[620px] text-left text-sm">
                                                        <thead className="text-xs uppercase text-slate-500">
                                                            <tr>
                                                                <th className="pb-2">Sản phẩm</th>
                                                                <th className="pb-2">Số lượng</th>
                                                                <th className="pb-2">Giá nhập</th>
                                                                <th className="pb-2">Thành tiền</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-200">
                                                            {(expandedReceipt.Items ?? []).map((item) => (
                                                                <tr key={item.MaSP}>
                                                                    <td className="py-2"><span className="font-medium text-slate-800">{item.TenSP}</span><span className="ml-2 text-xs text-slate-500">{item.MaSKU}</span></td>
                                                                    <td className="py-2">{item.SoLuong}</td>
                                                                    <td className="py-2">{formatPrice(item.GiaNhap)}</td>
                                                                    <td className="py-2 font-semibold">{formatPrice(item.GiaNhap * item.SoLuong)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
