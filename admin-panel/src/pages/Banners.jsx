// src/pages/Banners.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Table,
  Image,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Switch,
  Space,
  Tag,
  message,
  Tooltip,
  Upload,
  Radio,
} from "antd";
import {
  PlusOutlined,
  ReloadOutlined,
  DeleteOutlined,
  PictureOutlined,
} from "@ant-design/icons";

const API_BASE = "http://localhost:8000/api";
const API_HOST = API_BASE.replace(/\/api$/, "");
const BANNERS_UPLOAD_ENDPOINT = `${API_BASE}/banners/upload`;

/* =========================
   Hook genérico de confirmación
   ========================= */
function useConfirm() {
  const [cfg, setCfg] = useState(null);
  const resolverRef = useRef(null);

  const confirm = (options) =>
    new Promise((resolve) => {
      resolverRef.current = resolve;
      setCfg({
        open: true,
        title: options?.title ?? "Confirmar",
        content: options?.content ?? "¿Confirmás esta acción?",
        okText: options?.okText ?? "Aceptar",
        cancelText: options?.cancelText ?? "Cancelar",
        okDanger: !!options?.okDanger, // rojo
        width: options?.width ?? 420,
      });
    });

  const handleOk = () => {
    resolverRef.current?.(true);
    setCfg(null);
  };
  const handleCancel = () => {
    resolverRef.current?.(false);
    setCfg(null);
  };

  const ConfirmModal = (
    <Modal
      open={!!cfg?.open}
      title={cfg?.title}
      onOk={handleOk}
      onCancel={handleCancel}
      okText={cfg?.okText}
      cancelText={cfg?.cancelText}
      okButtonProps={{ danger: cfg?.okDanger }}
      width={cfg?.width}
      destroyOnClose
    >
      <div style={{ color: "#334155" }}>{cfg?.content}</div>
    </Modal>
  );

  return { confirm, ConfirmModal };
}

// ---------- helpers ----------
function getAssetUrl(p) {
  if (!p) return "";
  let s = String(p).replace(/\\/g, "/").trim();
  try { new URL(s); return s; } catch {}
  if (s.startsWith("product_assets/")) s = s.slice("product_assets/".length);
  if (s.startsWith("/assets/")) return `${API_HOST}${s}`;
  if (s.startsWith("assets/")) return `${API_HOST}/${s}`;
  return `${API_HOST}/assets/${s.replace(/^\/+/, "")}`;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---------- API ----------
async function apiList() {
  const res = await fetch(`${API_BASE}/banners`, { cache: "no-store" });
  if (!res.ok) throw new Error("No se pudo listar banners");
  return (await parseJsonSafe(res)) || [];
}

async function apiCreate(body) {
  const res = await fetch(`${API_BASE}/banners`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const j = await parseJsonSafe(res);
    throw new Error(j?.detail || "No se pudo crear el banner");
  }
  return (await parseJsonSafe(res)) || { ok: true };
}

async function apiUpdate(id, body) {
  const res = await fetch(`${API_BASE}/banners/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const j = await parseJsonSafe(res);
    throw new Error(j?.detail || "No se pudo actualizar el banner");
  }
  return (await parseJsonSafe(res)) || { ok: true };
}

async function apiDelete(id) {
  const res = await fetch(`${API_BASE}/banners/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const j = await parseJsonSafe(res);
    throw new Error(j?.detail || "No se pudo eliminar el banner");
  }
  if (res.status === 204) return { ok: true };
  const j = await parseJsonSafe(res);
  return j ?? { ok: true };
}

// ---------- Componente ----------
export default function Banners() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Crear
  const [openAdd, setOpenAdd] = useState(false);
  const [mode, setMode] = useState("upload"); // 'upload' | 'url'
  const [fileList, setFileList] = useState([]);
  const [form] = Form.useForm();
  const watchImageUrl = Form.useWatch("image_url", form);

  // Hook de confirmación
  const { confirm, ConfirmModal } = useConfirm();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const list = await apiList();
      setData(list || []);
    } catch (e) {
      message.error(e.message || "Error al cargar banners");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const resetModal = () => {
    setMode("upload");
    setFileList([]);
    form.resetFields();
  };

  // Crear banner
  const handleAdd = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true);
      const payload = {
        image_url: values.image_url.trim(),
        title: values.title?.trim() || null,
        link_url: values.link_url?.trim() || null,
        sort_order: values.sort_order ?? 0,
        is_active: values.is_active ?? true,
      };
      await apiCreate(payload);
      message.success("Banner creado");
      setOpenAdd(false);
      resetModal();
      await fetchAll();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e.message || "No se pudo crear el banner");
    }
  };

  // Eliminar (con popup propia)
  const handleDelete = async (record) => {
    const ok = await confirm({
      title: "Eliminar banner",
      content: (
        <div>
          ¿Seguro que querés eliminar este banner?
          <div style={{ marginTop: 12 }}>
            <Image
              src={getAssetUrl(record.image_url)}
              width={240}
              style={{ borderRadius: 8, border: "1px solid #eaeaea" }}
            />
          </div>
        </div>
      ),
      okText: "Eliminar",
      cancelText: "Cancelar",
      okDanger: true,
    });
    if (!ok) return;

    try {
      await apiDelete(record.id);
      message.success("Banner eliminado");
      await fetchAll();
    } catch (e) {
      message.error(e.message || "No se pudo eliminar");
    }
  };

  // Toggle activo
  const handleToggleActive = async (record, checked) => {
    try {
      const payload = {
        image_url: record.image_url,
        title: record.title || null,
        link_url: record.link_url || null,
        sort_order: record.sort_order ?? 0,
        is_active: !!checked,
      };
      await apiUpdate(record.id, payload);
      setData((prev) =>
        prev.map((b) => (b.id === record.id ? { ...b, is_active: checked ? 1 : 0 } : b))
      );
    } catch (e) {
      message.error(e.message || "No se pudo actualizar el estado");
    }
  };

  // Editar orden (inline)
  const handleUpdateOrder = async (record, newOrder) => {
    try {
      const payload = {
        image_url: record.image_url,
        title: record.title || null,
        link_url: record.link_url || null,
        sort_order: Number(newOrder) || 0,
        is_active: !!record.is_active,
      };
      await apiUpdate(record.id, payload);
      setData((prev) =>
        prev
          .map((b) => (b.id === record.id ? { ...b, sort_order: payload.sort_order } : b))
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      );
    } catch (e) {
      message.error(e.message || "No se pudo actualizar el orden");
    }
  };

  // Upload (asigna image_url en el form)
  const handleUpload = async ({ file, onSuccess, onError }) => {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(BANNERS_UPLOAD_ENDPOINT, { method: "POST", body: fd });
      if (!res.ok) {
        const j = await parseJsonSafe(res);
        throw new Error(j?.detail || "No se pudo subir la imagen");
      }
      const j = await parseJsonSafe(res); // { ok, url }
      if (!j?.url) throw new Error("Respuesta inválida del servidor (falta url)");
      form.setFieldsValue({ image_url: j.url });
      message.success("Imagen subida");
      onSuccess?.(j, file);
    } catch (err) {
      message.error(err.message || "Error de subida");
      onError?.(err);
    }
  };

  const columns = useMemo(
    () => [
      {
        title: "Preview",
        dataIndex: "image_url",
        key: "image_url",
        width: 260,
        render: (url) =>
          url ? (
            <Image
              src={getAssetUrl(url)}
              width={240}
              style={{ borderRadius: 8, border: "1px solid #eaeaea" }}
            />
          ) : (
            <Tag color="red">Sin imagen</Tag>
          ),
      },
      {
        title: "Título",
        dataIndex: "title",
        key: "title",
        render: (t) => t || <span style={{ color: "#999" }}>—</span>,
      },
      {
        title: "Link",
        dataIndex: "link_url",
        key: "link_url",
        render: (u) =>
          u ? (
            <a href={u} target="_blank" rel="noreferrer">
              {u}
            </a>
          ) : (
            <span style={{ color: "#999" }}>—</span>
          ),
      },
      {
        title: "Orden",
        dataIndex: "sort_order",
        key: "sort_order",
        width: 160,
        render: (v, record) => (
          <InputNumber
            min={-9999}
            max={9999}
            defaultValue={v ?? 0}
            onBlur={(e) => handleUpdateOrder(record, e.target.value)}
            onPressEnter={(e) => handleUpdateOrder(record, e.target.value)}
          />
        ),
      },
      {
        title: "Activo",
        dataIndex: "is_active",
        key: "is_active",
        width: 120,
        render: (v, record) => (
          <Switch checked={!!v} onChange={(checked) => handleToggleActive(record, checked)} />
        ),
      },
      {
        title: "Acciones",
        key: "actions",
        width: 140,
        render: (_, record) => (
          <Space>
            <Tooltip title="Eliminar">
              <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)} />
            </Tooltip>
          </Space>
        ),
      },
    ],
    [] // callbacks cierran sobre funciones ya definidas
  );

  const tableData = useMemo(
    () => [...data].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
    [data]
  );

  return (
    <div style={{ padding: 24 }}>
      {/* Inyectamos la modal de confirmación aquí */}
      {ConfirmModal}

      <div style={{ marginBottom: 16, display: "flex", gap: 12, alignItems: "center" }}>
        <Button icon={<ReloadOutlined />} onClick={fetchAll}>
          Refrescar
        </Button>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            resetModal();
            setOpenAdd(true);
          }}
        >
          Nuevo banner
        </Button>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 }}>
        <Table
          dataSource={tableData}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
        />
      </div>

      {/* Modal: crear */}
      <Modal
        open={openAdd}
        title="Nuevo banner"
        onCancel={() => setOpenAdd(false)}
        onOk={handleAdd}
        okText="Guardar"
        cancelText="Cancelar"
        destroyOnClose
      >
        <Form form={form} layout="vertical" initialValues={{ is_active: true, sort_order: 0 }}>
          {/* Selector de método */}
          <Form.Item label="Método">
            <Radio.Group
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setFileList([]);
                form.setFieldsValue({ image_url: e.target.value === "upload" ? undefined : "" });
              }}
            >
              <Radio.Button value="upload">Subir archivo</Radio.Button>
              <Radio.Button value="url">Pegar URL</Radio.Button>
            </Radio.Group>
          </Form.Item>

          {/* Campo canónico que almacena la URL final */}
          <Form.Item
            name="image_url"
            hidden
            rules={[
              {
                validator: (_, val) => {
                  if (mode === "upload") {
                    return val ? Promise.resolve() : Promise.reject(new Error("Subí una imagen"));
                  }
                  if (!val) return Promise.reject(new Error("Pegá una URL"));
                  try { new URL(val); return Promise.resolve(); }
                  catch { return Promise.reject(new Error("URL inválida")); }
                },
              },
            ]}
          >
            <Input />
          </Form.Item>

          {mode === "upload" && (
            <Form.Item label="Imagen (subir archivo)">
              <Upload
                listType="picture-card"
                accept="image/*"
                maxCount={1}
                fileList={fileList}
                customRequest={handleUpload}
                onChange={({ fileList: fl }) => setFileList(fl)}
                onRemove={() => form.setFieldsValue({ image_url: undefined })}
              >
                {fileList.length >= 1 ? null : (
                  <div>
                    <PlusOutlined />
                    <div style={{ marginTop: 8 }}>Subir</div>
                  </div>
                )}
              </Upload>

              {watchImageUrl ? (
                <div style={{ marginTop: 8 }}>
                  <Image
                    src={getAssetUrl(watchImageUrl)}
                    width="100%"
                    style={{ borderRadius: 8, border: "1px solid #eaeaea" }}
                  />
                </div>
              ) : null}
            </Form.Item>
          )}

          {mode === "url" && (
            <Form.Item label="URL de imagen" tooltip="Pegá una URL absoluta (https://...)" required>
              <Input
                prefix={<PictureOutlined />}
                placeholder="https://..."
                onChange={(e) => form.setFieldsValue({ image_url: e.target.value })}
              />
            </Form.Item>
          )}

          <Form.Item name="title" label="Título (opcional)">
            <Input placeholder="Texto superpuesto/descripcion del banner" />
          </Form.Item>

          <Form.Item name="link_url" label="Link al hacer click (opcional)">
            <Input placeholder="https://tu-tienda.com/categoria/..." />
          </Form.Item>

          <Form.Item name="sort_order" label="Orden">
            <InputNumber min={-9999} max={9999} style={{ width: 160 }} />
          </Form.Item>

          <Form.Item name="is_active" label="Activo" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
