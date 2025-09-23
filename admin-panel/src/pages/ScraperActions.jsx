// src/components/ScraperFrontend.jsx
import React, { useState, useEffect } from 'react';
import {
  Button,
  Select,
  Typography,
  List,
  Space,
  Tag,
  message,
  Divider,
  Spin,
  Collapse,
} from 'antd';
import {
  DownloadOutlined,
  ReloadOutlined,
  FolderOpenOutlined,
  CheckCircleTwoTone,
  CloseCircleTwoTone,
} from '@ant-design/icons';

import { API_BASE, SITES } from '../config';
const { Title, Text } = Typography;
const { Panel } = Collapse;

// ======= Paleta UI (coherente con AdminLayout/CatalogManager) =======
const UI = {
  bgPage: '#eef2f9',
  cardBg: '#ffffff',
  cardText: '#1e293b',
  cardSubtle: '#475569',
  cardBorder: '#c7d2fe',
  tableRowAlt: '#f6f8ff',
  tableHover: '#ecf3ff',

  // Botones (pastel/espaciales)
  publish: { bg: '#9CD67A', text: '#0f2a12', hover: '#8CC96A', border: '#8BC34A' }, // verde manzana
  edit:    { bg: '#2C3E66', text: '#d6e4ff', hover: '#24405f', border: '#003366' }, // azul marino
  neutral: { bg: '#e8eef7', text: '#0f172a', hover: '#dde7f5', border: '#c7d2fe' }, // gris-azulado
};

const btnStyle = (variant) => ({
  background: UI[variant].bg,
  color: UI[variant].text,
  borderColor: UI[variant].border,
  fontWeight: 700,
  borderRadius: 10,
  boxShadow: '0 6px 18px rgba(17, 24, 39, 0.10)',
  transition: 'all .15s ease',
});

// ================================================================

const ScraperFrontend = () => {
  const apiBase = API_BASE;
  const siteOptions = SITES.map(v => ({
    value: v,
    label: v === 'elpatron' ? 'El Patrón' : v === 'touche' ? 'Touché' : v === 'relojesjean' ? 'Relojes Jean' : v.charAt(0).toUpperCase() + v.slice(1)
  }));
  const [site, setSite] = useState(siteOptions[0]?.value || 'elpatron');
  const [categories, setCategories] = useState([]);
  const [loadingCats, setLoadingCats] = useState(false);
  const [downloading, setDownloading] = useState({});

  // Limpiar categorías al cambiar de sitio
  useEffect(() => {
    setCategories([]);
  }, [site]);

  const handleScrapeAll = async () => {
    try {
      const res = await fetch(`${apiBase}/${site}/scrape`, { method: 'POST' });
      const data = await res.json();
      message.success(`Scrape completo: ${data.count} productos`);
    } catch (err) {
      message.error('Error al scrapear: ' + err.message);
    }
  };

  const handleLoadCategories = async () => {
    setLoadingCats(true);
    try {
      const res = await fetch(`${apiBase}/${site}/categories/refresh`, {
        method: 'POST'
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      const cats = await res.json(); // [{ id, name, url }, ...]
      const sortedCats = cats
        .map(cat => ({
          id:        cat.id,
          nombre:    cat.name,
          url:       cat.url,
          productos: [],
          status:    null,
        }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre));

      setCategories(sortedCats);
    } catch (err) {
      message.error('Error al cargar categorías: ' + err.message);
      setCategories([]);
    } finally {
      setLoadingCats(false);
    }
  };

  const handleDownloadAssets = async catName => {
    const encodedCat = encodeURIComponent(catName);
    setDownloading(prev => ({ ...prev, [catName]: true }));

    try {
      // Generar assets en backend
      await fetch(`${apiBase}/${site}/assets/${encodedCat}`, { method: 'POST' });

      // Leer assets descargados
      const res = await fetch(`${apiBase}/${site}/assets/${encodedCat}`);
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      const data = await res.json(); // { productos: [...] }

      setCategories(prev =>
        prev.map(cat =>
          cat.nombre === catName
            ? { ...cat, productos: data.productos, status: 'ok' }
            : cat
        )
      );
    } catch (err) {
      setCategories(prev =>
        prev.map(cat =>
          cat.nombre === catName
            ? { ...cat, status: 'error', productos: [], errorMessage: err.message }
            : cat
        )
      );
    } finally {
      setDownloading(prev => ({ ...prev, [catName]: false }));
    }
  };

  return (
    <div style={{ padding: 24 }}>
      {/* estilos locales para Collapse/List */}
      <style>
        {`
          .sf-card {
            background: ${UI.cardBg};
            color: ${UI.cardText};
            border: 1px solid ${UI.cardBorder};
            border-radius: 14px;
            box-shadow: 0 10px 30px rgba(2, 6, 23, 0.08);
            padding: 20px;
          }
          .sf-collapse .ant-collapse-item {
            border: 1px solid ${UI.cardBorder};
            border-radius: 12px;
            overflow: hidden;
            margin-bottom: 10px;
            background: #fff;
          }
          .sf-collapse .ant-collapse-header {
            background: ${UI.tableRowAlt};
            font-weight: 600;
            color: ${UI.cardText};
          }
          .sf-collapse .ant-collapse-content {
            background: #fff;
          }
          .sf-list .ant-list-item {
            border-color: ${UI.cardBorder};
          }
          .sf-list .ant-list-item:hover {
            background: ${UI.tableHover};
          }
          .sf-divider {
            border-top: 1px solid ${UI.cardBorder};
            opacity: .9;
          }
        `}
      </style>

      <div className="sf-card">
        <Title level={3} style={{ color: UI.cardText, marginTop: 0, marginBottom: 8 }}>
          🧹 Scrapper Web – Sistema de Automatización de Carga de Artículos
        </Title>
        <Text style={{ color: UI.cardSubtle }}>
          Ejecuta scraping, organiza categorías y descarga assets por categoría.
        </Text>

        <Divider className="sf-divider" />

        <Space style={{ marginBottom: 16 }} wrap>
          <Text strong style={{ color: UI.cardText }}>Seleccione sitio:</Text>
          <Select value={site} onChange={setSite} style={{ width: 220 }} options={siteOptions} />

          <Button
            type="default"
            icon={<ReloadOutlined />}
            onClick={handleScrapeAll}
            style={btnStyle('publish')}
            onMouseOver={(e)=>{ e.currentTarget.style.background = UI.publish.hover; }}
            onMouseOut={(e)=>{ e.currentTarget.style.background = UI.publish.bg; }}
          >
            🧹 Scrapear todo
          </Button>

          <Button
            type="default"
            icon={<FolderOpenOutlined />}
            onClick={handleLoadCategories}
            style={btnStyle('edit')}
            onMouseOver={(e)=>{ e.currentTarget.style.background = UI.edit.hover; }}
            onMouseOut={(e)=>{ e.currentTarget.style.background = UI.edit.bg; }}
          >
            📂 Cargar categorías
          </Button>
        </Space>

        {loadingCats ? (
          <Spin tip="Cargando categorías..." />
        ) : (
          <Collapse accordion className="sf-collapse">
            {categories.map(cat => (
              <Panel
                key={cat.id}
                header={
                  <Space size="middle">
                    <Text strong style={{ color: UI.cardText }}>{cat.nombre}</Text>
                    {cat.productos.length > 0 && (
                      <Tag color="#d6e4ff" style={{ color: '#1f2a44', borderColor: UI.cardBorder }}>
                        {cat.productos.length} productos
                      </Tag>
                    )}
                    {cat.status === 'ok' && (
                      <CheckCircleTwoTone twoToneColor="#52c41a" />
                    )}
                    {cat.status === 'error' && (
                      <CloseCircleTwoTone twoToneColor="#ff4d4f" />
                    )}
                  </Space>
                }
                extra={
                  <Button
                    size="small"
                    icon={<DownloadOutlined />}
                    loading={downloading[cat.nombre]}
                    style={btnStyle('neutral')}
                    onMouseOver={(e)=>{ e.currentTarget.style.background = UI.neutral.hover; }}
                    onMouseOut={(e)=>{ e.currentTarget.style.background = UI.neutral.bg; }}
                    onClick={e => {
                      e.stopPropagation();
                      handleDownloadAssets(cat.nombre);
                    }}
                  >
                    Descargar assets
                  </Button>
                }
              >
                {cat.productos.length > 0 ? (
                  <List
                    className="sf-list"
                    dataSource={cat.productos}
                    bordered
                    size="small"
                    renderItem={prod => (
                      <List.Item>
                        <Space direction="vertical" size={2}>
                          <Text strong style={{ color: UI.cardText }}>{prod.producto}</Text>
                          <ul style={{ marginLeft: 20 }}>
                            {prod.archivos.map((url, i) => (
                              <li key={i}>
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {url.split('/').pop()}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </Space>
                      </List.Item>
                    )}
                  />
                ) : (
                  <Text type="secondary" style={{ color: UI.cardSubtle }}>
                    No hay assets cargados aún.
                  </Text>
                )}
              </Panel>
            ))}
          </Collapse>
        )}
      </div>
    </div>
  );
};

export default ScraperFrontend;
