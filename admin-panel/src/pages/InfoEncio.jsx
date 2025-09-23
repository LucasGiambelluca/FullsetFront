// src/pages/InfoEnvio.jsx
import { Row, Col, Typography, Divider, Alert, Button } from "antd";
import BannerCarousel from "../components/BannerCarrousel";
import { WhatsAppOutlined } from "@ant-design/icons";

const { Title, Paragraph, Text } = Typography;

export default function InfoEnvio() {
  const container = { width: "80%", maxWidth: 1400, margin: "0 auto" };

  // bloques de contenido
  const Plazos = () => (
    <>
      <Title level={4} style={{ marginTop: 0 }}>Plazos orientativos</Title>
      <ul style={{ marginTop: 8 }}>
        <li>
          <Text strong>Bahía Blanca y alrededores:</Text> 24 – 48 h hábiles.
        </li>
        <li>
          <Text strong>Provincia de Buenos Aires:</Text> 48 – 72 h hábiles.
        </li>
        <li>
          <Text strong>Resto del país (interior):</Text> 3 – 6 días hábiles.
        </li>
      </ul>
      <Paragraph type="secondary" style={{ marginTop: 8 }}>
        Los tiempos se cuentan desde el <Text strong>despacho</Text> y pueden variar por fechas
        especiales o condiciones de la logística. Te enviamos el <Text code>tracking</Text> apenas sale.
      </Paragraph>
    </>
  );

  const ComoEnviamos = () => (
    <>
      <Title level={4}>¿Cómo realizamos los envíos?</Title>
      <ol style={{ marginTop: 8 }}>
        <li>
          <Text strong>Preparación:</Text> verificamos estado, accesorios y embalamos a prueba de golpes.
        </li>
        <li>
          <Text strong>Despacho:</Text> gestionamos etiqueta y retiro o entrega en sucursal de{" "}
          <Text strong>Andreani</Text> o <Text strong>Correo Argentino</Text>.
        </li>
        <li>
          <Text strong>Seguimiento:</Text> te compartimos el número de guía y te asistimos por WhatsApp.
        </li>
      </ol>

      <Divider style={{ margin: "14px 0" }} />

      <Title level={5}>Opciones</Title>
      <ul>
        <li><Text strong>Envío a domicilio</Text> (Andreani / Correo Argentino)</li>
        <li><Text strong>Retiro por sucursal</Text> de la empresa logística</li>
        <li><Text strong>Retiro en persona</Text> en nuestro punto: Brown 1067, Bahía Blanca</li>
      </ul>

      <div style={{ marginTop: 12 }}>
        <Button
          type="primary"
          icon={<WhatsAppOutlined />}
          href="https://wa.me/5492914717200?text=Hola%20Full%20Set,%20tengo%20una%20consulta%20por%20env%C3%ADos"
          target="_blank"
          rel="noopener noreferrer"
          style={{ background: "#0C0C0C" }}
        >
          Consultar por WhatsApp
        </Button>
      </div>
    </>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#ffffff' }}>
      {/* Banner full width con fade ya definido en el componente */}
      <BannerCarousel fullWidth aspectRatio="21/9" />

      {/* Contenido principal */}
      <div style={{ ...container, padding: "24px 0 40px" }}>
        <Title level={3} style={{ textAlign: "center", marginBottom: 10, letterSpacing: 0.3 }}>
          Envíos a todo el país
        </Title>
        <Paragraph style={{ textAlign: "center", marginBottom: 18 }}>
          Trabajamos con <Text strong>Andreani</Text> y <Text strong>Correo Argentino</Text> para que tu compra
          llegue rápido y segura.
        </Paragraph>

        <Alert
          type="info"
          showIcon
          message="Nota"
          description="Los plazos son estimados según promedios habituales de Andreani/Correo Argentino y pueden variar por
          distancia, clima o alta demanda. Para fechas exactas, consultá con tu CP."
          style={{ margin: "0 auto 18px", maxWidth: 900 }}
        />

        <Row gutter={[24, 24]}>
          {/* Columna izquierda: info */}
          <Col xs={24} md={14} style={{ display: "grid", gap: 8 }}>
            <Plazos />
            <Divider style={{ margin: "14px 0" }} />
            <ComoEnviamos />
          </Col>

          {/* Columna derecha: mapa */}
          <Col xs={24} md={10}>
            <Title level={4} style={{ marginTop: 0 }}>Punto de retiro / atención</Title>
            <Paragraph style={{ marginBottom: 8 }}>
              <Text strong>Dirección:</Text> Brown 1067, Bahía Blanca, Buenos Aires, Argentina.
            </Paragraph>
            <div
              style={{
                borderRadius: 12,
                overflow: "hidden",
                boxShadow: "0 8px 24px rgba(16,24,40,0.08)",
                border: "1px solid #eef1f6",
              }}
            >
              <iframe
                title="Mapa Full Set"
                src={`https://www.google.com/maps?q=${encodeURIComponent(
                  "Brown 1067, Bahía Blanca"
                )}&output=embed`}
                width="100%"
                height="360"
                style={{ border: 0, display: "block" }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </Col>
        </Row>
      </div>
    </div>
  );
}
