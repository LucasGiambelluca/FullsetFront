// src/components/Header.jsx
import { useMemo, useState } from 'react';
import Logo from '../assets/fs9.png'; // <- import correcto

import { Link } from 'react-router-dom';
import {
  Dropdown, Button, Input, Space, Grid, Drawer, Tag, Divider
} from 'antd';
import {
  DownOutlined, SearchOutlined, ShoppingCartOutlined, UserOutlined,
  MenuOutlined
} from '@ant-design/icons';

const { useBreakpoint } = Grid;

export default function Header({ categories = [], q, setQ }) {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const categoryItems = useMemo(
    () =>
      categories
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({
          key: `${c.provider}-${c.id}`,
          label: (
            <Link to={`/categoria/${c.provider}/${c.id}`}>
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
            <Input
              placeholder="Buscar"
              allowClear
              value={q}
              onChange={(e) => setQ?.(e.target.value)}
              prefix={<SearchOutlined />}
              style={{ maxWidth: 360, borderRadius: 999 }}
            />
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

        {/* LOGO centrado */}
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid #eee',
            padding: 0,
            lineHeight: 'normal',
          }}
        >
          <div
            style={{
              width: '80%',
              maxWidth: 1400,
              margin: '0 auto',
              height: 110,
              padding: '10px 0',
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
            }}
          >
            <div />
            <Link to="/" style={{ display: 'block' }}>
              <img
                src={Logo}                 
                alt="Marca"
                style={{
                  height: 90,
                  width: 'auto',           /* auto para respetar proporción */
                  maxWidth: '70vw',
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
              padding: '8px 0',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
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
            height: 52,
            display: 'grid',
            gridTemplateColumns: '40px 1fr 80px',
            alignItems: 'center',
            padding: '0 8px',
          }}
        >
          <button
            aria-label="Menú"
            style={btnIcon}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuOutlined />
          </button>

          <div style={{ textAlign: 'center' }}>
            <img src={Logo} alt="Marca" style={{ height: 24, width: 'auto', objectFit: 'contain' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              aria-label="Buscar"
              style={btnIcon}
              onClick={() => setShowSearch((v) => !v)}
            >
              <SearchOutlined />
            </button>
            <button aria-label="Carrito" style={btnIcon}>
              <ShoppingCartOutlined />
            </button>
          </div>
        </div>

        {showSearch && (
          <div style={{ padding: '8px 10px', background: '#f7f8fb', borderTop: '1px solid #eee' }}>
            <Input
              placeholder="Buscar"
              allowClear
              value={q}
              onChange={(e) => setQ?.(e.target.value)}
              prefix={<SearchOutlined />}
              style={{ borderRadius: 999 }}
            />
          </div>
        )}
      </div>

      {/* Drawer navegación */}
      <Drawer
        title={(
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src={Logo} alt="Marca" style={{ height: 22 }} />
            <span style={{ fontWeight: 700 }}>Menú</span>
          </div>
        )}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        width={320}
        bodyStyle={{ paddingTop: 8 }}
      >
        <Input
          placeholder="Buscar productos…"
          allowClear
          value={q}
          onChange={(e) => setQ?.(e.target.value)}
          prefix={<SearchOutlined />}
          style={{ borderRadius: 999, marginBottom: 12 }}
        />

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
                key={`${c.provider}-${c.id}`}
                to={`/categoria/${c.provider}/${c.id}`}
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
  width: 36,
  height: 36,
  borderRadius: 10,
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
