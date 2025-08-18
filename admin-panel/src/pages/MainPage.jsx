import { useEffect, useMemo, useState } from "react";
import { Layout, Row, Col, Card, Typography, Divider, Pagination, Spin, Empty, Button } from "antd";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import ShopFooter from "../components/ShopFooter";
import BannerCarousel from "../components/BannerCarrousel";

const { Content } = Layout;
const { Title } = Typography;

const API_BASE = "https://fullset.store/api";
const API_HOST = API_BASE.replace(/\/api$/, "");
const SITES = ["elpatron", "touche", "manual"];

/* -------- helpers -------- */
function getAssetUrl(p) {
  if (!p) return "";
  let s = String(p).replace(/\\/g, "/").trim();
  try { new URL(s); return s; } catch {}
  if (s.startsWith("product_assets/")) s = s.slice("product_assets/".length);
  if (s.startsWith("/assets/")) return `${API_HOST}${s}`;
  if (s.startsWith("assets/")) return `${API_HOST}/${s}`;
  return `${API_HOST}/assets/${s.replace(/^\/+/, "")}`;
}

async function fetchPublished(site) {
  const res = await fetch(`${API_BASE}/${site}/catalog?status=published`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  const sorted = [...data].sort((a, b) => {
    const A = a.updated_at ?? 0;
    const B = b.updated_at ?? 0;
    return (B || 0) - (A || 0) || (b.id || 0) - (a.id || 0);
  });
  // normalizamos stock como número
  return sorted.map((p) => ({ ...p, provider: site, stock: Number(p.stock ?? 0) }));
}

async function fetchPublishedCategories(site) {
  const res = await fetch(`${API_BASE}/${site}/categories/with-published`, { cache: "no-store" });
  if (!res.ok) return [];
  const arr = await res.json();
  return arr.map((c) => ({ ...c, provider: site }));
}

/* -------- card -------- */
function ProductCard({ product }) {
  const nav = useNavigate();
  const img = product?.data?.images?.[0] ? getAssetUrl(product.data.images[0]) : null;
  return (
    <Card
      hoverable
      style={{ borderRadius: 12, background: "#fff" }}
      bodyStyle={{ padding: 12 }}
      cover={
        <div style={{ width: "100%", aspectRatio: "1/1", overflow: "hidden", background: "#fff" }}>
          {img ? (
            <img alt={product.name} src={img} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#6b7280",
                background: "#f6f7fb",
              }}
            >
              Sin imagen
            </div>
          )}
        </div>
      }
      onClick={() => nav(`/producto/${product.provider}/${product.id}`)}
    >
      <div style={{ fontWeight: 700, marginBottom: 4, lineHeight: 1.25, textTransform: "uppercase", letterSpacing: 0.3 }}>
        {product.name}
      </div>
    </Card>
  );
}

export default function MainPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");

  // control de "ver más" en últimos ingresos
  const [showAllLatest, setShowAllLatest] = useState(false);

  const container = { width: "80%", maxWidth: 1400, margin: "0 auto" };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [allProductsPerSite, allCatsPerSite] = await Promise.all([
          Promise.all(SITES.map(fetchPublished)),
          Promise.all(SITES.map(fetchPublishedCategories)),
        ]);
        const mergedProducts = allProductsPerSite.flat();
        mergedProducts.sort((a, b) => {
          const A = a.updated_at ?? 0;
          const B = b.updated_at ?? 0;
          return (B || 0) - (A || 0) || (b.id || 0) - (a.id || 0);
        });
        setProducts(mergedProducts);
        setCategories(allCatsPerSite.flat());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Búsqueda (para el catálogo completo)
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) => (p.name || "").toLowerCase().includes(term) || (p.sku || "").toLowerCase().includes(term)
    );
  }, [products, q]);

  // Últimos ingresos: solo stock > 1, orden ya viene por updated_at desc en `products`
  // (no lo atamos a la búsqueda para que siempre muestre los últimos ingresos globales)
  const latestAll = useMemo(() => products.filter(p => Number(p.stock ?? 0) > 1), [products]);
  const latestVisible = showAllLatest ? latestAll : latestAll.slice(0, 6);

  // Paginación del catálogo completo
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  return (
    <Layout style={{ minHeight: "100vh", background: "#ffffff" }}>
      {/* Header reutilizable */}
      <Header categories={categories} q={q} setQ={(v) => { setQ(v); setPage(1); }} />

      <Content>
        {/* --- Carrusel FULL WIDTH (ocupa 100vw) --- */}
        <BannerCarousel fullWidth aspectRatio="21/9" />

        {/* Contenido centrado (80%) */}
        <div style={{ ...container, padding: "20px 0 40px" }}>
          {/* Últimos ingresos (solo stock > 1) */}
          <section style={{ marginBottom: 24 }}>
            <Title level={4} style={{ marginBottom: 16, textAlign: "center", letterSpacing: 0.3 }}>
              ÚLTIMOS INGRESOS
            </Title>
            {loading ? (
              <Spin />
            ) : latestAll.length ? (
              <>
                <Row gutter={[24, 32]}>
                  {latestVisible.map((p) => (
                    <Col
                      key={`${p.provider}-${p.id}`}
                      xs={24} sm={12} md={8} lg={8} xl={8} // 3 por fila a partir de md
                    >
                      <ProductCard product={p} />
                    </Col>
                  ))}
                </Row>

                {/* Botón Ver más / Ver menos (solo si hay más de 6) */}
                {latestAll.length > 6 && (
                  <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
                    <Button
                      type="primary"
                      style={{ background: "#0C0C0C" }}
                      onClick={() => setShowAllLatest((v) => !v)}
                    >
                      {showAllLatest ? "VER MENOS" : "VER MÁS"}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <Empty description="Sin productos con stock disponible" />
            )}
          </section>

          {/* CTA ver todos */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 28 }}>
            <a
              href="#catalogo"
              style={{
                background: "#0C0C0C",
                color: "#fff",
                padding: "10px 18px",
                borderRadius: 2,
                textDecoration: "none",
                letterSpacing: 0.5,
                fontWeight: 700,
              }}
            >
              VER TODOS LOS PRODUCTOS
            </a>
          </div>

          <Divider />

          {/* Todo el catálogo (con búsqueda y paginado) */}
          <section id="catalogo">
            <Title level={4} style={{ marginBottom: 16, textAlign: "center", letterSpacing: 0.3 }}>
              TODO EL CATÁLOGO
            </Title>
            {loading ? (
              <Spin />
            ) : paged.length ? (
              <>
                <Row gutter={[24, 32]}>
                  {paged.map((p) => (
                    <Col key={`${p.provider}-${p.id}`} xs={12} sm={8} md={6} lg={6} xl={6}>
                      <ProductCard product={p} />
                    </Col>
                  ))}
                </Row>
                <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
                  <Pagination
                    current={page}
                    pageSize={pageSize}
                    total={total}
                    showSizeChanger
                    pageSizeOptions={["12", "24", "48"]}
                    onChange={(p, ps) => {
                      setPage(p);
                      setPageSize(ps);
                    }}
                  />
                </div>
              </>
            ) : (
              <Empty description="Sin productos" />
            )}
          </section>

          {/* Pie de contacto rápido */}
          <div id="contacto" style={{ marginTop: 40, textAlign: "center", color: "#444" }}>
            <small>Bahía Blanca · Envíos locales · WhatsApp: 291-000-0000</small>
          </div>
        </div>
      </Content>

      <ShopFooter />
    </Layout>
  );
}
