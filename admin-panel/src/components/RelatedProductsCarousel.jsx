// src/components/RelatedProductsCarousel.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Carousel, Card, Row, Col, Typography, Button, Empty, Spin, Grid } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

const { Title } = Typography;
const { useBreakpoint } = Grid;

const API_BASE = "https://fullset.store/api";
const API_HOST = API_BASE.replace(/\/api$/, "");

// Helpers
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
  // Normalizamos y ordenamos por updated_at desc / id desc
  const sorted = [...data].sort((a, b) => {
    const A = a.updated_at ?? 0;
    const B = b.updated_at ?? 0;
    return (B || 0) - (A || 0) || (b.id || 0) - (a.id || 0);
  });
  return sorted.map(p => ({ ...p, provider: site, stock: Number(p.stock ?? 0) }));
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function ProductCard({ product }) {
  const nav = useNavigate();
  const img = product?.data?.images?.[0] ? getAssetUrl(product.data.images[0]) : null;

  return (
    <Card
      hoverable
      style={{ borderRadius: 12, background: "#fff" }}
      bodyStyle={{ padding: 12 }}
      onClick={() => nav(`/producto/${product.provider}/${product.id}`)}
      cover={
        <div style={{ width: "100%", aspectRatio: "1/1", overflow: "hidden", background: "#fff" }}>
          {img ? (
            <img
              alt={product.name}
              src={img}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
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
    >
      <div
        style={{
          fontWeight: 700,
          marginBottom: 4,
          lineHeight: 1.25,
          textTransform: "uppercase",
          letterSpacing: 0.3,
          minHeight: 36,
        }}
      >
        {product.name}
      </div>
    </Card>
  );
}

/**
 * RelatedProductsCarousel
 * Props:
 * - site: string (provider) → ej. "elpatron" (default)
 * - currentProductId?: number → se excluye del listado
 * - categoryId?: number → si existe, prioriza productos de esta categoría
 * - limit?: number → máximo de productos a mostrar (default 16)
 * - title?: string → título del bloque (default "PRODUCTOS SIMILARES")
 */
export default function RelatedProductsCarousel({
  site = "elpatron",
  currentProductId,
  categoryId,
  limit = 16,
  title = "PRODUCTOS SIMILARES",
}) {
  const screens = useBreakpoint();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef(null);

  // cuántos por slide según breakpoint (md≈>=768px)
  const perSlide = screens.xl ? 4 : screens.lg ? 4 : screens.md ? 3 : screens.sm ? 2 : 1;

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchPublished(site);
        if (!alive) return;

        // 1) stock > 1
        let list = data.filter(p => Number(p.stock) > 1);

        // 2) excluir el actual
        if (currentProductId) list = list.filter(p => p.id !== currentProductId);

        // 3) si hay categoryId, priorizamos misma categoría al principio
        if (categoryId) {
          const same = list.filter(p => p.category_id === categoryId);
          const rest = list.filter(p => p.category_id !== categoryId);
          list = [...same, ...rest];
        }

        // 4) limit
        setItems(list.slice(0, limit));
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [site, currentProductId, categoryId, limit]);

  const pages = useMemo(() => chunk(items, perSlide), [items, perSlide]);

  if (loading) {
    return (
      <section style={{ margin: "24px 0" }}>
        <Title level={4} style={{ textAlign: "center", letterSpacing: 0.3 }}>{title}</Title>
        <div style={{ display: "flex", justifyContent: "center", padding: 20 }}>
          <Spin />
        </div>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section style={{ margin: "24px 0" }}>
        <Title level={4} style={{ textAlign: "center", letterSpacing: 0.3 }}>{title}</Title>
        <Empty description="Sin productos disponibles" />
      </section>
    );
  }

  return (
    <section style={{ margin: "24px 0" }}>
      <Title level={4} style={{ textAlign: "center", letterSpacing: 0.3 }}>{title}</Title>

      <div style={{ position: "relative" }}>
        {/* Botones flecha */}
        <Button
          shape="circle"
          type="default"
          onClick={() => ref.current?.prev?.()}
          style={{
            position: "absolute",
            left: -6,
            top: "45%",
            zIndex: 2,
            transform: "translateY(-50%)",
            boxShadow: "0 6px 18px rgba(17,24,39,0.08)",
          }}
          icon={<LeftOutlined />}
          aria-label="Anterior"
        />
        <Button
          shape="circle"
          type="default"
          onClick={() => ref.current?.next?.()}
          style={{
            position: "absolute",
            right: -6,
            top: "45%",
            zIndex: 2,
            transform: "translateY(-50%)",
            boxShadow: "0 6px 18px rgba(17,24,39,0.08)",
          }}
          icon={<RightOutlined />}
          aria-label="Siguiente"
        />

        <Carousel ref={ref} dots swipeToSlide draggable>
          {pages.map((group, idx) => (
            <div key={idx}>
              <Row gutter={[24, 32]} justify="center">
                {group.map((p) => (
                  <Col key={`${p.provider}-${p.id}`} xs={24} sm={12} md={8} lg={6} xl={6}>
                    <ProductCard product={p} />
                  </Col>
                ))}
              </Row>
            </div>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
