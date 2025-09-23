import { useEffect, useRef, useState } from "react";
import { Form, Input, Button, Typography, message, Card } from "antd";
import Logo from "../assets/fs6.png";

import { API_BASE } from "../config";

const { Title, Paragraph } = Typography;

// API base centralizado

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const runningRef = useRef(true);

  // ====== Fondo espacial ======
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const setCanvasSize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rectW = window.innerWidth;
      const rectH = window.innerHeight;
      canvas.style.width = rectW + 'px';
      canvas.style.height = rectH + 'px';
      canvas.width = Math.floor(rectW * dpr);
      canvas.height = Math.floor(rectH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      W = rectW;
      H = rectH;
    };

    let W = 0, H = 0;
    setCanvasSize();

    const makeStars = (count, speedFactor = 1) => {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.6 + 0.3,
          tw: Math.random() * 0.02 + 0.005,
          phase: Math.random() * Math.PI * 2,
          drift: (Math.random() - 0.5) * 0.08 * speedFactor,
        });
      }
      return arr;
    };
    const layerA = makeStars(Math.min(350, Math.floor((W * H) / 9000)), 0.6);
    const layerB = makeStars(Math.min(250, Math.floor((W * H) / 14000)), 1.0);

    let t = 0;

    const draw = () => {
      if (!runningRef.current) return;
      ctx.fillStyle = "#05060d";
      ctx.fillRect(0, 0, W, H);

      const vignette = ctx.createRadialGradient(W * 0.5, H * 0.55, H * 0.1, W * 0.5, H * 0.55, H * 0.9);
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);

      const sunX = W * 0.5;
      const sunY = H * 0.2;
      const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * 0.5);
      glow.addColorStop(0, "rgba(255,200,120,0.65)");
      glow.addColorStop(0.25, "rgba(255,150,60,0.28)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, H * 0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(t * 0.02);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        const grd = ctx.createLinearGradient(0, 0, 0, H * 0.28);
        grd.addColorStop(0, "rgba(255,220,160,0.22)");
        grd.addColorStop(1, "rgba(255,220,160,0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.lineTo(2, H * 0.28);
        ctx.lineTo(-2, H * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.globalCompositeOperation = "source-over";

      const drawLayer = (arr) => {
        for (const s of arr) {
          s.phase += s.tw;
          const a = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(s.phase));
          s.x += s.drift;
          if (s.x < 0) s.x = W;
          if (s.x > W) s.x = 0;

          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${a})`;
          ctx.fill();
        }
      };
      drawLayer(layerA);
      drawLayer(layerB);

      t += 1;
      rafRef.current = requestAnimationFrame(draw);
    };

    const onResize = () => { setCanvasSize(); };
    const onVisibility = () => {
      // Siempre reanudar en cualquier cambio de visibilidad
      runningRef.current = true;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(draw);
    };

    window.addEventListener("resize", onResize);
    document.addEventListener('visibilitychange', onVisibility);
    draw();
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // ====== Submit ======
  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        let msg = "No se pudo enviar el mensaje";
        try { const j = await res.json(); if (j?.detail) msg = j.detail; } catch {}
        throw new Error(msg);
      }
      message.success("¡Mensaje enviado! Te responderemos a la brevedad.");
      form.resetFields();
    } catch (e) {
      message.error(e.message || "Error al enviar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: 'transparent', color: '#fff', fontFamily: 'Montserrat, sans-serif' }}>
      {/* Fondo espacial */}
      <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: 'none' }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{
          width: '100%',
          minHeight: 'calc(100vh - 120px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 16px',
        }}>
          <div style={{ width: "90%", maxWidth: 880 }}>
            {/* Logo grande */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
              <img
                src={Logo}
                alt="Full Set"
                style={{
                  height: 110,
                  objectFit: "contain",
                  filter: "drop-shadow(0 6px 24px rgba(255,200,120,.18))",
                }}
              />
            </div>

            {/* Card vidrio centrada */}
            <Card
              styles={{
                body: {
                  padding: 28,
                  background: "linear-gradient(180deg, rgba(255,255,255,0.12), rgba(255,255,255,0.06))",
                  border: "1px solid rgba(255,255,255,0.22)",
                  borderRadius: 16,
                  backdropFilter: "blur(10px)",
                  boxShadow: "0 30px 80px rgba(0,0,0,.55)",
                },
              }}
            >
              <Title level={3} style={{ color: "#000", marginTop: 0, marginBottom: 6 }}>
                Contacto
              </Title>
              <Paragraph style={{ color: "#000", marginBottom: 18, fontSize: 20, fontWeight: 600 }}>
                ¿Tenés una consulta o querés saber más sobre un producto? Escribinos:
              </Paragraph>

              <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} style={{ maxWidth: 740 }}>
                <Form.Item
                  name="name"
                  label={<span style={{ color: "#fff" }}>Nombre</span>}
                  rules={[{ required: true, message: "Ingresá tu nombre" }]}
                >
                  <Input size="large" placeholder="Tu nombre" />
                </Form.Item>

                <Form.Item
                  name="email"
                  label={<span style={{ color: "#fff" }}>Email</span>}
                  rules={[
                    { required: true, message: "Ingresá tu email" },
                    { type: "email", message: "Email inválido" },
                  ]}
                >
                  <Input size="large" placeholder="tu@email.com" />
                </Form.Item>

                <Form.Item name="phone" label={<span style={{ color: "#fff" }}>Teléfono (opcional)</span>}>
                  <Input size="large" placeholder="+54 9 ..." />
                </Form.Item>

                <Form.Item
                  name="message"
                  label={<span style={{ color: "#fff" }}>Mensaje</span>}
                  rules={[{ required: true, message: "Escribí tu mensaje" }]}
                >
                  <Input.TextArea rows={6} placeholder="Contanos en qué podemos ayudarte" />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  style={{
                    background: "#25D366",
                    borderColor: "#25D366",
                    color: "#0f2a12",
                    fontWeight: 800,
                    borderRadius: 10,
                    height: 46,
                    paddingInline: 24,
                  }}
                >
                  Enviar
                </Button>
              </Form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
