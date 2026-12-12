import { useEffect, useState } from "react";
import { fetchProducts } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import type { Product } from "@/lib/types";
export function useCatalog() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { registerProducts } = useApp();
  useEffect(() => { fetchProducts().then((p) => { setProducts(p); registerProducts(p); }).catch((e) => setError(e.message ?? "خطا در دریافت محصولات")); }, [registerProducts]);
  return { products, error, loading: !products && !error };
}
