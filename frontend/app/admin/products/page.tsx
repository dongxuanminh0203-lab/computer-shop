import ProductManager from "@/components/product/ProductManager";

import {
    getBrands,
    getCategories,
    getProducts,
} from "@/services/productService";

export default async function AdminProductsPage() {
    const [products, brands, categories] =
        await Promise.all([
            getProducts(),
            getBrands(),
            getCategories(),
        ]);

    return (
        <ProductManager
            initialProducts={products}
            brands={brands}
            categories={categories}
        />
    );
}
