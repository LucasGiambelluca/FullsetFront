// src/pages/Login.jsx
import React, { useEffect, useRef, useMemo } from 'react'
import { Form, Input, Button, Typography, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import fs6 from '../assets/fs7.png'

const { Title } = Typography

// === Fondo animado de estrellas ===
function StarsBackground({ density = 0.12, maxStars = 220 }) {
  const canvasRef = useRef(null)
  const animationRef = useRef(null)
  const starsRef = useRef([])
  const constellationsRef = useRef([])
  const drift = useMemo(() => (Math.random() * 0.06 + 0.02), []) // 0.02–0.08 px/frame

  // Crear estrellas
  const createStars = (w, h) => {
    const area = (w * h) / 10000 // normaliza cantidad por área
    const target = Math.min(maxStars, Math.max(120, Math.floor(area * density)))
    const stars = Array.from({ length: target }).map(() => {
      const x = Math.random() * w
      const y = Math.random() * h
      const r = Math.random() * 1.3 + 0.4 // radio 0.4–1.7
      const baseAlpha = Math.random() * 0.35 + 0.35 // 0.35–0.7
      const twinkleSpeed = Math.random() * 0.015 + 0.005
      const phase = Math.random() * Math.PI * 2
      return { x, y, r, baseAlpha, twinkleSpeed, phase }
    })
    starsRef.current = stars
    // Precalcular pares cercanos para “constelaciones”
    const maxDist = Math.min(w, h) * 0.11 // umbral de cercanía
    const pairs = []
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i].x - stars[j].x
        const dy = stars[i].y - stars[j].y
        const d2 = dx * dx + dy * dy
        if (d2 < maxDist * maxDist && Math.random() < 0.015) {
          pairs.push([i, j])
        }
      }
    }
    // limitar cantidad de líneas para que sea sutil
    constellationsRef.current = pairs.slice(0, 30)
  }

  // Resize
  const fit = () => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.parentElement) return
    const { clientWidth, clientHeight } = canvas.parentElement
    const needRebuild = canvas.width !== clientWidth || canvas.height !== clientHeight
    canvas.width = clientWidth
    canvas.height = clientHeight
    if (needRebuild) createStars(clientWidth, clientHeight)
  }

  useEffect(() => {
    fit()
    const onResize = () => fit()
    window.addEventListener('resize', onResize)

    const render = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d', { alpha: true })
      const { width: w, height: h } = canvas

      // Fondo: degradado gris profundo → gris carbón (coherente con tu paleta)
      const g = ctx.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, '#0f1115')
      g.addColorStop(1, '#1a1e24')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      // Leve “neblina” estelar
      const rg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.9)
      rg.addColorStop(0, 'rgba(255,255,255,0.03)')
      rg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = rg
      ctx.fillRect(0, 0, w, h)

      // Dibujar estrellas
      const stars = starsRef.current
      for (let s of stars) {
        // twinkle
        s.phase += s.twinkleSpeed
        const twinkle = (Math.sin(s.phase) + 1) * 0.5 // 0..1
        const alpha = s.baseAlpha * (0.55 + twinkle * 0.45)
        ctx.globalAlpha = alpha

        // drift horizontal sutil
        s.x += drift
        if (s.x > w + 2) s.x = -2

        // glow suave
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r * 2.2, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'
        ctx.fill()

        // núcleo
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Constelaciones (líneas muy tenues)
      ctx.lineWidth = 0.5
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      const pairs = constellationsRef.current
      for (let [i, j] of pairs) {
        const a = stars[i], b = stars[j]
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      animationRef.current = requestAnimationFrame(render)
    }

    animationRef.current = requestAnimationFrame(render)
    return () => {
      window.removeEventListener('resize', onResize)
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [drift])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none', // no interfiere con clics
      }}
    />
  )
}

export default function Login() {
  const navigate = useNavigate()

  const onFinish = ({ username, password }) => {
    if (username === 'admin' && password === 'fullset2025@') {
      localStorage.setItem('token', 'dummy-token')
      navigate('/admin', { replace: true })
    } else {
      message.error('Usuario o contraseña incorrectos')
    }
  }

  return (
    <div style={styles.container}>
      {/* Panel izquierdo */}
      <div style={styles.left}>
        <div style={styles.logoWrapper}>
          <Title level={2} style={styles.title}>
            Full Set Relojes &amp; Accesorios
          </Title>
          <p style={styles.subtitle}>Powered By DevBahia.</p>
        </div>

        <Form
          name="login"
          layout="vertical"
          onFinish={onFinish}
          style={styles.form}
        >
          <Form.Item
            label="Usuario"
            name="username"
            rules={[{ required: true, message: 'Ingresa tu usuario' }]}
          >
            <Input placeholder="admin" />
          </Form.Item>

          <Form.Item
            label="Contraseña"
            name="password"
            rules={[{ required: true, message: 'Ingresa tu contraseña' }]}
          >
            <Input.Password placeholder="admin" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Entrar
            </Button>
          </Form.Item>
        </Form>
      </div>

      {/* Panel derecho */}
      <div style={styles.right}>
        {/* Capa de estrellas */}
        <StarsBackground />
        {/* Contenido encima */}
        <img
          src={fs6}
          alt="Ilustración"
          style={styles.illustration}
        />
      </div>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    width: '100vw',
    background: '#f5f6f7'
  },
  left: {
    flex: 1,
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '0 40px',
    boxShadow: 'inset -1px 0 0 rgba(0,0,0,0.05)'
  },
  right: {
    flex: 1,
    position: 'relative', // importante para el canvas absolute
    overflow: 'hidden',
    background: 'linear-gradient(135deg, #0f1115, #1a1e24)', // gris profundo elegante
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoWrapper: {
    textAlign: 'center',
    marginBottom: 32,
  },
  title: {
    fontFamily: 'Montserrat, sans-serif',
    marginBottom: 8,
    color: '#222',
    letterSpacing: 0.2
  },
  subtitle: {
    color: '#888',
    marginBottom: 24,
  },
  form: {
    width: '100%',
    maxWidth: 320,
  },
  illustration: {
    position: 'relative',
    zIndex: 1,
    width: '80%',
    maxWidth: 400,
    objectFit: 'contain',
    borderRadius: 120,
    boxShadow: '0 10px 25px rgba(0,0,0,0.25), 5px 6px 7px rgba(255, 255, 255, 0.06)'
  },
}
