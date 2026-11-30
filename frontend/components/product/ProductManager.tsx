"use client";

import Image from "next/image";
import { useState } from "react";

import {
    Brand,
    Category,
    Product,
    ProductColorOption,
    createCategory,
    createBrand,
    createProduct,
    deleteBrand,
    deleteCategory,
    deleteProduct,
    getProductById,
    updateBrand,
    updateCategory,
    updateProduct,
} from "@/services/productService";

interface SelectedProductImage {
    file: File;
    preview: string;
}

interface ManagedProductColor extends ProductColorOption {
    key: string;
}

interface ProductManagerProps {
    initialProducts: Product[];
    brands: Brand[];
    categories: Category[];
}

export default function ProductManager({
    initialProducts,
    brands,
    categories,
}: ProductManagerProps) {
    const [products, setProducts] = useState(initialProducts);
    const [availableBrands, setAvailableBrands] = useState(brands);
    const [availableCategories, setAvailableCategories] = useState(categories);

    const [showForm, setShowForm] = useState(false);
    const [showCatalogManager, setShowCatalogManager] = useState(false);
    const [editingProductId, setEditingProductId] = useState<number | null>(null);
    const [showBrandForm, setShowBrandForm] = useState(false);
    const [brandName, setBrandName] = useState("");
    const [editingBrandId, setEditingBrandId] = useState<number | null>(null);
    const [catalogBrandName, setCatalogBrandName] = useState("");
    const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
    const [catalogCategoryBrandId, setCatalogCategoryBrandId] = useState("");
    const [catalogCategoryName, setCatalogCategoryName] = useState("");
    const [catalogCategoryDescription, setCatalogCategoryDescription] = useState("");
    const [catalogCategoryFilter, setCatalogCategoryFilter] = useState("");

    const [selectedBrand, setSelectedBrand] = useState<number | "">("");

    const [form, setForm] = useState({
        MaSKU: "",
        MaHang: "",
        MaDM: "",
        TenSP: "",
        MoTa: "",
        GiaNhap: "",
        GiaBan: "",
        GiaCu: "",
        BaoHanh: "",
        DuongDanAnh: "",
    });

    const [loading, setLoading] = useState(false);
    const [imageReading, setImageReading] = useState(false);
    const [selectedImages, setSelectedImages] = useState<SelectedProductImage[]>([]);
    const [imageOrder, setImageOrder] = useState<string[]>([]);
    const [draggedImage, setDraggedImage] = useState<string | null>(null);
    const [colorOptions, setColorOptions] = useState<ManagedProductColor[]>([]);
    const [deletingProductId, setDeletingProductId] = useState<number | null>(null);
    const [brandLoading, setBrandLoading] = useState(false);
    const [catalogLoading, setCatalogLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    const filteredCategories =
        selectedBrand === ""
            ? availableCategories
            : availableCategories.filter(
                  (category) =>
                      category.MaHang === selectedBrand
              );
    const normalizedQuery = searchQuery
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLocaleLowerCase("vi");
    const filteredProducts = normalizedQuery
        ? products.filter((product) =>
            [product.TenSP, product.MaSKU, product.TenHang, product.TenDM]
                .some((value) =>
                    value.normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .replace(/đ/g, "d")
                        .toLocaleLowerCase("vi")
                        .includes(normalizedQuery),
                ),
        )
        : products;
    const colorImageChoices = [
        ...form.DuongDanAnh
            .split(/\r?\n/)
            .map((image) => image.trim())
            .filter(Boolean)
            .map((image, index) => ({
                value: image,
                preview: image,
                label: `Ảnh sản phẩm ${index + 1}`,
            })),
        ...selectedImages.map((image, index) => ({
            value: `upload:${index}`,
            preview: image.preview,
            label: `Ảnh mới ${index + 1}`,
        })),
    ];
    const productImageChoices = imageOrder.flatMap((imageId, orderIndex) => {
        const uploadMatch = imageId.match(/^upload:(\d+)$/);
        if (uploadMatch) {
            const image = selectedImages[Number(uploadMatch[1])];
            return image ? [{
                id: imageId,
                preview: image.preview,
                label: orderIndex === 0 ? "Ảnh chính" : `Ảnh ${orderIndex + 1}`,
            }] : [];
        }
        return [{
            id: imageId,
            preview: imageId,
            label: orderIndex === 0 ? "Ảnh chính" : `Ảnh ${orderIndex + 1}`,
        }];
    });

    const handleChange = (
        event: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value } = event.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleBrandChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        const value = event.target.value;

        setSelectedBrand(value ? Number(value) : "");

        setForm((prev) => ({
            ...prev,
            MaHang: value,
            MaDM: "",
        }));
    };

    const handleImageSelection = async (
        event: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";

        if (files.length === 0) {
            return;
        }

        setError("");
        setMessage("");
        setImageReading(true);

        try {
            const invalidFile = files.find((file) =>
                !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
                file.size > 5 * 1024 * 1024
            );
            if (invalidFile) {
                throw new Error("Chỉ nhận ảnh JPEG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh.");
            }
            if (selectedImages.length + files.length > 8) {
                throw new Error("Mỗi sản phẩm chỉ được tải lên tối đa 8 ảnh từ thiết bị.");
            }

            const selected = await Promise.all(files.map((file) =>
                new Promise<SelectedProductImage>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                        if (typeof reader.result === "string") {
                            resolve({ file, preview: reader.result });
                        } else {
                            reject(new Error(`Không thể đọc ảnh ${file.name}.`));
                        }
                    };
                    reader.onerror = () => reject(
                        reader.error ?? new Error(`Không thể đọc ảnh ${file.name}.`),
                    );
                    reader.readAsDataURL(file);
                }),
            ));

            const startIndex = selectedImages.length;
            setSelectedImages((current) => [...current, ...selected]);
            setImageOrder((current) => [
                ...current,
                ...selected.map((_, index) => `upload:${startIndex + index}`),
            ]);
            setMessage(
                selected.length === 1
                    ? "Đã chọn ảnh. Ảnh sẽ được lưu vào MySQL khi lưu sản phẩm."
                    : `Đã chọn ${selected.length} ảnh. Ảnh sẽ được lưu vào MySQL khi lưu sản phẩm.`,
            );
        } catch (uploadError) {
            setError(
                uploadError instanceof Error
                    ? uploadError.message
                    : "Không thể đọc ảnh đã chọn.",
            );
        } finally {
            setImageReading(false);
        }
    };

    const resetProductForm = () => {
        setForm({
            MaSKU: "",
            MaHang: "",
            MaDM: "",
            TenSP: "",
            MoTa: "",
            GiaNhap: "",
            GiaBan: "",
            GiaCu: "",
            BaoHanh: "",
            DuongDanAnh: "",
        });
        setSelectedImages([]);
        setImageOrder([]);
        setDraggedImage(null);
        setColorOptions([]);
        setSelectedBrand("");
        setEditingProductId(null);
    };

    const handleEdit = async (id: number) => {
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const product = await getProductById(String(id));
            if (!product) {
                throw new Error("Không tìm thấy sản phẩm cần sửa.");
            }

            setForm({
                MaSKU: product.MaSKU,
                MaHang: String(product.MaHang),
                MaDM: String(product.MaDM),
                TenSP: product.TenSP,
                MoTa: product.MoTa || "",
                GiaNhap: String(product.GiaNhap),
                GiaBan: String(product.GiaBan),
                GiaCu: product.GiaCu === null ? "" : String(product.GiaCu),
                BaoHanh: product.BaoHanh === null ? "" : String(product.BaoHanh),
                DuongDanAnh: (product.DanhSachAnh ??
                    (product.AnhChinh ? [product.AnhChinh] : [])).join("\n"),
            });
            setSelectedImages([]);
            setImageOrder(product.DanhSachAnh ?? (product.AnhChinh ? [product.AnhChinh] : []));
            setDraggedImage(null);
            setColorOptions((product.MauSac ?? []).map((option) => ({
                ...option,
                key: `existing-${option.MaMau}`,
            })));
            setSelectedBrand(product.MaHang);
            setEditingProductId(product.MaSP);
            setShowBrandForm(false);
            setShowForm(true);
            window.setTimeout(() => {
                document.getElementById("product-form")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                });
            }, 0);
        } catch (editError) {
            setError(
                editError instanceof Error
                    ? editError.message
                    : "Không thể tải thông tin sản phẩm.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleGalleryChange = (
        event: React.ChangeEvent<HTMLTextAreaElement>,
    ) => {
        const value = event.target.value;
        const imageUrls = value.split(/\r?\n/).map((image) => image.trim()).filter(Boolean);
        setForm((current) => ({ ...current, DuongDanAnh: value }));
        setImageOrder((current) => {
            const existing = current.filter((image) => !image.startsWith("upload:"));
            const retained = existing.filter((image) => imageUrls.includes(image));
            const added = imageUrls.filter((image) => !retained.includes(image));
            return [...retained, ...added, ...current.filter((image) => image.startsWith("upload:"))];
        });
    };

    const reorderProductImages = (targetImage: string) => {
        if (!draggedImage || draggedImage === targetImage) return;
        setImageOrder((current) => {
            const from = current.indexOf(draggedImage);
            const to = current.indexOf(targetImage);
            if (from < 0 || to < 0) return current;
            const reordered = [...current];
            reordered.splice(from, 1);
            reordered.splice(to, 0, draggedImage);
            return reordered;
        });
        setDraggedImage(null);
    };

    const handleDelete = async (product: Product) => {
        if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.TenSP}"?`)) {
            return;
        }

        setDeletingProductId(product.MaSP);
        setError("");
        setMessage("");

        try {
            const successMessage = await deleteProduct(product.MaSP);
            setProducts((current) =>
                current.filter((item) => item.MaSP !== product.MaSP),
            );
            setMessage(successMessage);
            if (editingProductId === product.MaSP) {
                setShowForm(false);
                resetProductForm();
            }
        } catch (deleteError) {
            setError(
                deleteError instanceof Error
                    ? deleteError.message
                    : "Không thể xóa sản phẩm.",
            );
        } finally {
            setDeletingProductId(null);
        }
    };

    const handleCreateBrand = async () => {
        setBrandLoading(true);
        setError("");
        setMessage("");

        try {
            const result = await createBrand(brandName);
            setAvailableBrands((current) =>
                [...current, result.brand].sort((a, b) =>
                    a.TenHang.localeCompare(b.TenHang, "vi")
                )
            );
            setAvailableCategories((current) =>
                [...current, ...result.categories]
            );
            setBrandName("");
            setShowBrandForm(false);
            setSelectedBrand(result.brand.MaHang);
            setForm((current) => ({
                ...current,
                MaHang: String(result.brand.MaHang),
                MaDM: "",
            }));
            setMessage(result.message);
        } catch (brandError) {
            setError(
                brandError instanceof Error
                    ? brandError.message
                    : "Không thể thêm hãng lúc này."
            );
        } finally {
            setBrandLoading(false);
        }
    };

    const resetBrandEditor = () => {
        setEditingBrandId(null);
        setCatalogBrandName("");
    };

    const resetCategoryEditor = () => {
        setEditingCategoryId(null);
        setCatalogCategoryBrandId("");
        setCatalogCategoryName("");
        setCatalogCategoryDescription("");
    };

    const handleSaveManagedBrand = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault();
        const name = catalogBrandName.trim();
        if (!name) {
            setError("Vui lòng nhập tên hãng.");
            return;
        }

        setCatalogLoading(true);
        setError("");
        setMessage("");

        try {
            if (editingBrandId !== null) {
                const result = await updateBrand(editingBrandId, name);
                setAvailableBrands((current) =>
                    current
                        .map((brand) =>
                            brand.MaHang === editingBrandId ? result.data : brand,
                        )
                        .sort((a, b) => a.TenHang.localeCompare(b.TenHang, "vi")),
                );
                setAvailableCategories((current) =>
                    current.map((category) =>
                        category.MaHang === editingBrandId
                            ? { ...category, TenHang: result.data.TenHang }
                            : category,
                    ),
                );
                setProducts((current) =>
                    current.map((product) =>
                        product.MaHang === editingBrandId
                            ? { ...product, TenHang: result.data.TenHang }
                            : product,
                    ),
                );
                setMessage(result.message);
            } else {
                const result = await createBrand(name);
                setAvailableBrands((current) =>
                    [...current, result.brand].sort((a, b) =>
                        a.TenHang.localeCompare(b.TenHang, "vi"),
                    ),
                );
                setAvailableCategories((current) =>
                    [...current, ...result.categories],
                );
                setMessage(result.message);
            }

            resetBrandEditor();
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : "Không thể lưu hãng.",
            );
        } finally {
            setCatalogLoading(false);
        }
    };

    const handleDeleteManagedBrand = async (brand: Brand) => {
        if (!window.confirm(
            `Xóa hãng "${brand.TenHang}" và các danh mục không có sản phẩm?`,
        )) {
            return;
        }

        setCatalogLoading(true);
        setError("");
        setMessage("");

        try {
            const successMessage = await deleteBrand(brand.MaHang);
            setAvailableBrands((current) =>
                current.filter((item) => item.MaHang !== brand.MaHang),
            );
            setAvailableCategories((current) =>
                current.filter((item) => item.MaHang !== brand.MaHang),
            );
            if (selectedBrand === brand.MaHang) {
                setSelectedBrand("");
                setForm((current) => ({ ...current, MaHang: "", MaDM: "" }));
            }
            if (editingBrandId === brand.MaHang) {
                resetBrandEditor();
            }
            setMessage(successMessage);
        } catch (deleteError) {
            setError(
                deleteError instanceof Error
                    ? deleteError.message
                    : "Không thể xóa hãng.",
            );
        } finally {
            setCatalogLoading(false);
        }
    };

    const handleEditManagedCategory = (category: Category) => {
        setEditingCategoryId(category.MaDM);
        setCatalogCategoryBrandId(String(category.MaHang));
        setCatalogCategoryName(category.TenDM);
        setCatalogCategoryDescription(category.MoTa ?? "");
    };

    const handleSaveManagedCategory = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault();
        if (!catalogCategoryBrandId) {
            setError("Vui lòng chọn hãng cho danh mục.");
            return;
        }

        const data = {
            MaHang: Number(catalogCategoryBrandId),
            TenDM: catalogCategoryName.trim(),
            MoTa: catalogCategoryDescription.trim(),
        };
        if (!data.TenDM) {
            setError("Vui lòng nhập tên danh mục.");
            return;
        }

        setCatalogLoading(true);
        setError("");
        setMessage("");

        try {
            const result = editingCategoryId === null
                ? await createCategory(data)
                : await updateCategory(editingCategoryId, data);
            setAvailableCategories((current) =>
                [
                    ...current.filter(
                        (category) => category.MaDM !== result.data.MaDM,
                    ),
                    result.data,
                ].sort((a, b) => a.TenDM.localeCompare(b.TenDM, "vi")),
            );
            setProducts((current) =>
                current.map((product) =>
                    product.MaDM === result.data.MaDM
                        ? {
                            ...product,
                            MaHang: result.data.MaHang,
                            TenDM: result.data.TenDM,
                            TenHang: result.data.TenHang,
                        }
                        : product,
                ),
            );
            setMessage(result.message);
            resetCategoryEditor();
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : "Không thể lưu danh mục.",
            );
        } finally {
            setCatalogLoading(false);
        }
    };

    const handleDeleteManagedCategory = async (category: Category) => {
        if (!window.confirm(`Xóa danh mục "${category.TenDM}"?`)) {
            return;
        }

        setCatalogLoading(true);
        setError("");
        setMessage("");

        try {
            const successMessage = await deleteCategory(category.MaDM);
            setAvailableCategories((current) =>
                current.filter((item) => item.MaDM !== category.MaDM),
            );
            if (Number(form.MaDM) === category.MaDM) {
                setForm((current) => ({ ...current, MaDM: "" }));
            }
            if (editingCategoryId === category.MaDM) {
                resetCategoryEditor();
            }
            setMessage(successMessage);
        } catch (deleteError) {
            setError(
                deleteError instanceof Error
                    ? deleteError.message
                    : "Không thể xóa danh mục.",
            );
        } finally {
            setCatalogLoading(false);
        }
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        setLoading(true);
        setMessage("");
        setError("");

        try {
            const productData = {
                MaSKU: form.MaSKU,
                MaHang: Number(form.MaHang),
                MaDM: Number(form.MaDM),
                TenSP: form.TenSP,
                MoTa: form.MoTa,
                ...(form.GiaNhap !== "" ? { GiaNhap: Number(form.GiaNhap) } : {}),
                GiaBan: Number(form.GiaBan),
                GiaCu: form.GiaCu
                    ? Number(form.GiaCu)
                    : null,
                BaoHanh: Number(form.BaoHanh),
                DuongDanAnh: form.DuongDanAnh,
                DanhSachAnh: imageOrder,
                MauSac: colorOptions.map((option) => ({
                    MaMau: option.MaMau,
                    TenMau: option.TenMau.trim(),
                    GiaBan: Number(option.GiaBan),
                    Anh: option.Anh,
                })),
            };
            const result = editingProductId === null
                ? await createProduct(productData, selectedImages.map(({ file }) => file))
                : await updateProduct(
                    editingProductId,
                    productData,
                    selectedImages.map(({ file }) => file),
                );

            setMessage(result.message);

            if (editingProductId !== null) {
                setProducts((current) =>
                    current.map((product) =>
                        product.MaSP === editingProductId ? result.data : product,
                    ),
                );
                setShowForm(false);
                resetProductForm();
                return;
            }

            setProducts([]);

            setForm({
                MaSKU: "",
                MaHang: "",
                MaDM: "",
                TenSP: "",
                MoTa: "",
                GiaNhap: "",
                GiaBan: "",
                GiaCu: "",
                BaoHanh: "",
                DuongDanAnh: "",
            });

            setSelectedImages([]);
            setImageOrder([]);
            setDraggedImage(null);
            setColorOptions([]);
            setSelectedBrand("");

            setTimeout(() => {
                window.location.reload();
            }, 700);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Có lỗi xảy ra"
            );
        } finally {
            setLoading(false);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("vi-VN").format(price);
    };

    return (
        <div className="space-y-7">
            {/* HEADER */}
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <p className="text-sm font-medium text-blue-700">
                        Danh mục cửa hàng
                    </p>

                    <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Quản lý sản phẩm
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                        Theo dõi thông tin, giá bán và số lượng tồn kho.
                    </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                        type="button"
                        aria-expanded={showCatalogManager}
                        onClick={() => {
                            setShowCatalogManager((current) => !current);
                            resetBrandEditor();
                            resetCategoryEditor();
                            setError("");
                        }}
                        className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                    >
                        {showCatalogManager ? "Đóng quản lý hãng/danh mục" : "Quản lý hãng & danh mục"}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (showForm) {
                                setShowForm(false);
                                resetProductForm();
                            } else {
                                resetProductForm();
                                setError("");
                                setShowForm(true);
                            }
                        }}
                        className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
                    >
                        {showForm ? "Đóng form" : "+ Thêm sản phẩm"}
                    </button>
                </div>
            </div>

            {/* MESSAGE */}
            {message && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
                    {error}
                </div>
            )}

            {showCatalogManager && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-slate-900">
                            Quản lý hãng và danh mục
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Có thể sửa tên, thêm mới hoặc xóa. Không thể xóa mục đang được sản phẩm sử dụng.
                        </p>
                    </div>

                    <div className="grid gap-8 xl:grid-cols-2">
                        <div className="space-y-4">
                            <h3 className="font-semibold text-slate-800">Hãng</h3>
                            <form
                                onSubmit={handleSaveManagedBrand}
                                className="flex flex-col gap-3 sm:flex-row"
                            >
                                <label className="flex-1 text-sm font-medium text-slate-700">
                                    {editingBrandId === null ? "Tên hãng mới" : "Sửa tên hãng"}
                                    <input
                                        value={catalogBrandName}
                                        onChange={(event) => setCatalogBrandName(event.target.value)}
                                        maxLength={50}
                                        required
                                        placeholder="Ví dụ: Dell, HP, ASUS"
                                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                                    />
                                </label>
                                <div className="flex items-end gap-2">
                                    <button
                                        type="submit"
                                        disabled={catalogLoading || !catalogBrandName.trim()}
                                        className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                                    >
                                        {catalogLoading ? "Đang lưu..." : editingBrandId === null ? "Thêm hãng" : "Lưu"}
                                    </button>
                                    {editingBrandId !== null && (
                                        <button
                                            type="button"
                                            onClick={resetBrandEditor}
                                            className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                                        >
                                            Hủy
                                        </button>
                                    )}
                                </div>
                            </form>

                            <div className="overflow-x-auto rounded-lg border border-slate-200">
                                <table className="w-full min-w-[420px] text-sm">
                                    <thead className="bg-slate-50 text-left text-slate-600">
                                        <tr>
                                            <th className="px-4 py-3">Tên hãng</th>
                                            <th className="px-4 py-3 text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {availableBrands.map((brand) => (
                                            <tr key={brand.MaHang} className="border-t border-slate-100">
                                                <td className="px-4 py-3 font-medium">{brand.TenHang}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={catalogLoading}
                                                            onClick={() => {
                                                                setEditingBrandId(brand.MaHang);
                                                                setCatalogBrandName(brand.TenHang);
                                                            }}
                                                            className="rounded-md border border-blue-200 px-3 py-1.5 font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                                                        >
                                                            Sửa
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={catalogLoading}
                                                            onClick={() => handleDeleteManagedBrand(brand)}
                                                            className="rounded-md border border-red-200 px-3 py-1.5 font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                        >
                                                            Xóa
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {availableBrands.length === 0 && (
                                            <tr>
                                                <td colSpan={2} className="px-4 py-6 text-center text-slate-500">
                                                    Chưa có hãng.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="font-semibold text-slate-800">Danh mục</h3>
                            <form
                                onSubmit={handleSaveManagedCategory}
                                className="grid gap-3 sm:grid-cols-2"
                            >
                                <label className="text-sm font-medium text-slate-700">
                                    Hãng
                                    <select
                                        value={catalogCategoryBrandId}
                                        onChange={(event) => setCatalogCategoryBrandId(event.target.value)}
                                        required
                                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                                    >
                                        <option value="">-- Chọn hãng --</option>
                                        {availableBrands.map((brand) => (
                                            <option key={brand.MaHang} value={brand.MaHang}>
                                                {brand.TenHang}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="text-sm font-medium text-slate-700">
                                    Tên danh mục
                                    <input
                                        value={catalogCategoryName}
                                        onChange={(event) => setCatalogCategoryName(event.target.value)}
                                        maxLength={100}
                                        required
                                        placeholder="Ví dụ: Gaming"
                                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                                    />
                                </label>
                                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                                    Mô tả (không bắt buộc)
                                    <textarea
                                        value={catalogCategoryDescription}
                                        onChange={(event) => setCatalogCategoryDescription(event.target.value)}
                                        maxLength={500}
                                        rows={2}
                                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                                    />
                                </label>
                                <div className="flex gap-2 sm:col-span-2">
                                    <button
                                        type="submit"
                                        disabled={catalogLoading || availableBrands.length === 0}
                                        className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                                    >
                                        {catalogLoading ? "Đang lưu..." : editingCategoryId === null ? "Thêm danh mục" : "Lưu danh mục"}
                                    </button>
                                    {editingCategoryId !== null && (
                                        <button
                                            type="button"
                                            onClick={resetCategoryEditor}
                                            className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                                        >
                                            Hủy
                                        </button>
                                    )}
                                </div>
                            </form>

                            <label className="block max-w-xs text-sm font-medium text-slate-700">
                                Lọc theo hãng
                                <select
                                    value={catalogCategoryFilter}
                                    onChange={(event) => setCatalogCategoryFilter(event.target.value)}
                                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                                >
                                    <option value="">Tất cả hãng</option>
                                    {availableBrands.map((brand) => (
                                        <option key={brand.MaHang} value={brand.MaHang}>
                                            {brand.TenHang}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <div className="overflow-x-auto rounded-lg border border-slate-200">
                                <table className="w-full min-w-[540px] text-sm">
                                    <thead className="bg-slate-50 text-left text-slate-600">
                                        <tr>
                                            <th className="px-4 py-3">Danh mục</th>
                                            <th className="px-4 py-3">Hãng</th>
                                            <th className="px-4 py-3 text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {availableCategories
                                            .filter((category) =>
                                                !catalogCategoryFilter ||
                                                category.MaHang === Number(catalogCategoryFilter),
                                            )
                                            .map((category) => (
                                                <tr key={category.MaDM} className="border-t border-slate-100">
                                                    <td className="px-4 py-3">
                                                        <p className="font-medium">{category.TenDM}</p>
                                                        {category.MoTa && (
                                                            <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                                                {category.MoTa}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">{category.TenHang}</td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={catalogLoading}
                                                                onClick={() => handleEditManagedCategory(category)}
                                                                className="rounded-md border border-blue-200 px-3 py-1.5 font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                                                            >
                                                                Sửa
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={catalogLoading}
                                                                onClick={() => handleDeleteManagedCategory(category)}
                                                                className="rounded-md border border-red-200 px-3 py-1.5 font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                            >
                                                                Xóa
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        {availableCategories.filter((category) =>
                                            !catalogCategoryFilter ||
                                            category.MaHang === Number(catalogCategoryFilter),
                                        ).length === 0 && (
                                            <tr>
                                                <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                                                    Chưa có danh mục.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* FORM */}
            {showForm && (
                <form
                    id="product-form"
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
                >
                    <h2 className="mb-6 text-xl font-bold">
                        {editingProductId === null ? "Thêm sản phẩm mới" : "Cập nhật sản phẩm"}
                    </h2>

                    <div className="grid gap-5 md:grid-cols-2">
                        {/* PRODUCT CODE */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Mã sản phẩm *
                            </label>

                            <input
                                name="MaSKU"
                                value={form.MaSKU}
                                onChange={handleChange}
                                required
                                placeholder="VD: DL-XPS13"
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* NAME */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Tên sản phẩm *
                            </label>

                            <input
                                name="TenSP"
                                value={form.TenSP}
                                onChange={handleChange}
                                required
                                placeholder="Tên sản phẩm"
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* BRAND */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Hãng *
                            </label>

                            <select
                                value={selectedBrand}
                                onChange={handleBrandChange}
                                required
                                className="w-full rounded-lg border bg-white px-4 py-3 outline-none focus:border-blue-500"
                            >
                                <option value="">
                                    {availableBrands.length > 0
                                        ? "-- Chọn hãng --"
                                        : "Chưa có hãng trong hệ thống"}
                                </option>

                                {availableBrands.map((brand) => (
                                    <option
                                        key={brand.MaHang}
                                        value={brand.MaHang}
                                    >
                                        {brand.TenHang}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowBrandForm((current) => !current);
                                    setError("");
                                }}
                                className="mt-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
                            >
                                {showBrandForm ? "Đóng thêm hãng" : "+ Thêm hãng mới"}
                            </button>

                            {showBrandForm && (
                                <div className="mt-3 space-y-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
                                    <label className="block text-sm font-medium text-slate-700">
                                        Tên hãng
                                        <input
                                            value={brandName}
                                            onChange={(event) => setBrandName(event.target.value)}
                                            maxLength={50}
                                            placeholder="Ví dụ: Dell, HP, ASUS..."
                                            className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                                        />
                                    </label>
                                    <p className="text-xs leading-5 text-slate-500">
                                        Hãng mới sẽ được tạo kèm danh mục mẫu: Ultrabook, Gaming và Doanh nhân.
                                    </p>
                                    <button
                                        type="button"
                                        disabled={brandLoading || !brandName.trim()}
                                        onClick={handleCreateBrand}
                                        className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {brandLoading ? "Đang thêm..." : "Lưu hãng"}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* CATEGORY */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Danh mục *
                            </label>

                            <select
                                name="MaDM"
                                value={form.MaDM}
                                onChange={handleChange}
                                required
                                disabled={!selectedBrand}
                                className="w-full rounded-lg border bg-white px-4 py-3 outline-none disabled:bg-gray-100 focus:border-blue-500"
                            >
                                <option value="">
                                    {!selectedBrand
                                        ? "-- Chọn hãng trước --"
                                        : filteredCategories.length > 0
                                            ? "-- Chọn danh mục --"
                                            : "Hãng này chưa có danh mục"}
                                </option>

                                {filteredCategories.map(
                                    (category) => (
                                        <option
                                            key={category.MaDM}
                                            value={category.MaDM}
                                        >
                                            {category.TenDM}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>

                        {/* IMPORT PRICE */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Giá nhập (tùy chọn)
                            </label>

                            <input
                                name="GiaNhap"
                                type="number"
                                min="0"
                                value={form.GiaNhap}
                                onChange={handleChange}
                                placeholder="0"
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                            <p className="mt-1 text-xs text-slate-500">
                                Để trống để cập nhật giá nhập khi lập phiếu nhập kho.
                            </p>
                        </div>

                        {/* SALE PRICE */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Giá bán *
                            </label>

                            <input
                                name="GiaBan"
                                type="number"
                                min="0"
                                value={form.GiaBan}
                                onChange={handleChange}
                                required
                                placeholder="0"
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* OLD PRICE */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Giá cũ
                            </label>

                            <input
                                name="GiaCu"
                                type="number"
                                min="0"
                                value={form.GiaCu}
                                onChange={handleChange}
                                placeholder="Không bắt buộc"
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* WARRANTY */}
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Bảo hành (tháng)
                            </label>

                            <input
                                name="BaoHanh"
                                type="number"
                                min="0"
                                value={form.BaoHanh}
                                onChange={handleChange}
                                placeholder="24"
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* PRODUCT IMAGES */}
                        <div className="md:col-span-2">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <label className="block text-sm font-medium">
                                    Hình ảnh sản phẩm
                                </label>
                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50">
                                    {imageReading ? "Đang đọc ảnh..." : "＋ Thêm ảnh từ thiết bị"}
                                    <input
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        disabled={loading || imageReading}
                                        multiple
                                        onChange={handleImageSelection}
                                        type="file"
                                    />
                                </label>
                            </div>

                            <p className="mt-2 text-xs text-gray-500">
                                Chọn ảnh JPEG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh.
                                Tối đa 8 ảnh từ thiết bị cho mỗi sản phẩm.
                                Kéo thả để sắp xếp; ảnh đầu tiên là ảnh chính.
                            </p>

                            {productImageChoices.length > 0 && (
                                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {productImageChoices.map((image, index) => (
                                            <div
                                                aria-label={`Ảnh ${index + 1}, kéo để sắp xếp`}
                                                className={`overflow-hidden rounded-lg border border-slate-200 bg-white transition ${
                                                    draggedImage === image.id ? "opacity-50" : ""
                                                }`}
                                                draggable
                                                key={image.id}
                                                onDragEnd={() => setDraggedImage(null)}
                                                onDragOver={(event) => event.preventDefault()}
                                                onDragStart={() => setDraggedImage(image.id)}
                                                onDrop={(event) => {
                                                    event.preventDefault();
                                                    reorderProductImages(image.id);
                                                }}
                                            >
                                                <div className="relative h-28 bg-slate-50">
                                                    <Image
                                                        alt={`Ảnh sản phẩm ${index + 1}`}
                                                        className="object-contain p-2"
                                                        fill
                                                        sizes="(max-width: 640px) 50vw, 25vw"
                                                        src={image.preview}
                                                        unoptimized
                                                    />
                                                    <button
                                                        aria-label={`Bỏ ảnh ${index + 1}`}
                                                        className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-lg font-bold leading-none text-red-600 shadow hover:bg-red-50"
                                                        onClick={() => {
                                                            const uploadMatch = image.id.match(/^upload:(\d+)$/);
                                                            if (uploadMatch) {
                                                                const removedIndex = Number(uploadMatch[1]);
                                                                setSelectedImages((current) =>
                                                                    current.filter((_, fileIndex) => fileIndex !== removedIndex),
                                                                );
                                                                setImageOrder((current) => current
                                                                    .filter((item) => item !== image.id)
                                                                    .map((item) => {
                                                                        const match = item.match(/^upload:(\d+)$/);
                                                                        if (!match) return item;
                                                                        const fileIndex = Number(match[1]);
                                                                        return fileIndex > removedIndex
                                                                            ? `upload:${fileIndex - 1}`
                                                                            : item;
                                                                    }));
                                                                setColorOptions((current) => current.map((option) => {
                                                                    const match = option.Anh?.match(/^upload:(\d+)$/);
                                                                    if (!match) return option;
                                                                    const fileIndex = Number(match[1]);
                                                                    if (fileIndex === removedIndex) return { ...option, Anh: null };
                                                                    return fileIndex > removedIndex
                                                                        ? { ...option, Anh: `upload:${fileIndex - 1}` }
                                                                        : option;
                                                                }));
                                                            } else {
                                                                setForm((current) => ({
                                                                    ...current,
                                                                    DuongDanAnh: current.DuongDanAnh
                                                                        .split(/\r?\n/)
                                                                        .map((item) => item.trim())
                                                                        .filter((item) => item && item !== image.id)
                                                                        .join("\n"),
                                                                }));
                                                                setImageOrder((current) => current.filter((item) => item !== image.id));
                                                                setColorOptions((current) => current.map((option) =>
                                                                    option.Anh === image.id ? { ...option, Anh: null } : option,
                                                                ));
                                                            }
                                                        }}
                                                        onDragStart={(event) => event.stopPropagation()}
                                                        type="button"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                                <p className="truncate border-t px-2 py-1.5 text-xs text-slate-500">
                                                    {image.label}
                                                </p>
                                            </div>
                                        ))}
                                </div>
                            )}

                            <section className="md:col-span-2 rounded-xl border border-slate-200 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h3 className="font-semibold text-slate-800">Màu sắc tùy chọn</h3>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Không có màu thì để trống. Tồn kho dùng chung; chọn ảnh cho từng màu từ thư viện ảnh sản phẩm.
                                        </p>
                                    </div>
                                    <button
                                        className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                                        disabled={colorOptions.length >= 20}
                                        onClick={() => setColorOptions((current) => [
                                            ...current,
                                            {
                                                key: `new-${Date.now()}-${Math.random()}`,
                                                TenMau: "",
                                                GiaBan: Number(form.GiaBan) || 0,
                                                Anh: null,
                                            },
                                        ])}
                                        type="button"
                                    >
                                        + Thêm màu
                                    </button>
                                </div>
                                {colorOptions.length > 0 && (
                                    <div className="mt-4 space-y-3">
                                        {colorOptions.map((option, index) => {
                                            const selectedImage = colorImageChoices.find(
                                                (image) => image.value === option.Anh,
                                            );
                                            return (
                                            <div className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_150px_minmax(180px,1fr)_auto]" key={option.key}>
                                                <label className="text-xs font-medium text-slate-600">
                                                    Tên màu
                                                    <input
                                                        className="mt-1 w-full rounded-md border bg-white px-3 py-2 text-sm"
                                                        maxLength={50}
                                                        onChange={(event) => setColorOptions((current) => current.map((item) =>
                                                            item.key === option.key ? { ...item, TenMau: event.target.value } : item,
                                                        ))}
                                                        placeholder="Ví dụ: Bạc"
                                                        required
                                                        value={option.TenMau}
                                                    />
                                                </label>
                                                <label className="text-xs font-medium text-slate-600">
                                                    Giá bán
                                                    <input
                                                        className="mt-1 w-full rounded-md border bg-white px-3 py-2 text-sm"
                                                        min="0"
                                                        onChange={(event) => setColorOptions((current) => current.map((item) =>
                                                            item.key === option.key ? { ...item, GiaBan: Number(event.target.value) } : item,
                                                        ))}
                                                        required
                                                        type="number"
                                                        value={option.GiaBan}
                                                    />
                                                </label>
                                                <div className="text-xs font-medium text-slate-600">
                                                    <label htmlFor={`color-image-${option.key}`}>Ảnh đại diện màu</label>
                                                    <div className="mt-1 flex items-center gap-3">
                                                        {selectedImage ? (
                                                            <Image
                                                                alt={`Ảnh màu ${option.TenMau || index + 1}`}
                                                                className="h-14 w-14 rounded-md border bg-white object-contain p-1"
                                                                height={56}
                                                                src={selectedImage.preview}
                                                                unoptimized
                                                                width={56}
                                                            />
                                                        ) : (
                                                            <span className="flex h-14 w-14 items-center justify-center rounded-md border bg-white text-xl text-slate-300">＋</span>
                                                        )}
                                                        <select
                                                            className="min-w-0 flex-1 rounded-md border bg-white px-2 py-2 text-xs"
                                                            id={`color-image-${option.key}`}
                                                            onChange={(event) => setColorOptions((current) => current.map((item) =>
                                                                item.key === option.key
                                                                    ? { ...item, Anh: event.target.value || null }
                                                                    : item,
                                                            ))}
                                                            value={option.Anh ?? ""}
                                                        >
                                                            <option value="">Ảnh mặc định sản phẩm</option>
                                                            {colorImageChoices.map((image) => (
                                                                <option key={image.value} value={image.value}>
                                                                    {image.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>
                                                <button
                                                    aria-label={`Xóa màu ${option.TenMau || index + 1}`}
                                                    className="self-end rounded-md px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                                                    onClick={() => setColorOptions((current) => current.filter((item) => item.key !== option.key))}
                                                    type="button"
                                                >
                                                    Xóa
                                                </button>
                                            </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>

                            <details className="mt-4">
                                <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700">
                                    Nhập đường dẫn ảnh thủ công
                                </summary>
                                <textarea
                                    name="DuongDanAnh"
                                    value={form.DuongDanAnh}
                                    onChange={handleGalleryChange}
                                    rows={3}
                                    placeholder={"/images/products/dell-xps-front.jpg\n/images/products/dell-xps-side.jpg"}
                                    className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                                />
                            </details>
                        </div>

                        {/* DESCRIPTION */}
                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm font-medium">
                                Thông số kỹ thuật
                            </label>

                            <textarea
                                name="MoTa"
                                value={form.MoTa}
                                onChange={handleChange}
                                rows={4}
                                placeholder={"CPU: Intel Core i7\nRAM: 16GB\nỔ cứng: 512GB SSD\nMàn hình: 15.6 inch FHD"}
                                className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                Nhập mỗi thông số trên một dòng theo dạng Tên: Giá trị.
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                setShowForm(false);
                                resetProductForm();
                            }}
                            className="rounded-lg border px-5 py-3 font-medium hover:bg-gray-50"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            disabled={loading || imageReading}
                            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading
                                ? "Đang lưu..."
                                : editingProductId === null
                                    ? "Thêm sản phẩm"
                                    : "Cập nhật sản phẩm"}
                        </button>
                    </div>
                </form>
            )}

            {/* PRODUCT LIST */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
                <div className="border-b border-slate-100 px-6 py-5">
                    <h3 className="text-base font-semibold text-slate-900">
                        Danh sách sản phẩm
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                        {searchQuery.trim()
                            ? `${filteredProducts.length} / ${products.length} sản phẩm`
                            : `${products.length} sản phẩm trong cửa hàng`}
                    </p>
                </div>

                {products.length > 0 && (
                    <div className="border-b border-slate-100 px-6 py-4">
                        <div className="relative max-w-xl">
                            <svg
                                aria-hidden="true"
                                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                            >
                                <circle cx="11" cy="11" r="7" />
                                <path d="m20 20-4-4" />
                            </svg>
                            <input
                                aria-label="Tìm sản phẩm"
                                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="Tìm theo tên, mã sản phẩm, hãng hoặc danh mục..."
                                type="search"
                                value={searchQuery}
                            />
                            {searchQuery && (
                                <button
                                    aria-label="Xóa nội dung tìm kiếm"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                    onClick={() => setSearchQuery("")}
                                    type="button"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {products.length === 0 ? (
                    <div className="py-20 text-center">
                        <div className="text-6xl">💻</div>

                        <h3 className="mt-4 text-lg font-semibold text-gray-700">
                            Chưa có sản phẩm
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            Nhấn &quot;+ Thêm sản phẩm&quot; để bắt đầu.
                        </p>
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="py-16 text-center">
                        <h3 className="text-lg font-semibold text-slate-700">
                            Không tìm thấy sản phẩm
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                            Thử tìm bằng tên sản phẩm, mã sản phẩm, hãng hoặc danh mục khác.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px]">
                            <thead className="bg-gray-50">
                                <tr className="text-left text-sm text-gray-600">
                                    <th className="px-6 py-4">
                                        Sản phẩm
                                    </th>

                                    <th className="px-6 py-4">
                                        Hãng
                                    </th>

                                    <th className="px-6 py-4">
                                        Giá bán
                                    </th>

                                    <th className="px-6 py-4 text-right">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredProducts.map((product) => (
                                    <tr
                                        key={product.MaSP}
                                        className="border-t"
                                    >
                                        <td className="px-6 py-4">
                                            <div>
                                                <p className="font-semibold">
                                                    {product.TenSP}
                                                </p>

                                                <p className="text-xs text-gray-500">
                                                    Mã sản phẩm: {product.MaSKU}
                                                </p>
                                            </div>
                                        </td>

                                        <td className="px-6 py-4">
                                            {product.TenHang}
                                        </td>

                                        <td className="px-6 py-4 font-semibold text-red-600">
                                            {formatPrice(
                                                product.GiaBan
                                            )}
                                            đ
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                                                    disabled={loading || deletingProductId !== null}
                                                    onClick={() => handleEdit(product.MaSP)}
                                                    type="button"
                                                >
                                                    Sửa
                                                </button>
                                                <button
                                                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                                                    disabled={loading || deletingProductId !== null}
                                                    onClick={() => handleDelete(product)}
                                                    type="button"
                                                >
                                                    {deletingProductId === product.MaSP ? "Đang xóa..." : "Xóa"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}