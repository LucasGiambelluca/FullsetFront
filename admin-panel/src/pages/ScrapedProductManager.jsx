// src/components/ScrapedProductsManager.jsx
import React, { useState, useEffect, useMemo } from 'react';

const AVAILABLE_SITES = [
  { label: 'El Patrón', value: 'elpatron' },
  { label: 'Touche',   value: 'touche' },
];

// Ajusta esta URL si tu FastAPI corre en otro host/puerto
const API_BASE = 'http://localhost:8000';

// ===== Paleta y helpers de estilo (alineado al resto del front) =====
const UI = {
  bgPage: '#eef2f9',
  cardBg: '#ffffff',
  cardText: '#1e293b',
  cardSubtle: '#475569',
  cardBorder: '#c7d2fe',
  rowAlt: '#f6f8ff',
  rowHover: '#ecf3ff',

  // Botones pastel/espaciales
  publish: { bg: '#9CD67A', text: '#0f2a12', hover: '#8CC96A', border: '#8BC34A' }, // verde manzana
  edit:    { bg: '#2C3E66', text: '#d6e4ff', hover: '#24405f', border: '#003366' }, // azul marino
  neutral: { bg: '#e8eef7', text: '#0f172a', hover: '#dde7f5', border: '#c7d2fe' }, // gris-azulado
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
});

const SmallButton = ({ variant='neutral', style={}, ...props }) => (
  <button
    {...props}
    style={{ ...btnStyle(variant), ...style }}
    onMouseOver={(e)=>{ e.currentTarget.style.background = UI[variant].hover; }}
    onMouseOut ={(e)=>{ e.currentTarget.style.background = UI[variant].bg;   }}
  />
);

// ====================================================================

const ScrapedProductsManager = () => {
  const [site, setSite] = useState(AVAILABLE_SITES[0].value);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState({ open: false, product: null, mode: 'view' });
  const [editData, setEditData] = useState({});

  useEffect(() => {
    loadProducts();
    setModal({ open: false, product: null, mode: 'view' });
    setEditData({});
  }, [site]);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/${site}/scraped-products`);
      if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setProducts(data);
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

  const publish = async scrapeId => {
    if (!window.confirm('¿Confirmas que quieres publicar este producto?')) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/${site}/catalog/publish/${scrapeId}`,
        { method: 'POST' }
      );
      if (!res.ok) throw new Error();
      alert('Publicado con éxito');
      loadProducts();
    } catch {
      alert('Error al publicar');
    }
  };

  // Convierte ruta local Windows a URL absoluta en el backend
  const getAssetUrl = (localPath) => {
    let p = localPath.replace(/\\/g, '/');
    if (p.startsWith('product_assets/')) p = p.slice('product_assets/'.length);
    return `${API_BASE}/assets/${p}`;
  };

  // ===== estilos memorizados (evitar re-renders costosos) =====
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
    tableWrap: {
      overflowX: 'auto',
      borderRadius: 12,
      border: `1px solid ${UI.cardBorder}`,
    },
    th: { background: '#e6eeff', color: '#1f2a44', fontWeight: 700, border: `1px solid ${UI.cardBorder}`, padding: 10, textAlign: 'left', whiteSpace: 'nowrap' },
    td: { border: `1px solid ${UI.cardBorder}`, padding: 10, verticalAlign: 'top' },
    trAlt: { background: UI.rowAlt },
    trHover: { background: UI.rowHover },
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
    input: {
      width: '100%', marginBottom: 10, padding: '8px 10px',
      borderRadius: 10, border: `1px solid ${UI.cardBorder}`
    },
    textarea: {
      width: '100%', padding: 10, borderRadius: 10,
      border: `1px solid ${UI.cardBorder}`
    }
  }), []);

  return (
    <div style={styles.wrapper}>
      {/* estilos locales de filas hover/alternas */}
      <style>
        {`
          .spm-table tbody tr:nth-child(odd) { background: ${UI.rowAlt}; }
          .spm-table tbody tr:hover { background: ${UI.rowHover}; }
          .spm-table a { color: #1f3b85; }
        `}
      </style>

      <div style={styles.card}>
        <h2 style={{ marginTop: 0, marginBottom: 8 }}>Gestión de Productos Scrapeados</h2>

        {/* Selector de sitio y acciones */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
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
        </div>

        {/* Estado de carga o error */}
        {loading && <p style={{ color: UI.cardSubtle }}>Cargando productos de <strong>{site}</strong>…</p>}
        {error && <p style={{ color: '#b91c1c' }}>Error: {error}</p>}

        {/* Tabla de productos */}
        {!loading && !error && (
          products.length === 0 ? (
            <p style={{ color: UI.cardSubtle }}>
              No hay productos scrapeados para <strong>{site}</strong>.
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
                  {products.map((p, idx) => (
                    <tr key={p.id}>
                      <td style={styles.td}>{p.id}</td>
                      <td style={styles.td}>{p.sku}</td>
                      <td style={styles.td}>{p.category}</td>
                      <td style={styles.td}>{p.data.nombre}</td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <SmallButton variant="neutral" onClick={() => openModal(p, 'view')}>Ver</SmallButton>
                          <SmallButton variant="edit" onClick={() => openModal(p, 'edit')}>Editar</SmallButton>
                          <SmallButton variant="publish" onClick={() => publish(p.id)}>Publicar</SmallButton>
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

      {/* Modal de vista / edición — efecto glass */}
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
                <p><strong>Categoría:</strong> {modal.product.category}</p>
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
    </div>
  );
};

export default ScrapedProductsManager;
