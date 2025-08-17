// src/components/ManualProductCreator.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Form,
  Input,
  Select,
  Radio,
  Button,
  Divider,
  Space,
  Card,
  Typography,
  message,
  Tabs,
  Modal,
} from 'antd';
import {
  PlusOutlined,
  LinkOutlined,
  DeleteOutlined,
  FileImageOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;
const { Option } = Select;

const API_BASE = 'http://localhost:8000';

// ===== Paleta coherente con tu UI =====
const UI = {
  bgPage: '#eef2f9',
  cardBg: '#ffffff',
  cardText: '#1e293b',
  cardSubtle: '#475569',
  cardBorder: '#c7d2fe',
  // Botones pastel
  publish: { bg: '#9CD67A', text: '#0f2a12', hover: '#8CC96A', border: '#8BC34A' },
  neutral: { bg: '#e8eef7', text: '#0f172a', hover: '#dde7f5', border: '#c7d2fe' },
  edit:    { bg: '#2C3E66', text: '#d6e4ff', hover: '#24405f', border: '#003366' },
};

const btnStyle = (v) => ({
  background: UI[v].bg,
  color: UI[v].text,
  borderColor: UI[v].border,
  fontWeight: 600,
  borderRadius: 10,
  height: 40,
  boxShadow: '0 6px 18px rgba(17, 24, 39, 0.08)',
});

const tileSize = 120;

// === Tile cuadrado con "+" para agregar ===
function PlusTile({ label = 'Agregar', onClick, icon = <PlusOutlined /> }) {
  return (
    <div
      onClick={onClick}
      style={{
        width: tileSize,
        height: tileSize,
        borderRadius: 12,
        border: `1px dashed ${UI.cardBorder}`,
        background: '#f8fbff',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        color: '#1f2a44',
        boxShadow: '0 4px 12px rgba(2, 6, 23, 0.06)',
      }}
    >
      <div style={{ fontSize: 22 }}>{icon}</div>
      <div style={{ fontSize: 12, fontWeight: 600 }}>{label}</div>
    </div>
  );
}

// === Tarjeta de previa (imagen o video) ===
function PreviewTile({ type, src, onRemove }) {
  return (
    <div
      style={{
        width: tileSize,
        height: tileSize,
        borderRadius: 12,
        overflow: 'hidden',
        border: `1px solid ${UI.cardBorder}`,
        position: 'relative',
        background: '#fff',
      }}
    >
      {type === 'image' ? (
        <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <video src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} controls />
      )}
      <Button
        icon={<DeleteOutlined />}
        size="small"
        type="text"
        onClick={onRemove}
        style={{
          position: 'absolute',
          top: 4,
          right: 4,
          background: 'rgba(255,255,255,0.85)',
          borderRadius: 8,
          fontWeight: 700,
        }}
      />
    </div>
  );
}

export default function ManualProductCreator({ onCreated }) {
  const [form] = Form.useForm();

  // Categorías
  const [categories, setCategories] = useState([]);
  const [catMode, setCatMode] = useState('select'); // 'select' | 'name'
  const [loadingCats, setLoadingCats] = useState(false);

  // Media (URLs y archivos locales con previews)
  const fileInputImgRef = useRef(null);
  const fileInputVidRef = useRef(null);

  const [imagesUrls, setImagesUrls] = useState([]); // string[]
  const [videosUrls, setVideosUrls] = useState([]); // string[]

  const [imageFiles, setImageFiles] = useState([]); // File[]
  const [videoFiles, setVideoFiles] = useState([]); // File[]

  const [submitting, setSubmitting] = useState(false);
  const [urlModal, setUrlModal] = useState({ open: false, type: 'image' }); // 'image' | 'video'
  const [tempUrl, setTempUrl] = useState('');

  const cardStyle = useMemo(() => ({
    background: UI.cardBg,
    border: `1px solid ${UI.cardBorder}`,
    borderRadius: 14,
    boxShadow: '0 10px 30px rgba(2, 6, 23, 0.08)',
  }), []);

  // Cargar categorías (proveedor 'manual')
  const loadCategories = async () => {
    setLoadingCats(true);
    try {
      const res = await fetch(`${API_BASE}/api/manual/categories`);
      if (!res.ok) throw new Error('No se pudieron cargar categorías');
      const data = await res.json(); // [{id, name, url}]
      setCategories(data || []);
    } catch (e) {
      message.error(e.message || 'Error cargando categorías');
      setCategories([]);
    } finally {
      setLoadingCats(false);
    }
  };

  useEffect(() => { loadCategories(); }, []);

  // Agregar URL via modal
  const openUrlModal = (type) => {
    setTempUrl('');
    setUrlModal({ open: true, type });
  };
  const confirmUrlModal = () => {
    const url = (tempUrl || '').trim();
    if (!url) return;
    if (urlModal.type === 'image') setImagesUrls(prev => [...prev, url]);
    else setVideosUrls(prev => [...prev, url]);
    setTempUrl('');
    setUrlModal({ open: false, type: urlModal.type });
  };

  // Agregar archivos locales
  const onPickImages = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setImageFiles(prev => [...prev, ...files]);
    e.target.value = '';
  };
  const onPickVideos = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setVideoFiles(prev => [...prev, ...files]);
    e.target.value = '';
  };

  // Helpers de preview local
  const fileToURL = (file) => URL.createObjectURL(file);

  // Eliminar items
  const removeImageUrl = (url) => setImagesUrls(prev => prev.filter(u => u !== url));
  const removeVideoUrl = (url) => setVideosUrls(prev => prev.filter(u => u !== url));
  const removeImageFile = (idx) => setImageFiles(prev => prev.filter((_, i) => i !== idx));
  const removeVideoFile = (idx) => setVideoFiles(prev => prev.filter((_, i) => i !== idx));

  // Submit
  const onFinish = async (values) => {
    // Validación de categoría
    const hasId = values.category_id !== undefined && `${values.category_id}`.trim() !== '';
    const hasName = (values.category_name || '').trim() !== '';
    if (!hasId && !hasName) {
      message.error("Debes seleccionar una categoría o crear una nueva.");
      return;
    }

    // Construir payload para POST /api/manual/catalog
    const payload = {
      name: (values.name || '').trim(),
      sku: (values.sku || '').trim() || undefined,
      status: values.status || 'published',
      category_id: hasId ? Number(values.category_id) : undefined,
      category_name: hasName ? values.category_name.trim() : undefined,
      other_data: {
        descripcion: values.descripcion || '',
        images: imagesUrls, // URLs (los archivos se suben luego)
        videos: videosUrls,
      },
    };

    setSubmitting(true);
    try {
      // 1) Crear producto manual
      const res = await fetch(`${API_BASE}/api/manual/catalog`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'Error al crear producto');
      }
      const data = await res.json();

      // 2) Si hay archivos locales, subir a /api/manual/catalog/{id}/assets
      const allFiles = [...imageFiles, ...videoFiles];
      if (allFiles.length) {
        const fd = new FormData();
        for (const f of allFiles) fd.append('files', f);
        const up = await fetch(`${API_BASE}/api/manual/catalog/${data.id}/assets`, {
          method: 'POST',
          body: fd,
        });
        if (!up.ok) {
          const t = await up.text();
          message.warning(`Producto creado, pero algunos assets no se subieron: ${t || 'error'}`);
        }
      }

      message.success(`Producto creado: ${data.name} (SKU ${data.sku})`);
      onCreated?.(data);

      // Si se creó una categoría nueva por nombre, refrescamos el selector
      if (!hasId && hasName) loadCategories();

      // Reset
      form.resetFields();
      setCatMode('select');
      setImagesUrls([]);
      setVideosUrls([]);
      setImageFiles([]);
      setVideoFiles([]);
    } catch (e) {
      message.error(e.message || 'Error al crear producto');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: 24, background: UI.bgPage }}>
      <Card style={cardStyle} bodyStyle={{ padding: 20 }}>
        <Title level={3} style={{ color: UI.cardText, margin: 0, marginBottom: 4 }}>
          Crear producto manual
        </Title>
        <Text style={{ color: UI.cardSubtle }}>
          Carga productos con <em>provider="manual"</em>. Previsualiza imágenes y videos antes de publicar.
        </Text>

        <Divider style={{ borderTop: `1px solid ${UI.cardBorder}`, margin: '16px 0 20px' }} />

        <Form
          form={form}
          layout="vertical"
          initialValues={{ status: 'published' }}
          onFinish={onFinish}
          requiredMark={false}
        >
          <Form.Item
            name="name"
            label={<span style={{ color: UI.cardText }}>Nombre *</span>}
            rules={[{ required: true, message: 'El nombre es obligatorio' }]}
          >
            <Input placeholder="Nombre del producto" />
          </Form.Item>

          <Form.Item
            name="sku"
            label={<span style={{ color: UI.cardText }}>SKU (opcional)</span>}
            tooltip="Si lo dejas vacío, se generará automáticamente."
          >
            <Input placeholder="SKU-123" />
          </Form.Item>

          <Form.Item
            name="status"
            label={<span style={{ color: UI.cardText }}>Estado</span>}
          >
            <Select style={{ width: 220 }}>
              <Option value="published">Publicado</Option>
              <Option value="hidden">Oculto</Option>
            </Select>
          </Form.Item>

          <Divider style={{ borderTop: `1px solid ${UI.cardBorder}`, margin: '12px 0' }} />

          {/* Selección / creación de categoría */}
          <Form.Item label={<span style={{ color: UI.cardText }}>Categoría *</span>}>
            <Radio.Group
              value={catMode}
              onChange={(e) => setCatMode(e.target.value)}
              style={{ marginBottom: 8 }}
            >
              <Radio value="select">Seleccionar existente</Radio>
              <Radio value="name">Crear nueva</Radio>
            </Radio.Group>

            {catMode === 'select' ? (
              <Form.Item
                name="category_id"
                style={{ marginBottom: 0 }}
                rules={[
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const name = (getFieldValue('category_name') || '').trim();
                      if ((value !== undefined && `${value}`.trim() !== '') || name) return Promise.resolve();
                      return Promise.reject(new Error("Selecciona una categoría o crea una nueva"));
                    },
                  }),
                ]}
              >
                <Select
                  loading={loadingCats}
                  placeholder="Elige una categoría…"
                  showSearch
                  optionFilterProp="children"
                  dropdownStyle={{ borderRadius: 12 }}
                >
                  {categories.map(c => (
                    <Option key={c.id} value={c.id}>{c.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            ) : (
              <Form.Item
                name="category_name"
                style={{ marginBottom: 0 }}
                rules={[
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const id = getFieldValue('category_id');
                      const hasId = id !== undefined && `${id}`.trim() !== '';
                      if (hasId || (value && value.trim())) return Promise.resolve();
                      return Promise.reject(new Error("Ingresa el nombre de la nueva categoría"));
                    },
                  }),
                ]}
              >
                <Input placeholder="Ej: Lentes" />
              </Form.Item>
            )}
          </Form.Item>

          <Divider style={{ borderTop: `1px solid ${UI.cardBorder}`, margin: '12px 0' }} />

          {/* Media: imágenes / videos con tiles “+” y previews */}
          <Tabs
            items={[
              {
                key: 'images',
                label: <span><FileImageOutlined /> Imágenes</span>,
                children: (
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {/* Tiles agregar */}
                    <PlusTile label="Archivo" icon={<PlusOutlined />} onClick={() => fileInputImgRef.current?.click()} />
                    <PlusTile label="URL" icon={<LinkOutlined />} onClick={() => openUrlModal('image')} />
                    {/* Previews URLs */}
                    {imagesUrls.map((u) => (
                      <PreviewTile key={u} type="image" src={u} onRemove={() => removeImageUrl(u)} />
                    ))}
                    {/* Previews Files */}
                    {imageFiles.map((f, idx) => (
                      <PreviewTile key={idx} type="image" src={fileToURL(f)} onRemove={() => removeImageFile(idx)} />
                    ))}
                    {/* Hidden input */}
                    <input
                      ref={fileInputImgRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={onPickImages}
                    />
                  </div>
                ),
              },
              {
                key: 'videos',
                label: <span><VideoCameraOutlined /> Videos</span>,
                children: (
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <PlusTile label="Archivo" icon={<PlusOutlined />} onClick={() => fileInputVidRef.current?.click()} />
                    <PlusTile label="URL" icon={<LinkOutlined />} onClick={() => openUrlModal('video')} />
                    {/* Previews URLs */}
                    {videosUrls.map((u) => (
                      <PreviewTile key={u} type="video" src={u} onRemove={() => removeVideoUrl(u)} />
                    ))}
                    {/* Previews Files */}
                    {videoFiles.map((f, idx) => (
                      <PreviewTile key={idx} type="video" src={fileToURL(f)} onRemove={() => removeVideoFile(idx)} />
                    ))}
                    {/* Hidden input */}
                    <input
                      ref={fileInputVidRef}
                      type="file"
                      accept="video/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={onPickVideos}
                    />
                  </div>
                ),
              },
            ]}
          />

          <Divider style={{ borderTop: `1px solid ${UI.cardBorder}`, margin: '12px 0 16px' }} />

          <Form.Item
            name="descripcion"
            label={<span style={{ color: UI.cardText }}>Descripción</span>}
          >
            <Input.TextArea rows={4} placeholder="Descripción corta…" />
          </Form.Item>

          <Space>
            <Button
              htmlType="submit"
              loading={submitting}
              style={btnStyle('publish')}
              onMouseOver={(e)=>{ e.currentTarget.style.background = UI.publish.hover; }}
              onMouseOut ={(e)=>{ e.currentTarget.style.background = UI.publish.bg;   }}
            >
              Guardar producto
            </Button>
            <Button
              type="default"
              style={btnStyle('neutral')}
              onMouseOver={(e)=>{ e.currentTarget.style.background = UI.neutral.hover; }}
              onMouseOut ={(e)=>{ e.currentTarget.style.background = UI.neutral.bg;   }}
              onClick={() => {
                form.resetFields();
                setCatMode('select');
                setImagesUrls([]);
                setVideosUrls([]);
                setImageFiles([]);
                setVideoFiles([]);
              }}
            >
              Limpiar
            </Button>
          </Space>
        </Form>
      </Card>

      {/* Modal para ingresar URL de imagen/video */}
      <Modal
        open={urlModal.open}
        title={urlModal.type === 'image' ? 'Agregar URL de imagen' : 'Agregar URL de video'}
        onCancel={() => setUrlModal({ open: false, type: urlModal.type })}
        onOk={confirmUrlModal}
        okText="Agregar"
        cancelText="Cancelar"
        styles={{
          content: {
            background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.06))',
            border: '1px solid rgba(0,0,0,0.12)',
            boxShadow: '0 20px 60px rgba(2,6,23,0.35)',
            backdropFilter: 'blur(10px)',
            borderRadius: 16,
          },
          header: { background: 'rgba(15,17,21,0.35)' },
          body: { background: 'rgba(255,255,255,0.08)' },
          footer: { background: 'rgba(15,17,21,0.25)' },
        }}
      >
        <Input
          value={tempUrl}
          onChange={(e) => setTempUrl(e.target.value)}
          placeholder="https://…"
          prefix={<LinkOutlined />}
        />
      </Modal>
    </div>
  );
}
