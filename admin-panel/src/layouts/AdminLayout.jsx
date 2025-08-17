// src/layouts/AdminLayout.jsx
import React, { useState, useMemo, useRef, useEffect } from 'react'
import { Layout, Menu, Avatar, Button } from 'antd'
import {
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  FieldTimeOutlined,
  WalletOutlined,
  AppstoreOutlined,
  WechatOutlined,
  LogoutOutlined,
  PictureOutlined
} from '@ant-design/icons'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import fs6 from '../assets/fs6.png'

const { Sider, Header, Content } = Layout
const SIDEBAR_WIDTH = 240
const SIDEBAR_COLLAPSED_WIDTH = 80

// Paleta
const COLORS = {
  // Sidebar y header
  spaceStart: '#0f1115',
  spaceEnd: '#1a1e24',
  stroke: 'rgba(255,255,255,0.08)',
  textSoft: '#d6e4ff',
  textMute: '#a9b8d4',
  headerGlass: 'rgba(20,24,31,0.65)',
  // Área de contenido (alto contraste)
  pageBg: '#eef2f9',          // fondo general muy claro
  cardBg: '#ffffff',          // tarjeta blanca
  cardText: '#1e293b',        // texto principal
  cardSubtle: '#475569',      // texto secundario
  cardBorder: '#c7d2fe',      // azul suave para bordes
  // Acciones
  logout: '#FF7A18',
}

// ========== Header con estrellas sutiles ==========
function StarsHeader({ density = 0.06, maxStars = 80 }) {
  const ref = useRef(null)
  const anim = useRef(null)
  const stars = useRef([])

  const build = (w, h) => {
    const count = Math.min(maxStars, Math.max(25, Math.floor((w * 64) / 10000 * density)))
    stars.current = Array.from({ length: count }).map(() => {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = Math.random() * 1.2 + 0.4
      const base = Math.random() * 0.25 + 0.2
      const spd = Math.random() * 0.015 + 0.006
      const phase = Math.random() * Math.PI * 2
      return { x, y, r, base, spd, phase }
    })
  }

  const fit = () => {
    const c = ref.current
    if (!c || !c.parentElement) return
    c.width = c.parentElement.clientWidth
    c.height = c.parentElement.clientHeight
    build(c.width, c.height)
  }

  useEffect(() => {
    fit()
    const onResize = () => fit()
    window.addEventListener('resize', onResize)

    const tick = () => {
      const c = ref.current
      if (!c) return
      const ctx = c.getContext('2d')
      const { width: w, height: h } = c

      // fondo del header (degradado espacial sutil)
      const g = ctx.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, COLORS.spaceStart)
      g.addColorStop(1, COLORS.spaceEnd)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      // estrellas (muy sutiles)
      for (const s of stars.current) {
        s.phase += s.spd
        const tw = (Math.sin(s.phase) + 1) * 0.5 // 0..1
        const a = s.base * (0.5 + tw * 0.5)
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r * 1.8, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.08)'
        ctx.fill()

        ctx.globalAlpha = Math.min(1, a + 0.1)
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
      }
      ctx.globalAlpha = 1

      anim.current = requestAnimationFrame(tick)
    }

    anim.current = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('resize', onResize)
      if (anim.current) cancelAnimationFrame(anim.current)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        opacity: 0.9,
      }}
    />
  )
}

// Estilos para ítems del menú
const itemStyle = (key, activeKey) => ({
  margin: '8px 12px',
  borderRadius: 8,
  backgroundColor: activeKey === key ? 'rgba(255,255,255,0.07)' : 'transparent',
  borderLeft: activeKey === key ? `3px solid ${COLORS.textSoft}` : '3px solid transparent',
})

// Items del menú
const menuItems = (activeKey) => ([
  {
    key: 'catalogopublico',
    icon: <FieldTimeOutlined />,
    label: <Link to="/admin/catalogopublico">Catalogo Publico</Link>,
    style: itemStyle('catalogopublico', activeKey),
  },
  {
    key: 'banners',
    icon: <PictureOutlined />,
    label: <Link to="/admin/banners">Banners</Link>,
    style: itemStyle('banners', activeKey),
  },
  {
    key: 'categorias',
    icon: <AppstoreOutlined />,
    label: <Link to="/admin/scraper">Productos Scrapeados</Link>,
    style: itemStyle('categorias', activeKey),
  },
  {
    key: 'scraperactions',
    icon: <WalletOutlined />,
    label: <Link to="/admin/scraperactions">Scraper De Productors</Link>,
    style: itemStyle('scraperactions', activeKey),
  },
  {
    key: 'cargarproductos',
    icon: <AppstoreOutlined />,
    label: <Link to="/admin/cargarproductos">Cargar Productos Manualmente</Link>,
    style: itemStyle('cargarproductos', activeKey),
  },
  { type: 'divider' },
  {
    type: 'group',
    label: (
      <span style={{ color: COLORS.textMute, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>
        Bot Whatsapp
      </span>
    ),
    children: [
      {
        key: 'bot-whatsapp',
        icon: <WechatOutlined />,
        label: <Link to="/admin/bot-whatsapp">Bot Whatsapp</Link>,
        style: itemStyle('bot-whatsapp', activeKey),
      },
    ],
  },
])

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeKey = pathname.split('/')[2] || 'relojes'

  const toggle = () => setCollapsed(!collapsed)
  const logout = () => {
    localStorage.removeItem('token')
    navigate('/login', { replace: true })
  }

  // Fondo de sidebar
  const sidebarBg = useMemo(
    () => `linear-gradient(180deg, ${COLORS.spaceStart}, ${COLORS.spaceEnd})`,
    []
  )

  // >>> cálculo de ancho para evitar superposición
  const currentSidebarWidth = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH

  return (
    <>
      {/* Sidebar fija */}
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={SIDEBAR_WIDTH}
        collapsedWidth={SIDEBAR_COLLAPSED_WIDTH}
        style={{
          position: 'fixed',
          top: 0, left: 0, bottom: 0,
          background: sidebarBg,
          overflow: 'auto',
          boxShadow: '2px 0 24px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.04)',
        }}
      >
        <div style={{ padding: 16, textAlign: 'center' }}>
          <Avatar
            src={fs6}
            size={collapsed ? 48 : 96}
            style={{ border: '2px solid rgba(255,255,255,0.35)' }}
          />
          {!collapsed && (
            <div style={{ color: COLORS.textMute, fontSize: 12, marginTop: 8, letterSpacing: 0.5 }}>
              Full Set Panel
            </div>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[activeKey]}
          style={{ background: 'transparent', borderRight: 0, color: COLORS.textSoft }}
          items={menuItems(activeKey)}
        />

        <div style={{ padding: 16, marginTop: 'auto' }}>
          <Button
            icon={<LogoutOutlined />}
            block
            onClick={logout}
            style={{
              height: 40,
              fontWeight: 600,
              color: '#111',
              background: COLORS.logout,
              borderColor: COLORS.logout,
              boxShadow: '0 6px 20px rgba(255,122,24,0.35)',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#FF8A3D'
              e.currentTarget.style.borderColor = '#FF8A3D'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = COLORS.logout
              e.currentTarget.style.borderColor = COLORS.logout
            }}
          >
            {!collapsed && 'Logout'}
          </Button>
        </div>
      </Sider>

      {/* Layout principal empujado por margin-left y minWidth dinámico */}
      <Layout
        style={{
          marginLeft: currentSidebarWidth,
          transition: 'margin-left .2s',
          minHeight: '100vh',
          background: COLORS.pageBg,
          color: COLORS.cardText,
        }}
      >
        <Header
          style={{
            position: 'relative',
            height: 64,
            background: COLORS.headerGlass,
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            backdropFilter: 'blur(6px)',
            borderBottom: `1px solid ${COLORS.stroke}`,
            color: COLORS.textSoft,
            overflow: 'hidden',
          }}
        >
          {/* Estrellas sutiles en el header */}
          <StarsHeader />
          {React.createElement(
            collapsed ? MenuUnfoldOutlined : MenuFoldOutlined,
            { style: { color: COLORS.textSoft, fontSize: 18, zIndex: 1 }, onClick: toggle }
          )}
        </Header>

        <Content
          style={{
            padding: 24,
            background: 'transparent',
            minHeight: '100%',
            minWidth: `calc(100vw - ${currentSidebarWidth}px)`, // <<< clave para que no se meta bajo el Sider
            overflow: 'auto',
          }}
        >
          <div
            style={{
              background: COLORS.cardBg,
              borderRadius: 14,
              padding: 24,
              minHeight: '100%',
              border: `1px solid ${COLORS.cardBorder}`,
              boxShadow: '0 10px 30px rgba(2, 6, 23, 0.08)',
              color: COLORS.cardText,
            }}
          >
            {/* Sug: si usas AntD Table, agrega scroll x/y según columnas para evitar overflows */}
            <Outlet />
          </div>
        </Content>
      </Layout>
    </>
  )
}
