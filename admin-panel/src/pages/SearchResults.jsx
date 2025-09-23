// src/pages/SearchResults.jsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { List, Empty, Typography, Card, Tag, Spin, message } from 'antd';
import { API_BASE, API_HOST, SITES } from '../config';

const { Title, Text } = Typography;
const { Meta } = Card;

const getThumb = (item) => {
  let url =
    item?.thumbnail ||
    item?.image ||
    (Array.isArray(item?.images) ? item.images[0] : null) ||
    item?.data?.images?.[0] ||
    item?.photo ||
    item?.picture ||
    null;

  if (!url) return "https://via.placeholder.com/600x600?text=Producto";

  try { new URL(String(url)); return String(url); } catch {}
  let s = String(url).replace(/\\/g,'/').trim();
  if (s.startsWith('product_assets/')) s = s.slice('product_assets/'.length);
  if (s.startsWith('/assets/')) return `${API_HOST}${s}`;
  if (s.startsWith('assets/')) return `${API_HOST}/${s}`;
  if (s.startsWith('/')) return `${API_HOST}${s}`;
  return `${API_HOST}/assets/${s.replace(/^\/+/, '')}`;
};

export default function SearchResults() {
  const { q = '' } = useParams();
  const navigate = useNavigate();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) { setResults([]); return; }
    const ac = new AbortController();
    const signal = ac.signal;
    (async () => {
      setLoading(true);
      try {
        // 1) Intento endpoint global (si existe)
        try {
          const r = await fetch(`${API_BASE}/search/${encodeURIComponent(q)}?status=published`, { signal });
          if (r.ok) {
            const data = await r.json();
            if (!signal.aborted) { setResults(Array.isArray(data) ? data : []); return; }
          }
        } catch {}

        // 2) Fallback: buscar en todos los sitios y mergear
        const siteList = (SITES || []).filter(Boolean);
        const all = [];
        await Promise.all(siteList.map(async (site) => {
          try {
            const res = await fetch(`${API_BASE}/search/${encodeURIComponent(q)}?site=${encodeURIComponent(site)}&status=published`, { signal });
            if (!res.ok) return;
            const arr = await res.json();
            if (Array.isArray(arr)) all.push(...arr);
          } catch {}
        }));
        if (signal.aborted) return;
        // deduplicar por id o slug
        const seen = new Set();
        const merged = [];
        for (const it of all) {
          const key = String(it.id ?? it.slug ?? `${it.provider}-${it.name}`);
          if (seen.has(key)) continue;
          seen.add(key);
          merged.push(it);
        }
        setResults(merged);
      } catch (err) {
        if (!signal.aborted) {
          console.error('Error en búsqueda:', err);
          message.error('Error buscando productos');
          setResults([]);
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    })();
    return () => ac.abort();
  }, [q]);

  return (
    <div
      style={{
        width: "80%",
        maxWidth: 1400,
        margin: "24px auto 48px",
        minHeight: "40vh",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 8 }}>
        <Title level={3} style={{ margin: 0 }}>
          Resultados para: <Text code>{q}</Text>
        </Title>
        {results.length > 0 && (
          <Tag color="blue" style={{ borderRadius: 999 }}>
            {results.length}
          </Tag>
        )}
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 40 }}>
          <Spin size="large" />
        </div>
      ) : results.length === 0 ? (
        <Empty
          style={{ marginTop: 32 }}
          description={
            <>
              No encontramos productos que coincidan.
              <br />
              Probá con otras palabras o menos términos.
            </>
          }
        />
      ) : (
        <List
          grid={{
            gutter: 16,
            xs: 1,
            sm: 2,
            md: 3,
            lg: 4,
            xl: 4,
            xxl: 5,
          }}
          dataSource={results}
          renderItem={(item) => {
            console.log("Item:", item); // 👈 para debug
            const img = getThumb(item);
            const goDetail = () => navigate(`/producto/${item.slug || item.id}`);

            return (
              <List.Item key={item.id}>
                <Card
                  hoverable
                  onClick={goDetail}
                  style={{
                    borderRadius: 16,
                    overflow: "hidden",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                  }}
                  bodyStyle={{
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    flex: 1,
                  }}
                  cover={
                    <div
                      style={{
                        width: "100%",
                        aspectRatio: "1 / 1",
                        background: "#f6f7fb",
                        display: "grid",
                        placeItems: "center",
                        overflow: "hidden",
                      }}
                    >
                      <img
                        src={img}
                        alt={item.name}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          objectPosition: "center",
                          display: "block",
                        }}
                        loading="lazy"
                      />
                    </div>
                  }
                >
                  <Meta
                    title={
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          lineHeight: 1.2,
                          color: "#111",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {item.name}
                      </div>
                    }
                    description={
                      <div style={{ color: "#475569", fontSize: 12 }}>
                        {item.sku ? (
                          <>
                            <strong>{item.sku}</strong>{" • "}
                          </>
                        ) : null}
                        {item.category_name || ""}
                      </div>
                    }
                  />
                </Card>
              </List.Item>
            );
          }}
        />
      )}
    </div>
  );
}
