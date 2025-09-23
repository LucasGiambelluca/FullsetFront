// src/components/ScrapedProductsManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { API_BASE, API_HOST } from '../config';
import { Input, Tabs } from 'antd';

const AVAILABLE_SITES = [
  { label: 'El Patrón', value: 'elpatron' },
  { label: 'Touche',    value: 'touche' },
  { label: 'Relojes Jean', value: 'relojesjean' },
];

// API_BASE proviene de config (incluye /api)
// ===== Paleta y helpers de estilo =====
const UI = {
  bgPage: '#eef2f9',
  cardBg: '#ffffff',
  cardText: '#1e293b',
  cardSubtle: '#475569',
  cardBorder: '#c7d2fe',
  rowAlt: '#f6f8ff',
  rowHover: '#ecf3ff',

  publish: { bg: '#9CD67A', text: '#0f2a12', hover: '#8CC96A', border: '#8BC34A' },
  edit:    { bg: '#2C3E66', text: '#d6e4ff', hover: '#24405f', border: '#003366' },
  neutral: { bg: '#e8eef7', text: '#0f172a', hover: '#dde7f5', border: '#c7d2fe' },
  danger:  { bg: '#ffe4e6', text: '#7f1d1d', hover: '#ffd5d9', border: '#fecdd3' },
  ok:      { bg: '#dcfce7', text: '#065f46', hover: '#bbf7d0', border: '#86efac' },
};

const btnStyle = (variant) => ({
  background: UI[variant].bg,
  color: UI[variant].text,
  border: `1px solid ${UI[variant].border}`,
  borderRadius: 10,
  fontWeight: 600,
  padding: '6px 12px',
  boxShadow: '0 6px 18px rgba(17, 24, 39, 0.08)',
  cursor: 'pointer',
  transition: 'background .15s ease',
});

const SmallButton = ({ variant='neutral', style={}, disabled=false, ...props }) => (
  <button
    {...props}
    disabled={disabled}
    style={{
      ...btnStyle(variant),
      ...style,
      opacity: disabled ? 0.6 : 1,
      cursor: disabled ? 'not-allowed' : 'pointer',
    }}
    onMouseOver={(e)=>{ if (!disabled) e.currentTarget.style.background = UI[variant].hover; }}
    onMouseOut ={(e)=>{ if (!disabled) e.currentTarget.style.background = UI[variant].bg;   }}
  />
);

// ========= helpers búsqueda / "nuevo" =========
const normalize = (s='') =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();

const matches = (p, q) => {
  if (!q) return true;
  const hay = normalize(
    [p?.data?.nombre, p?.sku, p?.category, p?.data?.descripcion].filter(Boolean).join(' ')
  );
  return q.split(/\s+/).every(t => hay.includes(t));
};

const NEW_DAYS = 7;
const DAY_MS = 86400000;
const CANDIDATE_DATE_KEYS = [
  'created_at','scraped_at','captured_at','updated_at',
  'createdAt','updatedAt','ingested_at'
];

const pickTimestamp = (p) => {
  for (const k of CANDIDATE_DATE_KEYS) {
    const v = p?.[k] ?? p?.data?.[k];
    if (!v) continue;
    const t = Date.parse(v);
    if (!Number.isNaN(t)) return t;
  }
  return null;
};

const isNewItem = (p) => {
  const ts = pickTimestamp(p);
  if (!ts) return false;
  return (Date.now() - ts) <= (NEW_DAYS * DAY_MS);
};

// ====================================================================

const ScrapedProductsManager = () => {
  const [site, setSite] = useState(AVAILABLE_SITES[0].value);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [modal, setModal] = useState({ open: false, product: null, mode: 'view' });
  const [editData, setEditData] = useState({});

  // Publicación
  const [publishModal, setPublishModal] = useState({
    open: false, product: null, loading: false, error: null, ok: null,
  });

  // NUEVO: búsqueda y pestañas
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('__all__');

  useEffect(() => {
    loadProducts();
    setModal({ open: false, product: null, mode: 'view' });
    setEditData({});
    setPublishModal({ open: false, product: null, loading: false, error: null, ok: null });
    setQuery('');
    setActiveTab('__all__');
  }, [site]);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/${site}/scraped-products`);
      if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error desconocido');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (product, mode = 'view') => {
    setModal({ open: true, product, mode });
    if (mode === 'edit') setEditData({ ...product.data });
  };

  const closeModal = () => {
    setModal({ open: false, product: null, mode: 'view' });
    setEditData({});
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
  };

  const saveEdit = () => {
    setProducts(prev =>
      prev.map(p =>
        p.id === modal.product.id
          ? { ...p, data: { ...p.data, ...editData } }
          : p
      )
    );
    closeModal();
  };

  // Publicación con popup
  const askPublish = (product) => {
    setPublishModal({ open: true, product, loading: false, error: null, ok: null });
  };

  const confirmPublish = async () => {
    const prod = publishModal.product;
    if (!prod) return;
    setPublishModal(pm => ({ ...pm, loading: true, error: null, ok: null }));
    try {
      const res = await fetch(`${API_BASE}/${site}/catalog/publish/${prod.id}`, { method: 'POST' });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      setProducts(prev =>
        prev.map(p =>
          p.id === prod.id
            ? { ...p, _publishedAt: new Date().toISOString() }
            : p
        )
      );
      setPublishModal(pm => ({ ...pm, loading: false, ok: 'Publicado con éxito.' }));
      setTimeout(() => {
        setPublishModal({ open: false, product: null, loading: false, error: null, ok: null });
      }, 900);
    } catch (e) {
      setPublishModal(pm => ({ ...pm, loading: false, error: 'No se pudo publicar. Probá otra vez.' }));
    }
  };

  const cancelPublish = () => {
    setPublishModal({ open: false, product: null, loading: false, error: null, ok: null });
  };

  // Convierte ruta local Windows a URL absoluta en el backend
  const getAssetUrl = (localPath) => {
    let p = (localPath || '').replace(/\\/g, '/');
    if (p.startsWith('product_assets/')) p = p.slice('product_assets/'.length);
    return `${API_HOST}/assets/${p}`;
  };

  // ===== estilos memorizados =====
  const styles = useMemo(() => ({
    wrapper: { padding: 24, background: UI.bgPage },
    card: {
      background: UI.cardBg,
      color: UI.cardText,
      border: `1px solid ${UI.cardBorder}`,
      borderRadius: 14,
      boxShadow: '0 10px 30px rgba(2, 6, 23, 0.08)',
      padding: 20,
    },
    select: {
      border: `1px solid ${UI.cardBorder}`,
      borderRadius: 10,
      padding: '6px 10px',
      background: '#fff',
      color: UI.cardText,
    },
    search: {
      border: `1px solid ${UI.cardBorder}`,
      borderRadius: 10,
      padding: '6px 10px',
      background: '#fff',
      minWidth: 260,
    },
    tableWrap: {
      overflowX: 'auto',
      borderRadius: 12,
      border: `1px solid ${UI.cardBorder}`,
    },
    th: { background: '#e6eeff', color: '#1f2a44', fontWeight: 700, border: `1px solid ${UI.cardBorder}`, padding: 10, textAlign: 'left', whiteSpace: 'nowrap' },
    td: { border: `1px solid ${UI.cardBorder}`, padding: 10, verticalAlign: 'top' },
    // Modal glass
    mask: {
      position: 'fixed', inset: 0,
      background: 'rgba(15,17,21,0.55)',
      backdropFilter: 'blur(2px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000,
      padding: 16,
    },
    modal: {
      width: 'min(960px, 96vw)',
      maxHeight: '90vh',
      overflowY: 'auto',
      background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.06))',
      border: '1px solid rgba(0,0,0,0.12)',
      boxShadow: '0 20px 60px rgba(2,6,23,0.35)',
      backdropFilter: 'blur(10px)',
      borderRadius: 16,
      padding: 20,
    },
    modalHeader: {
      background: 'rgba(15,17,21,0.35)',
      color: '#dbe7ff',
      padding: '8px 12px',
      borderRadius: 12,
      marginBottom: 16,
      border: '1px solid rgba(255,255,255,0.12)',
      fontWeight: 700,
    },
    badgePublished: {
      display: 'inline-block',
      fontSize: 12,
      padding: '2px 8px',
      borderRadius: 999,
      background: UI.ok.bg,
      color: UI.ok.text,
      border: `1px solid ${UI.ok.border}`,
      marginLeft: 8,
    },
    badgeNew: {
      display: 'inline-block',
      fontSize: 11,
      padding: '2px 8px',
      borderRadius: 999,
      background: '#FEF3C7', /* amber-100 */
      color: '#92400E',      /* amber-800 */
      border: '1px solid #F59E0B', /* amber-500 */
      marginLeft: 8,
    },
    input: {
      width: '100%', marginBottom: 10, padding: '8px 10px',
      borderRadius: 10, border: `1px solid ${UI.cardBorder}`
    },
    textarea: {
      width: '100%', padding: 10, borderRadius: 10,
      border: `1px solid ${UI.cardBorder}`
    }
  }), []);

  // ===== derivar categorías, filtrar por pestaña y buscar =====
  const categories = useMemo(() => {
    const counts = new Map();
    for (const p of products) {
      const c = (p.category || 'Sin categoría').trim();
      counts.set(c, (counts.get(c) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a,b) => a.name.localeCompare(b.name));
  }, [products]);

  const normQ = useMemo(() => normalize(query), [query]);

  const filtered = useMemo(() => {
    return products.filter(p => {
      if (activeTab !== '__all__' && (p.category || 'Sin categoría') !== activeTab) return false;
      return matches(p, normQ);
    });
  }, [products, activeTab, normQ]);

  // ===== Tabs data =====
  const tabItems = useMemo(() => {
    const allCount = products.length;
    const items = [
      { key: '__all__', label: `Todas (${allCount})` },
      ...categories.map(c => ({ key: c.name, label: `${c.name} (${c.count})` })),
    ];
    return items;
  }, [products.length, categories]);

  return (
    <div style={styles.wrapper}>
      <style>
        {`
          .spm-table tbody tr:nth-child(odd) { background: ${UI.rowAlt}; }
          .spm-table tbody tr:hover { background: ${UI.rowHover}; }
          .spm-table a { color: #1f3b85; }
        `}
      </style>

      <div style={styles.card}>
        <h2 style={{ marginTop: 0, marginBottom: 8 }}>Gestión de Productos Scrapeados</h2>

        {/* Selector de sitio, acciones y buscador */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <label htmlFor="site-select" style={{ color: UI.cardText, fontWeight: 600 }}>Selecciona sitio:</label>
          <select
            id="site-select"
            value={site}
            onChange={e => setSite(e.target.value)}
            style={styles.select}
          >
            {AVAILABLE_SITES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          <SmallButton variant="neutral" onClick={loadProducts}>
            Refrescar lista
          </SmallButton>

          <div style={{ marginLeft: 'auto' }} />

          <Input.Search
            allowClear
            placeholder="Buscar por nombre / SKU / categoría…"
            onChange={(e)=> setQuery(e.target.value)}
            onSearch={(v)=> setQuery(v)}
            style={styles.search}
          />
        </div>

        {/* Pestañas por categoría */}
        <div style={{ marginBottom: 12 }}>
          <Tabs
            items={tabItems}
            activeKey={activeTab}
            onChange={setActiveTab}
            tabBarGutter={12}
          />
        </div>

        {/* Estado de carga o error */}
        {loading && <p style={{ color: UI.cardSubtle }}>Cargando productos de <strong>{site}</strong>…</p>}
        {error && <p style={{ color: '#b91c1c' }}>Error: {error}</p>}

        {/* Tabla de productos */}
        {!loading && !error && (
          filtered.length === 0 ? (
            <p style={{ color: UI.cardSubtle }}>
              No hay productos para <strong>{site}</strong> con esos filtros.
            </p>
          ) : (
            <div style={styles.tableWrap}>
              <table className="spm-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['ID','SKU','Categoría','Nombre','Acciones'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id}>
                      <td style={styles.td}>{p.id}</td>
                      <td style={styles.td}>{p.sku}</td>
                      <td style={styles.td}>{p.category || 'Sin categoría'}</td>
                      <td style={styles.td}>
                        <div style={{ display:'inline-flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
                          <span>{p.data?.nombre}</span>
                          {isNewItem(p) && <span style={styles.badgeNew}>NEW</span>}
                          {p._publishedAt && <span style={styles.badgePublished}>Publicado</span>}
                        </div>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <SmallButton variant="neutral" onClick={() => openModal(p, 'view')}>Ver</SmallButton>
                          <SmallButton variant="edit" onClick={() => openModal(p, 'edit')}>Editar</SmallButton>
                          <SmallButton
                            variant="publish"
                            onClick={() => askPublish(p)}
                            disabled={!!p._publishedAt}
                            title={p._publishedAt ? 'Ya publicado' : 'Publicar'}
                          >
                            {p._publishedAt ? 'Publicado' : 'Publicar'}
                          </SmallButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Modal de vista / edición */}
      {modal.open && (
        <div style={styles.mask} onClick={(e)=>{ if (e.target === e.currentTarget) closeModal(); }}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              {modal.mode === 'view'
                ? <>Detalle: {modal.product.data.nombre}</>
                : <>Editar: {modal.product.data.nombre}</>}
            </div>

            {modal.mode === 'view' ? (
              <>
                <p><strong>SKU:</strong> {modal.product.sku}</p>
                <p><strong>Categoría:</strong> {modal.product.category || 'Sin categoría'}</p>
                <p><strong>Descripción:</strong></p>
                <p style={{ color: UI.cardSubtle }}>{modal.product.data.descripcion}</p>
                <p><strong>Imágenes:</strong></p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {modal.product.data.images?.map(src => (
                    <img
                      key={src}
                      src={getAssetUrl(src)}
                      alt=""
                      style={{ width: 120, height: 'auto', border: `1px solid ${UI.cardBorder}`, borderRadius: 8 }}
                    />
                  ))}
                </div>
                <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <SmallButton variant="edit" onClick={() => openModal(modal.product, 'edit')}>Editar</SmallButton>
                  <SmallButton variant="neutral" onClick={closeModal}>Cerrar</SmallButton>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label style={{ fontWeight: 600 }}>Nombre:</label><br/>
                  <input
                    type="text"
                    name="nombre"
                    value={editData.nombre || ''}
                    onChange={handleChange}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600 }}>Descripción:</label><br/>
                  <textarea
                    name="descripcion"
                    value={editData.descripcion || ''}
                    onChange={handleChange}
                    rows={6}
                    style={styles.textarea}
                  />
                </div>
                <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <SmallButton variant="edit" onClick={saveEdit}>Guardar</SmallButton>
                  <SmallButton variant="neutral" onClick={closeModal}>Cancelar</SmallButton>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de confirmación de publicación */}
      {publishModal.open && (
        <div style={styles.mask} onClick={(e)=>{ if (e.target === e.currentTarget) cancelPublish(); }}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>Confirmar publicación</div>
            <p style={{ marginTop: 0 }}>
              Vas a publicar: <strong>{publishModal.product?.data?.nombre}</strong>
            </p>
            {publishModal.error && (
              <div style={{ ...btnStyle('danger'), display: 'inline-block', padding: '8px 12px', marginBottom: 12 }}>
                {publishModal.error}
              </div>
            )}
            {publishModal.ok && (
              <div style={{ ...btnStyle('ok'), display: 'inline-block', padding: '8px 12px', marginBottom: 12 }}>
                {publishModal.ok}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <SmallButton
                variant="publish"
                onClick={confirmPublish}
                disabled={publishModal.loading}
              >
                {publishModal.loading ? 'Publicando…' : 'Confirmar'}
              </SmallButton>
              <SmallButton
                variant="neutral"
                onClick={cancelPublish}
                disabled={publishModal.loading}
              >
                Cancelar
              </SmallButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScrapedProductsManager;
