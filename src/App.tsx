import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "@/context/AppContext";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Listing from "@/pages/Listing";
import ProductPage from "@/pages/Product";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import Auth from "@/pages/Auth";
import { About, Blog, BlogPost, Brands, BuyingGuide, Contact, Faq, NotFound, ShippingReturns, Terms } from "@/pages/Static";

const Account = lazy(() => import("@/pages/Account"));
const Order = lazy(() => import("@/pages/Order"));
const AdminLayout = lazy(() => import("@/admin/AdminLayout"));
const AdminLogin = lazy(() => import("@/admin/AdminLayout").then((m) => ({ default: m.AdminLogin })));
const Dashboard = lazy(() => import("@/admin/Dashboard"));
const Products = lazy(() => import("@/admin/Products"));
const Inventory = lazy(() => import("@/admin/Inventory"));
const Orders = lazy(() => import("@/admin/Orders"));
const Customers = lazy(() => import("@/admin/Customers"));
const Coupons = lazy(() => import("@/admin/Coupons"));
const Content = lazy(() => import("@/admin/Content"));
const Settings = lazy(() => import("@/admin/Settings"));

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Suspense fallback={<div className="p-16 text-center text-zinc-500">در حال بارگذاری…</div>}>
          <Routes>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} /><Route path="products" element={<Products />} /><Route path="inventory" element={<Inventory />} />
              <Route path="orders" element={<Orders />} /><Route path="customers" element={<Customers />} /><Route path="coupons" element={<Coupons />} />
              <Route path="content" element={<Content />} /><Route path="settings" element={<Settings />} />
            </Route>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="passenger-tires" element={<Listing kind="passenger" />} /><Route path="truck-tires" element={<Listing kind="truck" />} />
              <Route path="search" element={<Listing q />} /><Route path="product/:slug" element={<ProductPage />} />
              <Route path="cart" element={<Cart />} /><Route path="checkout" element={<Checkout />} />
              <Route path="login" element={<Auth mode="login" />} /><Route path="register" element={<Auth mode="register" />} />
              <Route path="forgot-password" element={<Auth mode="forgot" />} /><Route path="reset-password" element={<Auth mode="reset" />} />
              <Route path="account" element={<Account />} /><Route path="order/:id" element={<Order />} /><Route path="order/:id/invoice" element={<Order invoice />} />
              <Route path="brands" element={<Brands />} /><Route path="blog" element={<Blog />} /><Route path="blog/:slug" element={<BlogPost />} />
              <Route path="about" element={<About />} /><Route path="contact" element={<Contact />} /><Route path="faq" element={<Faq />} />
              <Route path="terms" element={<Terms />} /><Route path="shipping-returns" element={<ShippingReturns />} /><Route path="buying-guide" element={<BuyingGuide />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </AppProvider>
    </BrowserRouter>
  );
}
