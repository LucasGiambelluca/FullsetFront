// src/components/CatalogManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Upload,
  Image,
  message,
  Select,
  Spin,
  Space,
  Tag,
  Segmented,
  InputNumber,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';

const { TextArea, Search } = Input;

const API_BASE = 'https://fullset.store/api';
const API_HOST = API_BASE.replace(/\/api$/, '');

const AVAILABLE_SITES = [
  { label: 'El Patrón', value: 'elpatron' },
  { label: 'Touche', value: 'touche' },
  { label: 'Manual', value: 'manual' },
];

// ======= Paleta UI =======
const UI = {
  bgPage: '#eef2f9',
  cardBg: '#ffffff',
  cardText: '#1e293b',
  cardSubtle: '#475569',
  cardBorder: '#c7d2fe',
  tableHeaderBg: '#e6eeff',
  tableHeaderText: '#1f2a44',
  tableRowAlt: '#f6f8ff',
  tableHover: '#ecf3ff',
  publish: { bg: '#9CD67A', text: '#0f2a12', hover: '#8CC96A', border: '#8BC34A' },
  edit: { bg: '#2C3E66', text: '#d6e4ff', hover: '#24405f', border: '#003366' },
  remove: { bg: '#F07A74', text: '#2a0f10', hover: '#E76A63', border: '#E53935' },
  neutral: { bg: '#e8eef7', text: '#0f172a', hover: '#dde7f5', border: '#c7d2fe' },
};

const btnStyle = (variant) => ({
  background: UI[variant].bg,
  color: UI[variant].text,
  borderColor: UI[variant].border,
  fontWeight: 600,
  boxShadow: '0 6px 18px rgba(17, 24, 39, 0.08)',
});

const statusTag = (st) =>
  st === 'published' ? <Tag color="green">published</Tag> : <Tag color="red">hidden</Tag>;

const CatalogManager = () => {
  const [site, setSite] = useState(AVAILABLE_SITES[0].value);
  const [statusFilter, setStatusFilter] = useState('published'); // 'published' | 'hidden' | 'all'
  const [searchText, setSearchText] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modal, contextHolder] = Modal.useModal();
  const [modalVisible, setModalVisible] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [mutatingId, setMutatingId] = useState(null); // para PATCH/DELETE/stock loaders

  const [form] = Form.useForm();
  const [previewFiles, setPreviewFiles] = useState([]);

  // ====== NUEVO: borradores de stock por fila ======
  const [stockDrafts, setStockDrafts] = useState({});
  const initStockDrafts = (list) =>
    setStockDrafts(Object.fromEntries((list || []).map(p => [p.id, Number(p.stock ?? 0)])));

  // ===========================
  // Helpers assets
  // ===========================
  const getAssetUrl = (localPath) => {
    let p = (localPath || '').replace(/\\/g, '/').trim();
    try { new URL(p); return p; } catch (_) {}
    if (p.startsWith('product_assets/')) p = p.slice('product_assets/'.length);
    if (p.startsWith('/assets/')) return `${API_HOST}${p}`;
    if (p.startsWith('assets/')) return `${API_HOST}/${p}`;
    return `${API_HOST}/assets/${p.replace(/^\/+/, '')}`;
  };

  const toAssetsPath = (p) => {
    if (!p) return '';
    let s = String(p).replace(/\\/g, '/').trim();
    try { const u = new URL(s); s = u.pathname; } catch (_) {}
    if (s.startsWith('/assets/')) return s;
    if (s.startsWith('assets/')) return `/${s}`;
    if (s.startsWith('product_assets/')) return `/assets/${s.slice('product_assets/'.length)}`;
    return s.startsWith('/') ? s : `/assets/${s}`;
  };

  // ===========================
  // Data
  // ===========================
  const fetchByStatus = async (st) => {
    const url = `${API_BASE}/${site}/catalog?status=${encodeURIComponent(st)}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      let msg = `Error al cargar catálogo (${st})`;
      try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {}
      throw new Error(msg);
    }
    const data = await res.json();
    // Normalizamos stock: si no viene, lo dejamos en 0
    return (data || []).map(p => ({ ...p, stock: Number(p.stock ?? 0) }));
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      if (statusFilter === 'all') {
        const [pub, hid] = await Promise.all([fetchByStatus('published'), fetchByStatus('hidden')]);
        const merged = [...pub, ...hid].sort((a, b) => (a.updated_at || 0) < (b.updated_at || 0) ? 1 : -1);
        setProducts(merged);
        initStockDrafts(merged);               // <-- init drafts
        return merged;
      }
      const data = await fetchByStatus(statusFilter);
      setProducts(data);
      initStockDrafts(data);                    // <-- init drafts
      return data;
    } catch (e) {
      message.error(e.message || 'Error al cargar catálogo');
      setProducts([]);
      setStockDrafts({});                       // <-- reset drafts
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setModalVisible(false);
    setCurrentProduct(null);
    setPreviewFiles([]);
    fetchProducts().then((d) => console.log('[catalog]', site, statusFilter, d?.length));
  }, [site, statusFilter]);

  // ===========================
  // Cambiar estado
  // ===========================
  const updateStatus = async (record, newStatus) => {
    try {
      setMutatingId(record.id);
      const res = await fetch(`${API_BASE}/${site}/catalog/${record.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        let msg = 'No se pudo cambiar el estado';
        try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {}
        throw new Error(msg);
      }
      message.success(`Estado actualizado a ${newStatus}`);
      await fetchProducts();
      if (currentProduct?.id === record.id) {
        setCurrentProduct((p) => (p ? { ...p, status: newStatus } : p));
      }
    } catch (e) {
      message.error(e.message || 'Error al cambiar estado');
    } finally {
      setMutatingId(null);
    }
  };

  // ===========================
  // NUEVO: Aplicar actualización de stock (delta)
  // ===========================
  const applyStockUpdate = async (record) => {
    const current = Number(record.stock ?? 0);
    const draft = Number(stockDrafts[record.id] ?? current);
    const delta = draft - current;

    if (Number.isNaN(draft)) {
      message.warning('El valor de stock no es válido');
      return;
    }
    if (delta === 0) {
      message.info('No hay cambios de stock');
      return;
    }

    setMutatingId(record.id);
    try {
      const res = await fetch(`${API_BASE}/${site}/catalog/${record.id}/stock/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ delta, clamp_min_zero: true }),
      });
      if (!res.ok) {
        let msg = 'No se pudo actualizar el stock';
        try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {}
        throw new Error(msg);
      }

      const out = await res.json(); // { ok, id, provider, stock }
      const data = await fetchProducts();
      const updated = data.find(p => p.id === record.id);
      if (updated) {
        setStockDrafts(prev => ({ ...prev, [record.id]: Number(updated.stock ?? 0) }));
      }
      message.success(`Stock actualizado a ${out.stock}`);
    } catch (e) {
      message.error(e.message || 'Error al actualizar stock');
    } finally {
      setMutatingId(null);
    }
  };

  // ===========================
  // Edición (datos básicos y media)
  // ===========================
  const openEditModal = (product) => {
    setCurrentProduct(product);
    form.setFieldsValue({
      name: product.name,
      descripcion: product.data?.descripcion || '',
    });
    setPreviewFiles([]);
    setModalVisible(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const res = await fetch(`${API_BASE}/${site}/catalog/${currentProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          name: values.name,
          // conservamos stock actual del producto en PUT para no pisarlo
          stock: Number(currentProduct?.stock ?? 0),
          other_data: {
            ...currentProduct.data,
            descripcion: values.descripcion,
          },
        }),
      });
      if (!res.ok) {
        let msg = 'Error al guardar cambios';
        try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {}
        throw new Error(msg);
      }
      message.success('Producto actualizado');
      setModalVisible(false);
      await fetchProducts();
    } catch (e) {
      message.error(e.message || 'Error al guardar cambios');
    }
  };

  // ===========================
  // Media: subir
  // ===========================
  const handlePreviewAndUpload = async (file) => {
    const url = URL.createObjectURL(file);
    setPreviewFiles((prev) => [...prev, { uid: file.uid, url, type: file.type }]);

    const endpoint = `${API_BASE}/${site}/catalog/${currentProduct.id}/assets`;
    const fd = new FormData();
    fd.append('files', file);
    try {
      const res = await fetch(endpoint, { method: 'POST', body: fd, cache: 'no-store' });
      if (!res.ok) {
        let msg = 'Error al subir media';
        try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {}
        throw new Error(msg);
      }
      message.success('Media subida');
      const all = await fetchProducts();
      const updated = all.find((p) => p.id === currentProduct.id);
      setCurrentProduct(updated);
    } catch (e) {
      message.error(e.message || 'Error al subir media');
    } finally {
      setPreviewFiles([]);
    }
    return false;
  };

  // ===========================
  // Media: eliminar
  // ===========================
  const handleDeleteMedia = async (mediaPath) => {
    const assetsPath = toAssetsPath(mediaPath);
    try {
      const url = `${API_BASE}/${site}/catalog/${currentProduct.id}/images?image_path=${encodeURIComponent(assetsPath)}`;
      const res = await fetch(url, { method: 'DELETE', cache: 'no-store' });
      if (!res.ok) {
        let msg = 'Error al eliminar media';
        try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {
          const txt = await res.text(); if (txt) msg = txt;
        }
        throw new Error(msg);
      }
      message.success('Media eliminada');
      const all = await fetchProducts();
      const updated = all.find((p) => p.id === currentProduct.id);
      setCurrentProduct(updated);
    } catch (e) {
      message.error(e.message || 'Error al eliminar media');
    }
  };

  // ===========================
  // Filtro por texto (cliente)
  // ===========================
  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const name = (p.name || '').toLowerCase();
      const sku = (p.sku || '').toLowerCase();
      return name.includes(q) || sku.includes(q);
    });
  }, [products, searchText]);

  // ===========================
  // Columnas (incluye STOCK con botón Actualizar)
  // ===========================
  const columns = [
    { title: 'SKU', dataIndex: 'sku', key: 'sku', width: 220 },
    { title: 'Nombre', dataIndex: 'name', key: 'name' },

    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      width: 260,
      render: (value, record) => {
        const isMutating = mutatingId === record.id;
        const draftValue = stockDrafts[record.id] ?? Number(value ?? 0);

        return (
          <Space>
            <InputNumber
              min={0}
              style={{ width: 120 }}
              value={draftValue}
              onChange={(val) =>
                setStockDrafts(prev => ({ ...prev, [record.id]: Number(val ?? 0) }))
              }
              controls
              status={Number(draftValue) === 0 ? 'warning' : undefined}
              disabled={isMutating}
            />
            <Button
              icon={<ReloadOutlined />}
              loading={isMutating}
              style={btnStyle('edit')}
              onMouseOver={(e) => { e.currentTarget.style.background = UI.edit.hover; }}
              onMouseOut={(e) => { e.currentTarget.style.background = UI.edit.bg; }}
              onClick={() => applyStockUpdate(record)}
            >
              Actualizar
            </Button>
          </Space>
        );
      },
    },

    {
      title: 'Estado',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (st) => statusTag(st),
    },

    {
      title: 'Acciones',
      key: 'actions',
      width: 420,
      render: (_, record) => {
        const isPublished = record.status === 'published';
        const isMutating = mutatingId === record.id;
        return (
          <Space wrap>
            <Button
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
              style={btnStyle('edit')}
              loading={isMutating && !isPublished}
              onMouseOver={(e) => { e.currentTarget.style.background = UI.edit.hover; }}
              onMouseOut={(e) => { e.currentTarget.style.background = UI.edit.bg; }}
            >
              Editar
            </Button>

            <Button
              disabled={isPublished}
              loading={isMutating && !isPublished}
              style={btnStyle('publish')}
              onMouseOver={(e) => { e.currentTarget.style.background = UI.publish.hover; }}
              onMouseOut={(e) => { e.currentTarget.style.background = UI.publish.bg; }}
              onClick={() => updateStatus(record, 'published')}
            >
              Publicar
            </Button>

            <Button
              icon={<DeleteOutlined />}
              disabled={!isPublished}
              loading={isMutating && isPublished}
              style={btnStyle('remove')}
              onMouseOver={(e) => { e.currentTarget.style.background = UI.remove.hover; }}
              onMouseOut={(e) => { e.currentTarget.style.background = UI.remove.bg; }}
              onClick={() => updateStatus(record, 'hidden')}
            >
              Ocultar
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ padding: 24, background: UI.bgPage, borderRadius: 12 }}>
      {contextHolder}

      <style>
        {`
          .catalog-table .ant-table-wrapper {
            background: ${UI.cardBg};
            color: ${UI.cardText};
            border: 1px solid ${UI.cardBorder};
            border-radius: 12px;
          }
          .catalog-table .ant-table { background: transparent; }
          .catalog-table .ant-table-container { overflow: auto; border-radius: 12px; }
          .catalog-table .ant-table-thead > tr > th {
            background: ${UI.tableHeaderBg} !important;
            color: ${UI.tableHeaderText};
            font-weight: 700;
          }
          .catalog-table .ant-table-tbody > tr:nth-child(odd) > td { background: ${UI.tableRowAlt}; }
          .catalog-table .ant-table-tbody > tr:hover > td { background: ${UI.tableHover} !important; }
          .catalog-table .ant-table-tbody > tr > td,
          .catalog-table .ant-table-thead > tr > th { border-color: ${UI.cardBorder}; }
        `}
      </style>

      <h2 style={{ color: UI.cardText, marginBottom: 8 }}>Gestión de Catálogo</h2>

      <Space style={{ marginBottom: 16 }} wrap>
        <Select value={site} onChange={setSite} style={{ width: 220 }} options={AVAILABLE_SITES} />

        <Segmented
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'Publicados', value: 'published' },
            { label: 'Ocultos', value: 'hidden' },
            { label: 'Todos', value: 'all' },
          ]}
        />

        <Search
          placeholder="Buscar por nombre o SKU…"
          allowClear
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onSearch={(v) => setSearchText(v)}
          style={{ width: 320 }}
        />

        <Button
          icon={<ReloadOutlined />}
          onClick={fetchProducts}
          style={btnStyle('neutral')}
          onMouseOver={(e) => { e.currentTarget.style.background = UI.neutral.hover; }}
          onMouseOut={(e) => { e.currentTarget.style.background = UI.neutral.bg; }}
        >
          Refrescar
        </Button>
      </Space>

      {loading ? (
        <Spin />
      ) : (
        <Table
          className="catalog-table"
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          size="middle"
          bordered
          tableLayout="fixed"
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 20, showSizeChanger: true }}
        />
      )}

      <Modal
        open={modalVisible}
        title={<span style={{ color: '#dbe7ff' }}>Editar Producto: {currentProduct?.name}</span>}
        onCancel={() => setModalVisible(false)}
        onOk={handleSave}
        width={860}
        styles={{
          mask: { backgroundColor: 'rgba(15,17,21,0.55)', backdropFilter: 'blur(2px)' },
          content: {
            background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.06))',
            border: '1px solid rgba(255,255,255,0.25)',
            boxShadow: '0 20px 60px rgba(2,6,23,0.35)',
            backdropFilter: 'blur(10px)',
            borderRadius: 16,
            overflow: 'hidden',
          },
          header: { background: 'rgba(15,17,21,0.35)', borderBottom: '1px solid rgba(255,255,255,0.12)' },
          body: { background: 'rgba(255,255,255,0.08)' },
          footer: { background: 'rgba(15,17,21,0.25)', borderTop: '1px solid rgba(255,255,255,0.12)' },
        }}
        okText="Guardar"
        cancelText="Cancelar"
        okButtonProps={{
          style: btnStyle('edit'),
          onMouseOver: (e) => { e.currentTarget.style.background = UI.edit.hover; },
          onMouseOut: (e) => { e.currentTarget.style.background = UI.edit.bg; },
        }}
        cancelButtonProps={{
          style: btnStyle('neutral'),
          onMouseOver: (e) => { e.currentTarget.style.background = UI.neutral.hover; },
          onMouseOut: (e) => { e.currentTarget.style.background = UI.neutral.bg; },
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label={<span style={{ color: UI.cardText }}>Nombre</span>}
            rules={[{ required: true, message: 'El nombre es requerido' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="descripcion" label={<span style={{ color: UI.cardText }}>Descripción</span>}>
            <TextArea rows={4} />
          </Form.Item>

          <Form.Item label={<span style={{ color: UI.cardText }}>Medios (imágenes y videos)</span>}>
            <Space wrap>
              {currentProduct?.data?.images?.map((src) => (
                <div key={src} style={{ position: 'relative' }}>
                  <Image src={getAssetUrl(src)} width={100} style={{ border: `1px solid ${UI.cardBorder}`, borderRadius: 8 }} />
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    style={{ position: 'absolute', top: 0, right: 0, color: '#6b1111', background: 'rgba(255,255,255,0.8)', borderRadius: 8 }}
                    onClick={() => handleDeleteMedia(src)}
                    title="Eliminar"
                  />
                </div>
              ))}

              {currentProduct?.data?.videos?.map((src) => (
                <div key={src} style={{ position: 'relative' }}>
                  <video src={getAssetUrl(src)} width={140} controls style={{ border: `1px solid ${UI.cardBorder}`, borderRadius: 8 }} />
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    style={{ position: 'absolute', top: 0, right: 0, color: '#6b1111', background: 'rgba(255,255,255,0.8)', borderRadius: 8 }}
                    onClick={() => handleDeleteMedia(src)}
                    title="Eliminar"
                  />
                </div>
              ))}

              {previewFiles.map((item) =>
                item.type?.startsWith('video') ? (
                  <video key={item.uid} src={item.url} width={140} controls style={{ border: '1px solid #FF7A18', borderRadius: 8 }} />
                ) : (
                  <Image key={item.uid} src={item.url} width={100} style={{ border: '1px solid #FF7A18', borderRadius: 8 }} />
                )
              )}

              <Upload accept="image/*,video/*" beforeUpload={handlePreviewAndUpload} showUploadList={false}>
                <Button
                  icon={<PlusOutlined />}
                  style={btnStyle('neutral')}
                  onMouseOver={(e) => { e.currentTarget.style.background = UI.neutral.hover; }}
                  onMouseOut={(e) => { e.currentTarget.style.background = UI.neutral.bg; }}
                >
                  Agregar media
                </Button>
              </Upload>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CatalogManager;
