import ProductCatalog from "@/components/product/ProductCatalog";
import {
    getBrands,
    getCategories,
    getProducts,
} from "@/services/productService";

interface ProductsPageProps {
    searchParams: Promise<{ brand?: string | string[] }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
    const [{ brand: brandFilter }, products, brands, categories] =
        await Promise.all([
            searchParams,
            getProducts(),
            getBrands(),
            getCategories(),
        ]);

    const requestedBrand = Array.isArray(brandFilter)
        ? brandFilter[0]
        : brandFilter;
    const requestedBrandId = requestedBrand ? Number(requestedBrand) : NaN;
    const selectedBrandId = Number.isSafeInteger(requestedBrandId) &&
        requestedBrandId > 0
        ? brands.find((brand) => brand.MaHang === requestedBrandId)?.MaHang ?? null
        : brands.find((brand) =>
            brand.TenHang.toLocaleLowerCase("vi") ===
            requestedBrand?.toLocaleLowerCase("vi")
        )?.MaHang ?? null;

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:py-10">
            <ProductCatalog
                key={selectedBrandId ?? "all"}
                products={products}
                brands={brands}
                categories={categories}
                initialBrandId={selectedBrandId}
            />
        </main>
    );
}
