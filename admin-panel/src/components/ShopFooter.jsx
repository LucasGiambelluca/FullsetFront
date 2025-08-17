import React from "react";

import Logo from '../assets/fs9.png'

function ShopFooter({
  facebookUrl = "https://www.instagram.com/fullsetrelojes/",
  instagramUrl = "https://www.instagram.com/fullsetrelojes/",
  whatsappNumber = "5492914717200", // sin + ni espacios
  whatsappText = "Hola! Quiero hacer una consulta.",
}) {
  const waHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <footer style={{ background: "#0C0C0C", color: "#fff", marginTop: 24 }}>
      <div
        style={{
          width: "80%",
          maxWidth: 1400,
          margin: "0 auto",
          padding: "18px 0",
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: 20,
        }}
      >
        {/* Logo */}
        <div style={{ justifySelf: "start" }}>
          <img
            src={Logo}
            alt="Marca"
            style={{ height: 78,width:68, objectFit: "contain",borderRadius:"40px" }}
          />
        </div>

        {/* Texto central */}
        <div
          style={{
            justifySelf: "center",
            fontSize:"12px",
            textAlign: "center",
            fontFamily: "Montserrat, sans-serif",
            fontWeight: 600,
            letterSpacing: 0.2,
            opacity: 0.95,
          }}
        >
          Powered By BahiaDevs S.A 2025
        </div>

        {/* Redes */}
        <div
          style={{
            justifySelf: "end",
            display: "flex",
            gap: 12,
            alignItems: "center",
          }}
        >
          {/* Facebook */}
          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className="social-btn fb"
          >
            <svg viewBox="0 0 24 24">
              <path d="M22 12.06C22 6.48 17.52 2 12 2S2 6.48 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H8.08v-2.9h2.36V9.41c0-2.33 1.39-3.62 3.52-3.62.72 0 1.66.12 2.1.18v2.3h-1.19c-1.16 0-1.52.72-1.52 1.46v1.77h2.59l-.41 2.9h-2.18V22c4.78-.79 8.44-4.94 8.44-9.94z" />
            </svg>
          </a>

          {/* Instagram */}
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="social-btn ig"
          >
            <svg viewBox="0 0 24 24">
              <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3.5A5.5 5.5 0 1 1 6.5 13 5.51 5.51 0 0 1 12 7.5zm0 2A3.5 3.5 0 1 0 15.5 13 3.5 3.5 0 0 0 12 9.5zM18 6.8a1.2 1.2 0 1 1-1.2 1.2A1.2 1.2 0 0 1 18 6.8z" />
            </svg>
          </a>

          {/* WhatsApp */}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="social-btn wa"
          >
            <svg viewBox="0 0 32 32">
              <path d="M16 3.2C9.34 3.2 4 8.54 4 15.2c0 2.1.55 4.07 1.5 5.8L4 28.8l7.94-1.47A11.76 11.76 0 0 0 16 27.2c6.66 0 12-5.34 12-12s-5.34-12-12-12zm0 21.6c-1.8 0-3.48-.46-4.95-1.26l-.35-.19-4.23.78.8-4.12-.21-.37A9.59 9.59 0 0 1 6.4 15.2c0-5.29 4.31-9.6 9.6-9.6s9.6 4.31 9.6 9.6-4.31 9.6-9.6 9.6z" />
              <path d="M19.11 17.63a4.63 4.63 0 0 1-2.05-.55c-.32-.18-.7-.15-.95.1l-.55.56a7.2 7.2 0 0 1-3.3-3.3l.56-.55c.25-.26.28-.64.1-.95-.24-.65-.39-1.34-.44-2.05a.8.8 0 0 0-.8-.74H9.3c-.44 0-.8.36-.78.8.41 6.73 5.8 12.1 12.52 12.52.44.02.8-.34.8-.78v-1.38a.8.8 0 0 0-.74-.8c-.71-.05-1.4-.2-2.05-.44z" />
            </svg>
          </a>
        </div>
      </div>

      {/* estilos locales */}
      <style>{`
        .social-btn{
          width:40px; height:40px; border-radius:999px;
          display:flex; align-items:center; justify-content:center;
          background:#ffffff10; border:1px solid #ffffff20;
          transition:all .2s ease;
        }
        .social-btn:hover{ background:#ffffff20; transform:translateY(-1px); }
        .social-btn svg{ width:20px; height:20px; fill:#fff; }
        .social-btn.fb:hover{ background:#1877F2; border-color:#1877F2; }
        .social-btn.ig:hover{ background:#E1306C; border-color:#E1306C; }
        .social-btn.wa:hover{ background:#25D366; border-color:#25D366; }
      `}</style>
    </footer>
  );
}

export default ShopFooter;