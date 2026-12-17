import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import ToastHost from './components/ToastHost';
import ScrollToTop from './components/ScrollToTop';

import Home from './components/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import Account from './pages/Account';
import ResetPassword from './pages/ResetPassword';
import AboutUs from './pages/AboutUs';
import OurIngredients from './pages/OurIngredients';
import Contact from './pages/Contact';
import TermsAndConditions from './pages/TermsAndConditions';
import PrivacyPolicy from './pages/PrivacyPolicy';
import RefundPolicy from './pages/RefundPolicy';
import ShippingPolicy from './pages/ShippingPolicy';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import Seo from './components/Seo';

import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProductsProvider } from './context/ProductsContext';

function NoIndexPage({ title, path, children }) {
  return (
    <>
      <Seo title={`${title} | Baali Ayurveda`} path={path} noIndex />
      {children}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProductsProvider>
          <CartProvider>
          <ScrollToTop />
          <div className="min-h-screen flex flex-col overflow-x-clip">
            <Navbar />
            <main className="flex-1 min-w-0">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/shop/:slug" element={<ProductDetails />} />
                <Route
                  path="/cart"
                  element={
                    <NoIndexPage title="Shopping Cart" path="/cart">
                      <Cart />
                    </NoIndexPage>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <NoIndexPage title="Checkout" path="/checkout">
                      <Checkout />
                    </NoIndexPage>
                  }
                />
                <Route
                  path="/order-success"
                  element={
                    <NoIndexPage title="Order Confirmation" path="/order-success">
                      <OrderSuccess />
                    </NoIndexPage>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <NoIndexPage title="My Account" path="/account">
                      <Account />
                    </NoIndexPage>
                  }
                />
                <Route
                  path="/reset-password/:token"
                  element={
                    <NoIndexPage title="Reset Password" path="/account">
                      <ResetPassword />
                    </NoIndexPage>
                  }
                />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/ingredients" element={<OurIngredients />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                <Route path="/terms" element={<TermsAndConditions />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/refund-policy" element={<RefundPolicy />} />
                <Route path="/cancellation-refund-policy" element={<RefundPolicy />} />
                <Route path="/shipping-policy" element={<ShippingPolicy />} />
                <Route
                  path="/admin"
                  element={
                    <NoIndexPage title="Admin Workspace" path="/admin">
                      <Admin />
                    </NoIndexPage>
                  }
                />
                <Route
                  path="*"
                  element={
                    <NoIndexPage title="Page Not Found" path="/">
                      <NotFound />
                    </NoIndexPage>
                  }
                />
              </Routes>
            </main>
            <Footer />
          </div>
            <CartDrawer />
            <ToastHost />
          </CartProvider>
        </ProductsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
