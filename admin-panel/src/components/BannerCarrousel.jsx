import React, { useEffect, useMemo, useState } from "react";
import { Carousel, Spin, Typography } from "antd";
import { API_BASE, API_HOST } from "../config";

const { Text } = Typography;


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
  if (!res.ok) {
    console.error("Failed to fetch banners:", res.status, res.statusText);
    return [];
  }
  return res.json();
}

/**
 * Props:
 * - fullWidth: boolean (ocupa 100vw si true)
 * - aspectRatio: string ("21/9" | "16/9" | "4/3"...) -> default "21/9"
 * - fade: boolean -> aplica desvanecido inferior (default true)
 * - fadeStop: number 0..1 -> dónde empieza a desvanecer desde arriba (default 0.78 = 78%)
 * - style: estilos extra para el wrapper
 * - overlayFallback: boolean -> agrega overlay de gradiente por si no hay soporte de mask (off por defecto)
 * - fadeTo: color del overlay fallback (default "#fff")
 */
export default function BannerCarousel({
  fullWidth = false,
  aspectRatio = "21/9",
  fade = true,
  fadeStop = 0.78,
  overlayFallback = false,
  fadeTo = "#fff",
  style,
}) {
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

  // máscara de desvanecido inferior (visible = negro, transparente = invisible)
  const mask = `linear-gradient(to bottom, #000 0%, #000 ${Math.round(fadeStop * 100)}%, transparent 100%)`;

  const defaultImageStyle = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "center", // centrado exacto
    display: "block",
  };

  return (
    <div style={{ ...breakoutStyle, ...style }}>
      <div style={{ overflow: "hidden" }}>
        {loading ? (
          <Spin style={{ display: "block", margin: "24px auto" }} />
        ) : ordered.length ? (
          <Carousel autoplay autoplaySpeed={3500} dots>
            {ordered.map((b, i) => {
              const src = getAssetUrl(b.image_url);

              const imgStyle = {
                ...defaultImageStyle,
                WebkitMaskImage: fade ? mask : undefined,
                maskImage: fade ? mask : undefined,
              };

              return (
                <div key={b.id || i}>
                  {/* Importante: background transparente para que el fade deje ver el fondo de la página */}
                  <div style={{ width: "100%", aspectRatio, background: "transparent", position: "relative" }}>
                    {b.link_url ? (
                      <a href={b.link_url} target="_blank" rel="noopener noreferrer">
                        <img src={src} alt={b.title || `banner-${b.id || i}`} style={imgStyle} />
                      </a>
                    ) : (
                      <img src={src} alt={b.title || `banner-${b.id || i}`} style={imgStyle} />
                    )}

                    {/* Fallback opcional si querés un degradado sólido al color de fondo */}
                    {overlayFallback && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          pointerEvents: "none",
                          background: `linear-gradient(to bottom, rgba(0,0,0,0) ${Math.round(
                            fadeStop * 100
                          )}%, ${fadeTo} 100%)`,
                        }}
                      />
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
