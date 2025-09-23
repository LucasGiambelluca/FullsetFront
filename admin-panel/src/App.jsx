// src/App.jsx
import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// Auth / Admin
import Login from '../src/pages/Login'
import ProtectedRoute from '../src/components/ProtectedRoute'
import AdminLayout from '../src/layouts/AdminLayout'
import ScrapedProductsManager from '../src/pages/ScrapedProductManager'
import CatalogManager from '../src/pages/CatalogManager'
import ScraperFrontend from '../src/pages/ScraperActions'
import ManualProductForm from '../src/pages/ManualProductForm'

import Banners from '../src/pages/Banners'

import SearchResults from '../src/pages/SearchResults'

// Storefront (público)
import MainPage from '../src/pages/MainPage'
import CategoryPage from '../src/pages/CategoryPage'
import ProductPage from '../src/pages/ProductPage'
import ContactPage from '../src/pages/ContactPage'
import InfoEnvio from '../src/pages/InfoEncio'
import AppLayout from '../src/layouts/AppLayout'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ---- PÚBLICO (Storefront) ---- */}
        <Route element={<AppLayout />}>
          <Route path="/" element={<MainPage />} />

          {/* rutas limpias */}
          <Route path="/categoria/:id" element={<CategoryPage />} />
          <Route path="/producto/:id" element={<ProductPage />} />
          <Route path="/buscar/:q" element={<SearchResults />} />

          <Route path="/contact" element={<ContactPage />} />
          <Route path="/envios" element={<InfoEnvio />} />
        </Route>

        {/* ---- LOGIN ---- */}
        <Route path="/login" element={<Login />} />

        {/* ---- ADMIN (protegido) ---- */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="catalogopublico" replace />} />
          <Route path="catalogopublico" element={<CatalogManager />} />
          <Route path="scraper" element={<ScrapedProductsManager />} />
          <Route path="scraperactions" element={<ScraperFrontend />} />
          <Route path="cargarproductos" element={<ManualProductForm />} />
    
          <Route path="banners" element={<Banners />} />
        
          <Route path="*" element={<Navigate to="catalogopublico" replace />} />
        </Route>

        {/* ---- 404 global: lleva al Home público ---- */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
