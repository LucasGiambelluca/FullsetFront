import React, { useEffect, useMemo, useState } from "react";
import { Carousel, Spin, Typography } from "antd";

const { Text } = Typography;

const API_BASE = "http://localhost:8000/api";
const API_HOST = API_BASE.replace(/\/api$/, "");

// Normaliza rutas a URL servibles por /assets
function getAssetUrl(p) {
  if (!p) return "";
  let s = String(p).replace(/\\/g, "/").trim();
  try { new URL(s); return s; } catch {}
  if (s.startsWith("product_assets/")) s = s.slice("product_assets/".length);
  if (s.startsWith("/assets/")) return `${API_HOST}${s}`;
  if (s.startsWith("assets/")) return `${API_HOST}/${s}`;
  return `${API_HOST}/assets/${s.replace(/^\/+/, "")}`;
}

async function fetchBanners() {
  const res = await fetch(`${API_BASE}/banners?only_active=true`, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
}

/**
 * Props:
 * - fullWidth: boolean (si true, ocupa 100vw rompiendo el contenedor)
 * - aspectRatio: string (ej "21/9", "16/9", "4/3") -> default "21/9"
 * - style: estilos extra para el wrapper
 */
export default function BannerCarousel({ fullWidth = false, aspectRatio = "21/9", style }) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await fetchBanners();
        setBanners(Array.isArray(list) ? list : []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const ordered = useMemo(() => {
    return [...banners].sort((a, b) => {
      const ao = a?.sort_order ?? 0;
      const bo = b?.sort_order ?? 0;
      if (ao !== bo) return ao - bo;
      const ac = a?.created_at ? new Date(a.created_at).getTime() : 0;
      const bc = b?.created_at ? new Date(b.created_at).getTime() : 0;
      return bc - ac;
    });
  }, [banners]);

  // rompe el contenedor y ocupa todo el ancho de la ventana
  const breakoutStyle = fullWidth
    ? { width: "100vw", marginLeft: "calc(50% - 50vw)", marginRight: "calc(50% - 50vw)" }
    : {};

  return (
    <div style={{ ...breakoutStyle, ...style }}>
      <div style={{ overflow: "hidden" }}>
        {loading ? (
          <Spin style={{ display: "block", margin: "24px auto" }} />
        ) : ordered.length ? (
          <Carousel autoplay autoplaySpeed={3500} dots>
            {ordered.map((b, i) => {
              const src = getAssetUrl(b.image_url);
              const content = (
                <img
                  src={src}
                  alt={b.title || `banner-${b.id || i}`}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              );
              return (
                <div key={b.id || i}>
                  <div style={{ width: "100%", aspectRatio, background: "#000", position: "relative" }}>
                    {b.link_url ? (
                      <a href={b.link_url} target="_blank" rel="noopener noreferrer">
                        {content}
                      </a>
                    ) : (
                      content
                    )}

                    {b.title ? (
                      <div
                        style={{
                          position: "absolute",
                          left: 16,
                          bottom: 16,
                          background: "rgba(0,0,0,0.45)",
                          color: "#fff",
                          padding: "8px 12px",
                          borderRadius: 6,
                          backdropFilter: "blur(2px)",
                          maxWidth: "60%",
                        }}
                      >
                        {b.title}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </Carousel>
        ) : (
          <div
            style={{
              width: "100%",
              aspectRatio,
              background: "#0b0b0b",
              color: "#cbd5e1",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "inherit" }}>Agregá banners desde el panel</Text>
          </div>
        )}
      </div>
    </div>
  );
}
