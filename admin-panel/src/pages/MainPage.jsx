// src/pages/MainPage.jsx
import { useEffect, useMemo, useState } from "react";
import { Row, Col, Card, Typography, Divider, Pagination, Spin, Empty, Button } from "antd";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  CreditCardOutlined,
  ThunderboltOutlined,
  TruckOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import BannerCarousel from "../components/BannerCarrousel";
import { API_BASE, API_HOST, SITES } from "../config";

const { Title, Text } = Typography;

// API_BASE, API_HOST y SITES vienen de config

/* -------- helpers -------- */
function getAssetUrl(p) {
  if (!p) return "";
  let s = String(p).replace(/\\/g, "/").trim();

  try {
    new URL(s); // si ya es URL absoluta, la devolvemos
    return s;
  } catch {}

  // 🔧 si empieza con product_assets => lo convertimos a /assets
  if (s.startsWith("product_assets/")) {
    s = s.replace(/^product_assets/, "assets");
    return `${API_HOST}/${s}`;
  }

  if (s.startsWith("/assets/")) return `${API_HOST}${s}`;
  if (s.startsWith("assets/")) return `${API_HOST}/${s}`;

  return `${API_HOST}/assets/${s.replace(/^\/+/, "")}`;
}

// Stock robusto: contempla distintos campos y strings numéricos
function hasStock(p) {
  const parse = (v) => {
    if (v == null) return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const candidates = [
    p.stock,
    p.quantity,
    p.qty,
    p.data?.stock,
    p.data?.quantity,
    p.data?.qty,
    p.data?.inventory,
    p.data?.stock_total,
  ];
  for (const c of candidates) {
    if (parse(c) > 0) return true;
  }
  return false;
}

// Timestamp robusto para ordenar “últimos ingresos”
function pickTimestamp(p) {
  const keys = [
    'updated_at', 'created_at', 'first_seen', 'ingested_at',
    'updatedAt', 'createdAt',
  ];
  for (const k of keys) {
    const v = p?.[k] ?? p?.data?.[k];
    if (!v) continue;
    const t = Date.parse(v);
    if (!Number.isNaN(t)) return t;
  }
  // fallback por id
  return Number(p.id) || 0;
}

async function fetchPublishedAll() {
  // 1) Intento agregado: endpoint agregado global
  try {
    const res = await fetch(`${API_BASE}/products?status=published`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length) {
        return data
          .map((p) => ({ ...p, stock: Number(p.stock ?? 0) }))
          .sort((a, b) => (pickTimestamp(b) || 0) - (pickTimestamp(a) || 0));
      }
    }
  } catch {}

  // 2) Fallback: merge por sitios específicos (elpatron, touche, relojesjean, manual)
  const siteList = SITES.filter(Boolean);
  const results = [];
  await Promise.all(
    siteList.map(async (site) => {
      try {
        const r = await fetch(`${API_BASE}/${site}/catalog?status=published`, { cache: "no-store" });
        if (!r.ok) return;
        const arr = await r.json();
        if (Array.isArray(arr)) results.push(...arr);
      } catch {}
    })
  );
  const byId = new Map();
  for (const p of results) {
    const key = String(p.id ?? `${p.provider}-${p.slug || Math.random()}`);
    if (!byId.has(key)) byId.set(key, { ...p, stock: Number(p.stock ?? 0) });
  }
  return Array.from(byId.values()).sort((a, b) => (pickTimestamp(b) || 0) - (pickTimestamp(a) || 0));
}

/* ===== Cards superpuestas ===== */
function FloatingCards({ items }) {
  const overlap = "clamp(36px, 6vw, 84px)";
  const cardBase = {
    background: "#e5e5e5",
    borderRadius: 20,
    boxShadow: "10px 10px 30px #bebebe, -10px -10px 30px #ffffff",
    padding: 16,
    display: "flex",
    gap: 12,
    alignItems: "center",
    minHeight: 108,
    transition: "all 0.2s ease",
  };

  return (
    <div style={{ position: "relative", zIndex: 2, marginTop: `calc(-1 * ${overlap})` }}>
      <div style={{ width: "80%", maxWidth: 1400, margin: "0 auto" }}>
        {/* Mobile */}
        <div
          className="cards-mobile"
          style={{
            display: "grid",
            gridAutoFlow: "column",
            gridAutoColumns: "80%",
            gap: 12,
            overflowX: "auto",
            paddingBottom: 6,
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {items.map((it, i) => (
            <a
              key={`m-${i}`}
              href={it.href}
              style={{ ...cardBase, textDecoration: "none", color: "#111" }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  display: "grid",
                  placeItems: "center",
                  background: it.tint || "#f2f5ff",
                }}
              >
                {it.icon}
              </div>
              <div style={{ display: "grid" }}>
                <Text style={{ fontWeight: 700 }}>{it.title}</Text>
                {it.subtitle && (
                  <Text style={{ color: "#667085", fontSize: 12 }}>{it.subtitle}</Text>
                )}
              </div>
            </a>
          ))}
        </div>

        {/* Desktop */}
        <div
          className="cards-desktop"
          style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}
        >
          {items.map((it, i) => (
            <a
              key={`d-${i}`}
              href={it.href}
              style={{ ...cardBase, textDecoration: "none", color: "#111" }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  display: "grid",
                  placeItems: "center",
                  background: it.tint || "#f2f5ff",
                }}
              >
                {it.icon}
              </div>
              <div style={{ display: "grid" }}>
                <Text style={{ fontWeight: 700 }}>{it.title}</Text>
                {it.subtitle && (
                  <Text style={{ color: "#667085", fontSize: 12 }}>{it.subtitle}</Text>
                )}
              </div>
            </a>
          ))}
        </div>
      </div>

      <style>
        {`
        @media (max-width: 767px) { .cards-desktop { display: none !important; } }
        @media (min-width: 768px) { .cards-mobile { display: none !important; } }
        `}
      </style>
    </div>
  );
}

/* -------- Card de producto -------- */
function ProductCard({ product }) {
  const nav = useNavigate();
  const img = product?.data?.images?.[0] ? getAssetUrl(product.data.images[0]) : null;

  return (
    <Card
      hoverable
      style={{
        borderRadius: 20,
        background: "#e5e5e5",
        boxShadow: "10px 10px 30px #bebebe, -10px -10px 30px #ffffff",
        border: "none",
        transition: "all 0.2s ease",
      }}
      bodyStyle={{ padding: 12 }}
      cover={
        <div
          style={{
            width: "100%",
            aspectRatio: "1/1",
            overflow: "hidden",
            background: "#e5e5e5",
          }}
        >
          {img ? (
            <img
              alt={product.name}
              src={img}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
              }}
            />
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
      // 👇 solo pasamos el ID a la ruta
      onClick={() => nav(`/producto/${product.id}`)}
    >
      <div
        style={{
          fontWeight: 700,
          marginBottom: 4,
          lineHeight: 1.25,
          textTransform: "uppercase",
          letterSpacing: 0.3,
        }}
      >
        {product.name}
      </div>
    </Card>
  );
}

/* -------- Main Page -------- */
export default function MainPage() {
  const { q } = useOutletContext(); // viene de AppLayout
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAllLatest, setShowAllLatest] = useState(false);

  const container = { width: "80%", maxWidth: 1400, margin: "0 auto" };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const mergedProducts = await fetchPublishedAll();
        mergedProducts.sort((a, b) => {
          const A = a.updated_at ?? 0;
          const B = b.updated_at ?? 0;
          return (B || 0) - (A || 0) || (b.id || 0) - (a.id || 0);
        });
        setProducts(mergedProducts);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Filtros y paginación
  // En Home NO filtramos por 'q' (el buscador navega a /buscar/:q).
  const filtered = useMemo(() => products, [products]);

  const latestAll = useMemo(() => products.filter(hasStock), [products]);
  const latestVisible = showAllLatest ? latestAll : latestAll.slice(0, 5);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  const featureCards = useMemo(
    () => [
      {
        title: "Comprá por WhatsApp",
        subtitle: "Asesoría inmediata",
        icon: <MessageOutlined />,
        href: "https://wa.me/5492914717200",
        tint: "#E7F5FF",
      },
      {
        title: "Últimos ingresos",
        subtitle: "Novedades",
        icon: <ThunderboltOutlined />,
        href: "#ultimos",
        tint: "#F1EAFF",
      },
      {
        title: "Los Más Vendidos",
        subtitle: "Oportunidades",
        icon: <ThunderboltOutlined />,
        href: "#catalogo",
        tint: "#FFF4EA",
      },
      {
        title: "Medios de pago",
        subtitle: "Transferencia / Efectivo",
        icon: <CreditCardOutlined />,
        href: "/contact",
        tint: "#EAF7EE",
      },
      {
        title: "Envíos locales",
        subtitle: "Rápido y seguro",
        icon: <TruckOutlined />,
        href: "/envios",
        tint: "#EEF2FF",
      },
    ],
    []
  );

  return (
    <>
      {/* HERO: banner + cards superpuestas */}
      <section style={{ position: "relative" }}>
        <BannerCarousel fullWidth aspectRatio="21/9" />
        <FloatingCards items={featureCards} />
      </section>

      {/* Contenido */}
      <div style={{ ...container, padding: "20px 0 40px" }}>
        {/* Últimos ingresos */}
        <section id="ultimos" style={{ marginBottom: 24 }}>
          <Title
            level={4}
            style={{ marginBottom: 16, textAlign: "center", letterSpacing: 0.3 }}
          >
            ÚLTIMOS INGRESOS
          </Title>
          {loading ? (
            <Spin />
          ) : latestAll.length ? (
            <>
              <Row gutter={[24, 32]}>
                {latestVisible.map((p) => (
                  <Col key={`${p.provider}-${p.id}`} xs={24} sm={12} md={8} lg={8} xl={8}>
                    <ProductCard product={p} />
                  </Col>
                ))}
              </Row>
              {latestAll.length > 6 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: 20,
                  }}
                >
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
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: 28,
          }}
        >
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

        {/* Todo el catálogo */}
        <section id="catalogo">
          <Title
            level={4}
            style={{ marginBottom: 16, textAlign: "center", letterSpacing: 0.3 }}
          >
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
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: 20,
                }}
              >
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

        {/* Footer rápido */}
        <div
          id="contacto"
          style={{ marginTop: 40, textAlign: "center", color: "#444" }}
        >
          <small>Bahía Blanca · Envíos locales · WhatsApp: 2914717200</small>
        </div>
      </div>
    </>
  );
}
