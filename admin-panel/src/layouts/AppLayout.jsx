// src/layouts/AppLayout.jsx
import { Layout, Spin } from "antd";
import { Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import Header from "../components/Header";
import ShopFooter from "../components/ShopFooter";
import { API_BASE, SITES } from "../config";

const { Content } = Layout;

async function fetchAllPublishedProducts() {
  // 1) Intento global
  try {
    const res = await fetch(`${API_BASE}/products?status=published`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}
  // 2) Fallback: merge por sitios
  const results = [];
  await Promise.all(
    (SITES || []).map(async (site) => {
      try {
        const r = await fetch(`${API_BASE}/${site}/catalog?status=published`, { cache: 'no-store' });
        if (!r.ok) return;
        const arr = await r.json();
        if (Array.isArray(arr)) results.push(...arr);
      } catch {}
    })
  );
  return results;
}

export default function AppLayout() {
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const products = await fetchAllPublishedProducts();
        // construir categorías a partir de los productos publicados
        const map = new Map();
        for (const p of products) {
          const rawId = p.category_id;
          const id = Number(rawId);
          const hasId = Number.isFinite(id) && id > 0;
          const name = p.category_name || p.category || (hasId ? String(id) : 'Sin categoría');
          const key = hasId ? id : 0; // 0 => Sin categoría
          const prev = map.get(key) || { id: key, name, count: 0 };
          map.set(key, { id: key, name: prev.name || name, count: prev.count + 1 });
        }
        setCategories(Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <Layout style={{ minHeight: "100vh", background: "#fff" }}>
      <Header categories={categories} q={q} setQ={setQ} />
      <Content style={{ minHeight: "80vh" }}>
        {loading ? <Spin /> : <Outlet context={{ categories, q, setQ }} />}
      </Content>
      <ShopFooter />
    </Layout>
  );
}
