// src/App.jsx
import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// Auth / Admin
import Login from './pages/Login'
import ProtectedRoute from './components/ProtectedRoute'
import AdminLayout from './layouts/AdminLayout'
import ScrapedProductsManager from './pages/ScrapedProductManager'
import CatalogManager from './pages/CatalogManager'
import ScraperFrontend from './pages/ScraperActions'
import ManualProductForm from './pages/ManualProductForm'
import Assets from './pages/Assets'
import Banners from './pages/Banners'
// (Opcionales, si los seguís usando)
import Carteras from './pages/Carteras'
import Accesorios from './pages/Accesorios'
import Categories from './pages/ScraperActions' // si no lo usás, podés remover

// Storefront (público)
import MainPage from './pages/MainPage'
import CategoryPage from './pages/CategoryPage'
import ProductPage from './pages/ProductPage'
import ContactPage from './pages/ContactPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ---- PÚBLICO (Storefront) ---- */}
        <Route path="/" element={<MainPage />} />
        <Route path="/categoria/:site/:categoryId?" element={<CategoryPage />} />
        <Route path="/producto/:site/:id" element={<ProductPage />} />
        <Route path='/contact' element={<ContactPage/>} />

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
          {/* Redirect por defecto en /admin */}
          <Route index element={<Navigate to="catalogopublico" replace />} />

          {/* Hijas del layout */}
          <Route path="catalogopublico" element={<CatalogManager />} />
          <Route path="scraper" element={<ScrapedProductsManager />} />
          <Route path="scraperactions" element={<ScraperFrontend />} />
          <Route path="cargarproductos" element={<ManualProductForm />} />
          <Route path="assets" element={<Assets />} />
          <Route path='banners' element= {<Banners/>} />

          {/* (Opcionales de tu proyecto) */}
          <Route path="carteras" element={<Carteras />} />
          <Route path="accesorios" element={<Accesorios />} />

          {/* Catch-all dentro de /admin */}
          <Route path="*" element={<Navigate to="catalogopublico" replace />} />
        </Route>

        {/* ---- 404 global: lleva al Home público ---- */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
