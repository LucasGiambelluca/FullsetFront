// src/pages/ProductPage.jsx
import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Row, Col, Typography, Button, Space, message,
  Skeleton, Empty, Dropdown
} from 'antd';
import { DownOutlined } from '@ant-design/icons';
import ShopFooter from '../components/ShopFooter';

import RelatedProductsCarousel from '../components/RelatedProductsCarousel';
// Nuevo: usamos el header global
import Header from '../components/Header'

const { Title, Paragraph, Text } = Typography;

const API_BASE = 'http://localhost:8000/api';
const API_HOST = API_BASE.replace(/\/api$/, '');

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
async function fetchCategories(site) {
  const res = await fetch(`${API_BASE}/${site}/categories`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}
async function fetchPublished(site) {
  const res = await fetch(`${API_BASE}/${site}/catalog?status=published`, { cache: 'no-store' });
  if (!res.ok) return [];
  const data = await res.json();
  // Orden por updated_at DESC; fallback a id DESC
  return [...data].sort((a, b) => {
    const A = a.updated_at ?? 0;
    const B = b.updated_at ?? 0;
    if (A || B) return (B || 0) - (A || 0);
    return (b.id || 0) - (a.id || 0);
  });
}
async function fetchProduct(site, id) {
  const list = await fetchPublished(site);
  const found = list.find(p => String(p.id) === String(id));
  if (!found) throw new Error('Producto no encontrado');
  return found;
}

// ---------- slider envío a todo el país ----------
function PromoSlider() {
  const item = '🚚 ENVÍOS A TODO EL PAÍS';
  const items = new Array(12).fill(item); // más “camioncitos” y repeticiones
  return (
    <>
      <style>{`
        @keyframes scrollLeft { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        .promo-wrap{ background:rgba(236,244,255,0.9); border-bottom:1px solid rgba(152,176,235,0.45); overflow:hidden; }
        .promo-inner{ max-width:1200px; margin:0 auto; padding:6px 16px; }
        .promo-track{ display:inline-block; white-space:nowrap; will-change:transform; animation:scrollLeft 18s linear infinite; font-weight:800; letter-spacing:.6px; }
        .promo-item{ margin-right:40px; text-transform:uppercase; }
      `}</style>
      <div className="promo-wrap">
        <div className="promo-inner">
          <div className="promo-track">
            {items.map((t, i) => (
              <span key={`a-${i}`} className="promo-item">{t}</span>
            ))}
            {items.map((t, i) => (
              <span key={`b-${i}`} className="promo-item">{t}</span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default function ProductPage() {
  const { site, id } = useParams();

  // Header data
  const [categories, setCategories] = useState([]);
  const [published, setPublished] = useState([]);

  // Product data
  const [prod, setProd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const [cats, pubs, product] = await Promise.all([
          fetchCategories(site),
          fetchPublished(site),
          fetchProduct(site, id),
        ]);
        if (!mounted) return;
        setCategories(cats);
        setPublished(pubs);
        setProd(product);
      } catch (e) {
        message.error(e.message || 'Error al cargar');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [site, id]);

  // categorías solo con publicados
  const countsByCat = useMemo(() => {
    const m = new Map();
    for (const p of published) if (p?.category_id) m.set(p.category_id, (m.get(p.category_id) || 0) + 1);
    return m;
  }, [published]);

  const navCategories = useMemo(
    () => categories
      .map(c => ({ ...c, count: countsByCat.get(c.id) || 0 }))
      .filter(c => c.count > 0)
      .sort((a,b)=> a.name.localeCompare(b.name)),
    [categories, countsByCat]
  );

  const categoryItems = navCategories.map(c => ({
    key: `cat-${c.id}`,
    label: <Link to={`/categoria/${site}/${c.id}`}>{c.name} ({c.count})</Link>,
  }));

  const images = useMemo(() => (prod?.data?.images || []).map(getAssetUrl), [prod]);
  const videos = useMemo(() => (prod?.data?.videos || []).map(getAssetUrl), [prod]);
  const activeMedia = useMemo(() => images[activeIdx] || images[0] || null, [images, activeIdx]);

  const openWhatsApp = () => {
    if (!prod) return;
    const base = 'https://wa.me/5492914717200';
    const text = `Vengo desde www.fullset.com.ar.\nQuiero mas Info del producto:\nNombre: ${prod.name}\nSKU: ${prod.sku}`;
    window.open(`${base}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div style={{ background: '#ffffff', minHeight: '100vh', fontFamily: 'Montserrat, sans-serif' }}>
      {/* SLIDER DE ENVÍOS (más elementos) */}
      <PromoSlider />

      {/* HEADER GLOBAL (reemplaza todo el header anterior) */}
      <Header />

      {/* (Opcional) Barra de navegación bajo el header.
          Si tu Header.jsx ya incluye navegación, podés eliminar este bloque completo. */}
     {/*  <div style={{ background:'#0C0C0C' }}>
        <div
          style={{
            maxWidth:1200, margin:'0 auto', padding:'8px 16px',
            display:'flex', alignItems:'center', gap:24, justifyContent:'center'
          }}
        >
          <Link to="/" style={{ color:'#fff', textDecoration:'none', fontWeight:700, letterSpacing:.4 }}>
            INICIO
          </Link>
          <Dropdown menu={{ items: categoryItems }} trigger={['hover']} placement="bottom">
            <Button type="text" style={{ color:'#fff', fontWeight:700, letterSpacing:.4 }}>
              PRODUCTOS <DownOutlined style={{ fontSize:12, marginLeft:6 }} />
            </Button>
          </Dropdown>
          <a href="#contacto" style={{ color:'#fff', textDecoration:'none', fontWeight:700, letterSpacing:.4 }}>
            CONTACTO
          </a>
        </div>
      </div> */}

      {/* CONTENIDO */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px 40px' }}>
        {loading ? (
          <Skeleton active />
        ) : !prod ? (
          <Empty description="Producto no disponible" />
        ) : (
          <Row gutter={[24, 24]}>
            {/* Columna izquierda: Imagen principal + rail de miniaturas */}
            <Col xs={24} md={12}>
              <div className="media-wrap" style={{ display:'grid', gridTemplateColumns:'1fr auto', gap:8, alignItems:'start' }}>
                <style>{`
                  .thumb-rail {
                    width: 86px;
                    padding-left: 10px;
                    overflow-y: auto;
                    max-height: 600px;
                  }
                  .thumb {
                    border:1px solid #e5e7eb;
                    border-radius:8px;
                    width:72px; height:72px;
                    display:flex; align-items:center; justify-content:center;
                    background:#fff;
                    cursor:pointer;
                    margin-bottom:8px;
                  }
                  .thumb--active { border:2px solid #1a1e24; }
                  .media-main {
                    border: 1px solid #eee;
                    border-radius: 8px;
                    background: #fff;
                    overflow: hidden;
                    aspect-ratio: 1 / 1;
                  }
                  @media (max-width: 768px) {
                    .media-wrap { display:block !important; }
                    .thumb-rail { max-height:none; width:auto; padding-left:0; overflow-x:auto; overflow-y:hidden; white-space:nowrap; }
                    .thumb { display:inline-flex; margin-right:8px; }
                  }
                `}</style>

                <div className="media-main">
                  {activeMedia ? (
                    <img
                      src={activeMedia}
                      alt={prod.name}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%', height: '100%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#6b7280', background: '#f6f7fb',
                      }}
                    >
                      Sin imágenes
                    </div>
                  )}
                </div>

                <div className="thumb-rail">
                  {images.map((src, i) => (
                    <button
                      key={src}
                      onClick={() => setActiveIdx(i)}
                      className={`thumb ${i === activeIdx ? 'thumb--active' : ''}`}
                      aria-label={`Imagen ${i + 1}`}
                      title={`Imagen ${i + 1}`}
                    >
                      <img src={src} alt={`thumb-${i}`} style={{ maxWidth: '92%', maxHeight: '92%', objectFit: 'contain' }} />
                    </button>
                  ))}
                  {videos.map((src, i) => (
                    <a
                      key={`vid-${i}`}
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Ver video"
                      className="thumb"
                      style={{ fontWeight: 700, textDecoration: 'none', color: '#1a1e24' }}
                    >
                      ▶
                    </a>
                  ))}
                </div>
              </div>
            </Col>

            {/* Columna derecha: Título + Descripción + CTA */}
            <Col xs={24} md={12}>
              <Title
                level={2}
                style={{
                  marginBottom: 8,
                  fontWeight: 900,
                  letterSpacing: 0.6,
                }}
              >
                {prod.name}
              </Title>

              <div style={{ color: '#64748b', marginBottom: 16, fontSize: 14 }}>
                <Text strong>SKU:</Text> <Text>{prod.sku}</Text>
              </div>

              {prod.data?.descripcion && (
                <div
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: 10,
                    padding: '14px 16px',
                    background: '#fff',
                    marginBottom: 16,
                  }}
                >
                  <Title level={4} style={{ marginTop: 0, marginBottom: 8, fontWeight: 800 }}>
                    Descripción
                  </Title>
                  <Paragraph
                    style={{
                      color: '#1f2937',
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.7,
                      marginBottom: 0,
                      fontSize: 15,
                      fontWeight: 500,
                    }}
                  >
                    {prod.data.descripcion}
                  </Paragraph>
                </div>
              )}

              <Space direction="vertical" size="large" style={{ marginTop: 8, width: '100%' }}>
                <Button
                  type="primary"
                  size="large"
                  onClick={openWhatsApp}
                  style={{
                    background: '#25D366',
                    borderColor: '#25D366',
                    color: '#0f2a12',
                    fontWeight: 800,
                    borderRadius: 10,
                    height: 48,
                  }}
                  icon={
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 32 32"
                      width="20"
                      height="20"
                      style={{ marginRight: 8 }}
                    >
                      <path
                        fill="#fff"
                        d="M19.11 17.63a4.63 4.63 0 0 1-2.05-.55c-.32-.18-.7-.15-.95.1l-.55.56a7.2 7.2 0 0 1-3.3-3.3l.56-.55c.25-.26.28-.64.1-.95-.24-.65-.39-1.34-.44-2.05a.8.8 0 0 0-.8-.74H9.3c-.44 0-.8.36-.78.8.41 6.73 5.8 12.1 12.52 12.52.44.02.8-.34.8-.78v-1.38a.8.8 0 0 0-.74-.8c-.71-.05-1.4-.2-2.05-.44z"
                      />
                      <path
                        fill="#fff"
                        d="M16 3.2C9.34 3.2 4 8.54 4 15.2c0 2.1.55 4.07 1.5 5.8L4 28.8l7.94-1.47A11.76 11.76 0 0 0 16 27.2c6.66 0 12-5.34 12-12s-5.34-12-12-12zm0 21.6c-1.8 0-3.48-.46-4.95-1.26l-.35-.19-4.23.78.8-4.12-.21-.37A9.59 9.59 0 0 1 6.4 15.2c0-5.29 4.31-9.6 9.6-9.6s9.6 4.31 9.6 9.6-4.31 9.6-9.6 9.6z"
                      />
                    </svg>
                  }
                >
                  Consultar por WhatsApp
                </Button>

                <div style={{ color: '#6b7280', fontSize: 12 }}>
                  * Atendemos Bahía Blanca. Horario comercial.
                </div>

                <div style={{ marginTop: 12 }}>
                  <Link to={`/categoria/${site}/${prod.category_id || ''}`}>← Ver más de esta categoría</Link>
                </div>
              </Space>
            </Col>
          </Row>
        )}
      </div>

      {/* Relacionados */}
      <div style={{ maxWidth:1200, margin:'0 auto', padding: '0 16px 24px' }}>
        <RelatedProductsCarousel
          site={site}
          currentProductId={Number(id)}
          categoryId={prod?.category_id}
          limit={16}
          title="PRODUCTOS SIMILARES"
        />
      </div>

      {/* Footer */}
      <div id="contacto" style={{ textAlign:'center', padding:'12px 16px', color:'#444' }}>
        <small>Bahía Blanca · WhatsApp: 291-429-5884</small>
      </div>
      <ShopFooter/>
    </div>
  );
}
