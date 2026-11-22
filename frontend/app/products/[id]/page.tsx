import { notFound } from "next/navigation";

import ProductDetail from "@/components/product/ProductDetail";
import { getProductById } from "@/services/productService";

interface ProductPageProps {
    params: Promise<{ id: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
    const { id } = await params;
    const product = await getProductById(id);

    if (!product) {
        notFound();
    }

    return <ProductDetail key={product.MaSP} product={product} />;
}
