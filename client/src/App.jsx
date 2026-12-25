import { Component, Suspense, lazy, useEffect, useRef } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import NotePage from "./pages/NotePage";
import RecoverOrderPage from "./pages/RecoverOrderPage";
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  RefundPolicyPage,
  TermsPage,
} from "./pages/CompliancePages";

const AdminPage = lazy(() => import("./pages/AdminPage"));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 bg-medpale">
          <div className="bg-white border border-[#dce9f5] rounded-[15px] p-8 max-w-[440px] w-full text-center shadow-sm">
            <h1 className="text-[20px] font-bold text-navy mb-2">
              Something went wrong
            </h1>
            <p className="text-[13px] text-medmuted mb-5">
              Please reload the page to continue browsing Sneha e-Medical
              Classes – Nursing Notes Hub.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="bg-navy hover:bg-[#0d2846] text-white font-bold text-[13px] px-5 py-2.5 rounded-lg cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (!hash) {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    }
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Layout>
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="py-16 text-center text-medmuted text-[13px]">
                Loading page...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/courses/:courseSlug" element={<HomePage />} />
              <Route path="/courses/:courseSlug/:subjectSlug" element={<HomePage />} />
              <Route path="/exams/:examSlug" element={<HomePage />} />
              <Route path="/note" element={<NotePage />} />
              <Route path="/note/:slug" element={<NotePage />} />
              <Route path="/recover" element={<RecoverOrderPage />} />
              <Route path="/adminmanagenotes" element={<AdminPage mode="notes" />} />
              <Route path="/adminorders" element={<AdminPage mode="orders" />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/refund-policy" element={<RefundPolicyPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </Layout>
    </BrowserRouter>
  );
}
