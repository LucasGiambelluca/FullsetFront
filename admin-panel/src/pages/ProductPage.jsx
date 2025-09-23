// src/pages/ProductPage.jsx
import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import {
  Row, Col, Typography, Button, Space, message,
  Skeleton, Empty
} from 'antd';
import RelatedProductsCarousel from '../components/RelatedProductsCarousel';
import { API_BASE, API_HOST, SITES } from '../config';

const { Title, Paragraph, Text } = Typography;


// ---------- helpers ----------
function getAssetUrl(p) {
  if (!p) return '';
  let s = String(p).replace(/\\/g, '/').trim();
  try { new URL(s); return s; } catch {}
  if (s.startsWith('product_assets/')) s = s.slice('product_assets/'.length);
  if (s.startsWith('/assets/')) return `${API_HOST}${s}`;
  if (s.startsWith('assets/')) return `${API_HOST}/${s}`;
  return `${API_HOST}/assets/${s.replace(/^\/+/, '')}`;
}

async function fetchProductById(id, site) {
  // 0) Si viene provider/site como query, probar directo
  if (site) {
    try {
      const r = await fetch(`${API_BASE}/${site}/catalog/${id}`, { cache: 'no-store' });
      if (r.ok) return r.json();
    } catch {}
  }
  // 1) Intento endpoint global si existe
  try {
    const resDirect = await fetch(`${API_BASE}/products/${id}`, { cache: 'no-store' });
    if (resDirect.ok) return resDirect.json();
  } catch {}
  // 2) Fallback: buscar en todos los sitios publicados
  for (const s of (SITES || [])) {
    try {
      const r = await fetch(`${API_BASE}/${s}/catalog?status=published`, { cache: 'no-store' });
      if (!r.ok) continue;
      const arr = await r.json();
      const found = (arr || []).find(p => String(p.id) === String(id));
      if (found) return found;
    } catch {}
  }
  throw new Error('Producto no encontrado');
}

// ---------- slider envío a todo el país ----------
function PromoSlider() {
  const item = '🚚 ENVÍOS A TODO EL PAÍS';
  const items = new Array(12).fill(item);
  return (
    <div className="promo-wrap" style={{ background: 'rgba(236,244,255,0.9)', borderBottom: '1px solid rgba(152,176,235,0.45)', overflow: 'hidden' }}>
      <div className="promo-inner" style={{ maxWidth: 1200, margin: '0 auto', padding: '6px 16px' }}>
        <div className="promo-track" style={{ display: 'inline-block', whiteSpace: 'nowrap', animation: 'scrollLeft 18s linear infinite', fontWeight: 800 }}>
          {items.map((t, i) => <span key={i} style={{ marginRight: 40 }}>{t}</span>)}
        </div>
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { id } = useParams();   // 👈 ahora recibimos id
  const { pathname, search } = useLocation();

  const productUrl = useMemo(() => `${window.location.origin}${pathname}`, [pathname]);

  const [prod, setProd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams(search);
        const site = params.get('site') || undefined;
        const product = await fetchProductById(id, site);
        if (mounted) setProd(product);
      } catch (e) {
        message.error(e.message || 'Error al cargar');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  const images = useMemo(() => (prod?.data?.images || []).filter(Boolean).map(getAssetUrl), [prod]);
  const videos = useMemo(() => (prod?.data?.videos || []).filter(Boolean).map(getAssetUrl), [prod]);
  const activeMedia = useMemo(() => images[activeIdx] || null, [images, activeIdx]);

  const openWhatsApp = () => {
    if (!prod) return;
    const base = 'https://wa.me/5492914717200';
    const text = `Vengo desde www.fullset.com.ar.\nQuiero más info del producto:\nNombre: ${prod.name}\nSKU: ${prod.sku}\nLink: ${productUrl}`;
    window.open(`${base}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div style={{ background: '#fff', minHeight: '100vh', fontFamily: 'Montserrat, sans-serif' }}>
      <PromoSlider />

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px 40px' }}>
        {loading ? (
          <Skeleton active />
        ) : !prod ? (
          <Empty description="Producto no disponible" />
        ) : (
          <Row gutter={[24, 24]}>
            {/* Galería */}
            <Col xs={24} md={12}>
              <div className="media-main" style={{ border: '1px solid #eee', borderRadius: 8, overflow: 'hidden', aspectRatio: '1/1' }}>
                {activeMedia ? (
                  <img src={activeMedia} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>Sin imágenes</div>
                )}
              </div>
              <div style={{ display: 'flex', marginTop: 12, gap: 8, overflowX: 'auto' }}>
                {images.map((src, i) => (
                  <img key={i} src={src} alt={`thumb-${i}`} onClick={() => setActiveIdx(i)} style={{ width: 72, height: 72, border: i === activeIdx ? '2px solid #000' : '1px solid #ccc', borderRadius: 8, cursor: 'pointer' }} />
                ))}
                {videos.map((src, i) => (
                  <a key={i} href={src} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 72, height: 72, border: '1px solid #ccc', borderRadius: 8 }}>▶</a>
                ))}
              </div>
            </Col>

            {/* Detalle */}
            <Col xs={24} md={12}>
              <Title level={2} style={{ fontWeight: 900 }}>{prod.name}</Title>
              <div style={{ color: '#64748b', marginBottom: 16 }}><Text strong>SKU:</Text> {prod.sku}</div>

              {prod.data?.descripcion && (
                <Paragraph style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{prod.data.descripcion}</Paragraph>
              )}

              <Space direction="vertical" size="large" style={{ marginTop: 16, width: '100%' }}>
                <Button type="primary" size="large" onClick={openWhatsApp} style={{ background: '#25D366', borderColor: '#25D366', color: '#fff', fontWeight: 800 }}>
                  Consultar por WhatsApp
                </Button>

                <Link to={`/categoria/${prod.category_id}`}>← Ver más de esta categoría</Link>
              </Space>
            </Col>
          </Row>
        )}
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 16px 24px' }}>
        <RelatedProductsCarousel
          currentProductId={Number(id)}
          categoryId={prod?.category_id ? Number(prod.category_id) : undefined}
          limit={16}
          title="PRODUCTOS SIMILARES"
        />
      </div>
    </div>
  );
}
