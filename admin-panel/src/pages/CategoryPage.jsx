// src/pages/CategoryPage.jsx
import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Row, Col, Card, Typography, Spin, Empty, Dropdown, Button,
  Breadcrumb, Pagination, Input, message, Layout
} from 'antd';
import { DownOutlined, SearchOutlined } from '@ant-design/icons';
import ShopFooter from '../components/ShopFooter';

// Reemplazamos el header propio de esta página por tu componente global
import Header from '../components/Header';
import { API_BASE, API_HOST, SITES } from '../config';

const { Content } = Layout;
const { Title } = Typography;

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

async function fetchPublished() {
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
// construimos cats con count a partir de los productos publicados
function buildCatsWithCounts(products) {
  const map = new Map();
  for (const p of products) {
    const idNum = Number(p.category_id);
    const hasId = Number.isFinite(idNum) && idNum > 0;
    const key = hasId ? idNum : 0; // 0 => Sin categoría
    const name = hasId ? (p.category_name || p.category || String(idNum)) : 'Sin categoría';
    const prev = map.get(key) || { id: key, name, count: 0 };
    map.set(key, { id: key, name: prev.name || name, count: prev.count + 1 });
  }
  return Array.from(map.values());
}

// ---------- mini card ----------
function ProductCard({ product, site }) {
  const img = product?.data?.images?.[0] ? getAssetUrl(product.data.images[0]) : null;
  return (
    <Card
      hoverable
      style={{ borderRadius: 12, background: '#fff' }}
      bodyStyle={{ padding: 12 }}
      cover={
        <div style={{ width: '100%', aspectRatio: '1/1', overflow: 'hidden', background: '#fff' }}>
          {img ? (
            <img alt={product.name} src={img} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', background: '#f6f7fb' }}>
              Sin imagen
            </div>
          )}
        </div>
      }
      onClick={() => (window.location.href = `/producto/${product.id}`)}
    >
      <div style={{ fontWeight: 700, lineHeight: 1.25, textTransform: 'uppercase', letterSpacing: .3 }}>
        {product.name}
      </div>
    </Card>
  );
}

// ---------- slider envío a todo el país ----------
function PromoSlider() {
  // Más elementos con camioncito + letras para que se vea más “lleno”
  const item = '🚚 ENVÍOS A TODO EL PAÍS';
  const items = new Array(12).fill(item); // antes 4, ahora 12
  return (
    <>
      <style>{`
        @keyframes scrollLeft { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        .promo-wrap{ background:rgba(236,244,255,0.9); border-bottom:1px solid rgba(152,176,235,0.45); overflow:hidden; }
        .promo-inner{ width:80%; max-width:1400px; margin:0 auto; padding:6px 0; }
        .promo-track{ display:inline-block; white-space:nowrap; will-change:transform; animation:scrollLeft 18s linear infinite; font-weight:800; letter-spacing:.6px; }
        .promo-item{ margin-right:40px; text-transform:uppercase; }
      `}</style>
      <div className="promo-wrap">
        <div className="promo-inner">
          <div className="promo-track">
            {items.map((t, i) => (
              <span key={`a-${i}`} className="promo-item">{t}</span>
            ))}
            {/* Duplicamos para loop infinito sin cortes */}
            {items.map((t, i) => (
              <span key={`b-${i}`} className="promo-item">{t}</span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// ---------- page ----------
export default function CategoryPage() {
  const { id: categoryId } = useParams();

  const [catsWithCount, setCatsWithCount] = useState([]); // [{id,name,count}]
  const [allCats, setAllCats] = useState([]);             // [{id,name}]
  const [products, setProducts] = useState([]);           // publicados del site
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const container = { width: '80%', maxWidth: 1400, margin: '0 auto' };

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const pubs = await fetchPublished();
        if (!mounted) return;
        setProducts(pubs);
        const cats = buildCatsWithCounts(pubs);
        setCatsWithCount(cats);
        setAllCats(cats);
      } catch (e) {
        message.error(e.message || 'Error al cargar');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // título de categoría
  const categoryName = useMemo(() => {
    const idNum = Number(categoryId);
    if (idNum === 0) return 'Sin categoría';
    return (
      catsWithCount.find(c => Number(c.id) === idNum)?.name ||
      allCats.find(c => Number(c.id) === idNum)?.name ||
      'Categoría'
    );
  }, [catsWithCount, allCats, categoryId]);

  // productos filtrados por categoría
  const byCategory = useMemo(() => {
    const idNum = Number(categoryId);
    if (idNum === 0) {
      return products.filter(p => {
        const v = Number(p.category_id);
        return !Number.isFinite(v) || v <= 0;
      });
    }
    return products.filter(p => Number(p.category_id) === idNum);
  }, [products, categoryId]);

  // búsqueda dentro de la categoría
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return byCategory;
    return byCategory.filter(p =>
      (p.name || '').toLowerCase().includes(term) ||
      (p.sku || '').toLowerCase().includes(term)
    );
  }, [byCategory, q]);

  // paginación
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  // dropdown categorías (solo con publicados)
  const categoryItems = catsWithCount
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(c => ({
      key: `cat-${c.id}`,
      label: <Link to={`/categoria/${c.id}`}>{c.name} ({c.count})</Link>,
    }));

  return (
    <Layout style={{ minHeight: '100vh', background: '#ffffff', fontFamily: 'Montserrat, sans-serif' }}>
      {/* SLIDER DE ENVÍOS (más elementos de camioncitos) */}
      <PromoSlider />

      {/* HEADER GLOBAL ya se monta en AppLayout */}

      {/* (Opcional) Barra de navegación bajo el header. 
          Si tu Header.jsx ya incluye navegación, podés eliminar este bloque. */}
   

      {/* CONTENIDO */}
      <Content>
        <div style={{ ...container, padding:'20px 0 40px' }}>
          <Breadcrumb items={[
            { title: <Link to="/">Inicio</Link> },
            { title: 'Productos' },
            { title: categoryName },
          ]} />

          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', margin: '10px 0 14px' }}>
            <Title level={3} style={{ margin: 0 }}>{categoryName}</Title>
            <Input
              placeholder="Buscar en esta categoría"
              allowClear
              value={q}
              onChange={(e)=>{ setQ(e.target.value); setPage(1); }}
              prefix={<SearchOutlined />}
              style={{ maxWidth: 320, borderRadius: 999 }}
            />
          </div>

          {loading ? (
            <Spin />
          ) : paged.length ? (
            <>
              <Row gutter={[24, 32]}>
                {paged.map(p => (
                  <Col key={p.id} xs={12} sm={8} md={6} lg={6} xl={6}>
                    <ProductCard product={p} />
                  </Col>
                ))}
              </Row>
              <div style={{ display:'flex', justifyContent:'center', marginTop: 20 }}>
                <Pagination
                  current={page}
                  pageSize={pageSize}
                  total={total}
                  showSizeChanger
                  pageSizeOptions={['12','24','48']}
                  onChange={(p, ps) => { setPage(p); setPageSize(ps); }}
                />
              </div>
            </>
          ) : (
            <Empty description="Sin productos publicados en esta categoría" />
          )}

          <div id="contacto" style={{ marginTop: 36, textAlign:'center', color:'#444' }}>
            <small>Bahía Blanca · WhatsApp: 291-4717200</small>
          </div>
        </div>
      </Content>

     
    </Layout>
  );
}
