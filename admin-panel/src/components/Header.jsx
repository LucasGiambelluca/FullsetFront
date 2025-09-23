// src/components/Header.jsx
import { useMemo, useState, useEffect, useCallback } from 'react';
import Logo from '../assets/fs11.png';

import { Link, useNavigate } from 'react-router-dom';
import {
  Dropdown, Button, Input, Space, Grid, Drawer, Tag, Divider, AutoComplete
} from 'antd';
import {
  DownOutlined, SearchOutlined, ShoppingCartOutlined, UserOutlined,
  MenuOutlined
} from '@ant-design/icons';
import { API_BASE } from '../config';

const { useBreakpoint } = Grid;

/* --- helpers de búsqueda (adaptado al shape del backend) --- */
const normalize = (s = '') => s
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .toLowerCase()
  .trim();

const matchesProduct = (product, q) => {
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return false;
  const haystack = normalize([
    product?.name,
    product?.sku,
    product?.category_name || product?.category,
  ].filter(Boolean).join(' '));
  return terms.every(t => haystack.includes(t));
};

/* --- tamaños fluidos del logo --- */
const LOGO_DESKTOP_H = 'clamp(110px, 12vw, 160px)';
const LOGO_MOBILE_TOP_H = 'clamp(28px, 8vw, 40px)';
const LOGO_MOBILE_HERO_H = 'clamp(72px, 22vw, 120px)';

export default function Header({ categories = [], q, setQ }) {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();

  /* --- carga de productos dentro del Header --- */
  useEffect(() => {
    fetch(`${API_BASE}/products?status=published`)
      .then(res => res.json())
      .then(data => setProducts(Array.isArray(data) ? data : []))
      .catch(err => {
        console.error('Error cargando productos:', err);
        setProducts([]);
      });
  }, []);

  /* --- navegación de búsqueda --- */
  const goSearch = useCallback(() => {
    const term = (q ?? '').trim();
    if (!term) {
      navigate('/');
      return;
    }
    navigate(`/buscar/${encodeURIComponent(term)}`);
    setDrawerOpen(false);
    setShowSearch(false);
  }, [q, navigate]);

  const onSelectSuggestion = useCallback((value, option) => {
    const id = option?.value;
    if (id) {
      navigate(`/producto/${id}`);
      setDrawerOpen(false);
      setShowSearch(false);
    }
  }, [navigate]);

  /* --- opciones para AutoComplete (máx 8) --- */
  const options = useMemo(() => {
    if (!q || !products?.length) return [];
    return products
      .filter(p => matchesProduct(p, q))
      .slice(0, 8)
      .map(p => ({
        value: String(p.id),
        label: (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <strong style={{ lineHeight: 1.1 }}>{p.name}</strong>
            <span style={{ fontSize: 12, color: '#666' }}>
              {p.sku ? `${p.sku} • ` : ''}{p.category_name || p.category || ''}
            </span>
          </div>
        ),
        raw: p,
      }));
  }, [q, products]);

  const categoryItems = useMemo(
    () =>
      categories
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({
          key: `${c.id}`,
          label: (
            <Link to={`/categoria/${c.id}`}>
              {c.name} ({c.count})
            </Link>
          ),
        })),
    [categories]
  );

  /* ---------- DESKTOP ---------- */
  if (!isMobile) {
    return (
      <>
        {/* TOP (buscador) */}
        <div
          style={{
            background: 'rgba(236,244,255,0.9)',
            borderBottom: '1px solid rgba(152,176,235,0.45)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              width: '80%',
              maxWidth: 1400,
              margin: '0 auto',
              padding: '10px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <AutoComplete
                style={{ width: 420 }}
                options={options}
                onSelect={onSelectSuggestion}
                value={q}
                onChange={(v) => setQ?.(v ?? '')}
                popupMatchSelectWidth={420} // corregido
              >
                <Input
                  placeholder="Buscar"
                  allowClear
                  onPressEnter={goSearch}
                  prefix={<SearchOutlined />}
                  style={{ borderRadius: 999 }}
                />
              </AutoComplete>

              <Button type="primary" onClick={goSearch} icon={<SearchOutlined />}>
                Buscar
              </Button>
            </div>

            <Space size="middle" style={{ color: '#1a2233' }}>
              <a href="#" style={{ color: 'inherit' }}>
                <UserOutlined /> Crear cuenta
              </a>
              <a href="#" style={{ color: 'inherit' }}>
                Iniciar sesión
              </a>
              <ShoppingCartOutlined style={{ fontSize: 18 }} />
            </Space>
          </div>
        </div>

        {/* LOGO centrado y grande */}
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid #eee',
            lineHeight: 'normal',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 1400,
              margin: '0 auto',
              padding: '12px 0 10px',
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
            }}
          >
            <div />
            <Link to="/" style={{ display: 'block' }} aria-label="Ir al inicio">
              <img
                src={Logo}
                alt="FULL SET"
                style={{
                  height: LOGO_DESKTOP_H,
                  width: 'auto',
                  maxWidth: '80vw',
                  objectFit: 'contain',
                  display: 'block',
                  margin: '0 auto',
                }}
              />
            </Link>
            <div />
          </div>
        </div>

        {/* NAV BAR negra */}
        <div style={{ background: '#0C0C0C' }}>
          <div
            style={{
              width: '80%',
              maxWidth: 1400,
              margin: '0 auto',
              padding: '10px 0',
              display: 'flex',
              alignItems: 'center',
              gap: 28,
              justifyContent: 'center',
            }}
          >
            <Link
              to="/"
              style={{
                color: '#fff',
                textDecoration: 'none',
                fontWeight: 700,
                letterSpacing: 0.4,
              }}
            >
              INICIO
            </Link>
            <Dropdown menu={{ items: categoryItems }} trigger={['hover']} placement="bottom">
              <Button type="text" style={{ color: '#fff', fontWeight: 700, letterSpacing: 0.4 }}>
                PRODUCTOS <DownOutlined style={{ fontSize: 12, marginLeft: 6 }} />
              </Button>
            </Dropdown>
            <a
              href="/contact"
              style={{ color: '#fff', textDecoration: 'none', fontWeight: 700, letterSpacing: 0.4 }}
            >
              CONTACTO
            </a>
          </div>
        </div>
      </>
    );
  }

  /* ---------- MOBILE ---------- */
  return (
    <>
      {/* Topbar móvil */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: '#fff',
          borderBottom: '1px solid #eee',
        }}
      >
        <div
          style={{
            height: 64,
            display: 'grid',
            gridTemplateColumns: '48px 1fr 96px',
            alignItems: 'center',
            padding: '0 8px',
            gap: 4,
          }}
        >
          <button
            aria-label="Menú"
            style={btnIcon}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuOutlined style={{ fontSize: 20 }} />
          </button>

          <div style={{ textAlign: 'center' }}>
            {/* logo pequeño en topbar */}
            <img
              src={Logo}
              alt="FULL SET"
              style={{ height: LOGO_MOBILE_TOP_H, width: 'auto', objectFit: 'contain' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              aria-label="Buscar"
              style={btnIcon}
              onClick={() => setShowSearch((v) => !v)}
            >
              <SearchOutlined style={{ fontSize: 18 }} />
            </button>
            <button aria-label="Carrito" style={btnIcon}>
              <ShoppingCartOutlined style={{ fontSize: 18 }} />
            </button>
          </div>
        </div>

        {showSearch && (
          <div style={{ padding: '8px 10px', background: '#f7f8fb', borderTop: '1px solid #eee' }}>
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <div style={{ flex: 1 }}>
                <AutoComplete
                  style={{ width: '100%' }}
                  options={options}
                  onSelect={onSelectSuggestion}
                  value={q}
                  onChange={(v) => setQ?.(v ?? '')}
                  popupMatchSelectWidth // corregido
                >
                  <Input
                    placeholder="Buscar"
                    allowClear
                    onPressEnter={goSearch}
                    prefix={<SearchOutlined />}
                    style={{ borderRadius: 999 }}
                  />
                </AutoComplete>
              </div>
              <Button onClick={goSearch} icon={<SearchOutlined />}>Buscar</Button>
            </div>
          </div>
        )}
      </div>

      {/* --- HERO de logo grande --- */}
      <div
        style={{
          background: '#fff',
          borderBottom: '1px solid #eee',
          display: 'grid',
          placeItems: 'center',
          padding: '8px 0 6px',
        }}
      >
        <Link to="/" aria-label="Ir al inicio">
          <img
            src={Logo}
            alt="FULL SET"
            style={{
              height: LOGO_MOBILE_HERO_H,
              width: 'auto',
              objectFit: 'contain',
              display: 'block',
              margin: '0 auto',
              maxWidth: '90vw',
            }}
          />
        </Link>
      </div>

      {/* Drawer navegación */}
      <Drawer
        title={(
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src={Logo} alt="FULL SET" style={{ height: 22 }} />
            <span style={{ fontWeight: 700 }}>Menú</span>
          </div>
        )}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        width={320}
        styles={{ body: { paddingTop: 8 } }} // corregido
      >
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <AutoComplete
              style={{ width: '100%' }}
              options={options}
              onSelect={onSelectSuggestion}
              value={q}
              onChange={(v) => setQ?.(v ?? '')}
              popupMatchSelectWidth // corregido
            >
              <Input
                placeholder="Buscar productos…"
                allowClear
                onPressEnter={goSearch}
                prefix={<SearchOutlined />}
                style={{ borderRadius: 999 }}
              />
            </AutoComplete>
          </div>
          <Button onClick={goSearch} icon={<SearchOutlined />}>Buscar</Button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
          <Link to="/" onClick={() => setDrawerOpen(false)} style={linkItem}>
            INICIO
          </Link>
          <a href="/contact" onClick={() => setDrawerOpen(false)} style={linkItem}>
            CONTACTO
          </a>
          <a href="#" style={linkItem}>
            <UserOutlined />&nbsp; Mi cuenta
          </a>
        </div>

        <Divider style={{ margin: '8px 0 12px' }}>Categorías</Divider>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {categories
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((c) => (
              <Link
                key={c.id}
                to={`/categoria/${c.id}`}
                onClick={() => setDrawerOpen(false)}
              >
                <Tag
                  style={{
                    margin: 0,
                    padding: '6px 10px',
                    borderRadius: 999,
                    fontWeight: 600,
                    letterSpacing: 0.2,
                    color: '#111',
                  }}
                >
                  {c.name} ({c.count})
                </Tag>
              </Link>
            ))}
        </div>
      </Drawer>
    </>
  );
}

/* --- estilos helpers --- */
const btnIcon = {
  position: 'relative',
  width: 40,
  height: 40,
  borderRadius: 12,
  border: '1px solid #eee',
  display: 'grid',
  placeItems: 'center',
  background: '#fff',
};

const linkItem = {
  fontWeight: 700,
  letterSpacing: 0.4,
  color: '#111',
};
