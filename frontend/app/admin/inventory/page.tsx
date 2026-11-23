import InventoryManager from "@/components/product/InventoryManager";
import { getProducts } from "@/services/productService";

export default async function AdminInventoryPage() {
    const products = await getProducts();
    return <InventoryManager initialProducts={products} />;
}
