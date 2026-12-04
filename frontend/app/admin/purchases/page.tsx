import PurchaseManager from "@/components/product/PurchaseManager";
import { getProducts } from "@/services/productService";

export default async function AdminPurchasesPage() {
    const products = await getProducts();
    return <PurchaseManager initialProducts={products} />;
}
