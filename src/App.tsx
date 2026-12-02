// src/App.tsx
import React, { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Core layouts
import PublicLayout from "./public/PublicLayout";
import CardStandaloneLayout from "./public/CardStandaloneLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./public/HomePage";

// Public card
const PublicCardPage = lazy(() => import("./pages/PublicCardPage"));

// Authentication
const LoginPage = lazy(() => import("./pages/LoginPage"));

// Dashboard
const AdminLayout = lazy(() => import("./components/AdminLayout"));

const DashboardOverviewPage = lazy(
  () => import("./pages/dashboard/DashboardOverviewPage"),
);

const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const CardsPage = lazy(() => import("./pages/CardsPage"));
const ContactLeadsPage = lazy(() => import("./pages/ContactLeadsPage"));

// Product marketing pages
const QrReviewPage = lazy(() => import("./public/products/QrReviewPage"));

const ReviewProductDetailsPage = lazy(
  () => import("./public/products/ReviewProductDetailsPage"),
);

const QrMenuPage = lazy(() => import("./public/products/QrMenuPage"));

const QrCardPage = lazy(() => import("./public/products/QRCardPage"));

// Products and checkout
const ProductDetailsPage = lazy(() => import("./pages/ProductDetailsPage"));

const ProductCustomizePage = lazy(() => import("./pages/ProductCustomizePage"));

const CartPage = lazy(() => import("./pages/CartPage"));

const CartCheckoutPage = lazy(() => import("./pages/CartCheckoutPage"));

const OrderSuccessPage = lazy(
  () => import("./public/products/OrderSuccessPage"),
);

const OrderConfirmPage = lazy(() => import("./public/orders/OrderConfirmPage"));

// Administration
const AdminCardsPage = lazy(() => import("./pages/AdminCardsPage"));

const AdminStaffPage = lazy(() => import("./pages/AdminStaffPage"));

const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));

const SiteContentPage = lazy(() => import("./pages/SiteContentPage"));

const AdminAnalyticsPage = lazy(() => import("./pages/AdminAnalyticsPage"));

const AdminAnalyticsCardPage = lazy(
  () => import("./pages/AdminAnalyticsCardPage"),
);

const AdminInquiriesPage = lazy(() => import("./pages/AdminInquiriesPage"));

const AdminInquiryPage = lazy(() => import("./pages/AdminInquiryPage"));

const AdminCategoriesPage = lazy(() => import("./pages/AdminCategoriesPage"));

const AdminProductsPage = lazy(() => import("./pages/AdminProductsPage"));

const AdminProductEditorPage = lazy(
  () => import("./pages/AdminProductEditorPage"),
);

const AdminOrdersPage = lazy(() => import("./pages/AdminOrdersPage"));

const AdminOrderDetailsPage = lazy(
  () => import("./pages/AdminOrderDetailsPage"),
);

const AdminPaymentSettingsPage = lazy(
  () => import("./pages/AdminPaymentSettingsPage"),
);

const AdminSubscriptionsPage = lazy(
  () => import("./pages/AdminSubscriptionsPage"),
);

const AdminNotificationsPage = lazy(
  () => import("./pages/AdminNotificationsPage"),
);

function PageLoader() {
  return (
    <div
      role="status"
      className="flex min-h-[50vh] items-center justify-center"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-200 border-t-black" />

        <span className="text-sm font-medium text-neutral-500">
          Зареждане...
        </span>
      </div>
    </div>
  );
}

const App: React.FC = () => {
  return (
    <>
      <Toaster position="top-center" toastOptions={{ duration: 2500 }} />

      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ============================
            PUBLIC MARKETING PAGES
        ============================= */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />

            <Route path="/products/qr-review" element={<QrReviewPage />} />
            <Route
              path="/products/qr-review/:slug"
              element={<ReviewProductDetailsPage />}
            />
            <Route path="/products/qr-menu" element={<QrMenuPage />} />
            <Route path="/products/qr-digitalcard" element={<QrCardPage />} />
            <Route path="/product/:slug" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CartCheckoutPage />} />
            <Route
              path="/order-success/:orderId"
              element={<OrderSuccessPage />}
            />
            <Route path="/order-confirm" element={<OrderConfirmPage />} />
            <Route
              path="/product/:slug/customize"
              element={<ProductCustomizePage />}
            />

            {/* Fallback публично */}
            <Route path="*" element={<HomePage />} />
          </Route>

          {/* NFC/QR профил: без маркетингов хедър, с дискретна реклама отдолу */}
          <Route element={<CardStandaloneLayout />}>
            <Route path="/card/:uid" element={<PublicCardPage />} />
          </Route>

          {/* Login извън public layout */}
          <Route path="/login" element={<LoginPage />} />

          {/* ============================
            DASHBOARD (Protected)
        ============================= */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            {/* ✅ IMPORTANT: index route за /dashboard */}
            <Route index element={<DashboardOverviewPage />} />

            {/* User routes */}
            <Route path="profile" element={<ProfilePage />} />
            <Route path="cards" element={<CardsPage />} />
            <Route path="leads" element={<ContactLeadsPage />} />

            <Route
              path="admin/staff"
              element={
                <ProtectedRoute requireSuperAdmin>
                  <AdminStaffPage />
                </ProtectedRoute>
              }
            />

            {/* Admin routes */}

            {/* ADMIN CATEGORIES */}
            <Route
              path="admin/categories"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminCategoriesPage />
                </ProtectedRoute>
              }
            />

            {/* ADMIN PRODUCTS */}
            <Route
              path="admin/products"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminProductsPage />
                </ProtectedRoute>
              }
            />

            {/* CREATE PRODUCT */}
            <Route
              path="admin/products/new"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminProductEditorPage />
                </ProtectedRoute>
              }
            />

            {/* EDIT PRODUCT + VARIANTS */}
            <Route
              path="admin/products/:id"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminProductEditorPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="admin/orders"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminOrdersPage />
                </ProtectedRoute>
              }
            />

            {/* ADMIN PAYMENT SETTINGS */}
            <Route
              path="admin/payment-settings"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminPaymentSettingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="admin/orders/:id"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminOrderDetailsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="admin/cards"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminCardsPage />
                </ProtectedRoute>
              }
            />

            {/* ADMIN SUBSCRIPTIONS */}
            <Route
              path="admin/subscriptions"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminSubscriptionsPage />
                </ProtectedRoute>
              }
            />

            {/* ADMIN NOTIFICATIONS */}
            <Route
              path="admin/notifications"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminNotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="admin/users"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/analytics"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/analytics/cards/:uid"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminAnalyticsCardPage />
                </ProtectedRoute>
              }
            />

            {/* ✅ NEW: Admin inquiries */}
            <Route
              path="admin/inquiries"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminInquiriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/inquiries/:id"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminInquiryPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* TURITECH Studio — fullscreen, без AdminLayout */}
          <Route
            path="/dashboard/admin/site-content"
            element={
              <ProtectedRoute requireAdmin>
                <SiteContentPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
};

export default App;
