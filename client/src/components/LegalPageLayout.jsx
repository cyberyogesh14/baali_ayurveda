import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import Seo from './Seo';

const POLICY_LINKS = [
  { to: '/terms-and-conditions', label: 'Terms & Conditions' },
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/refund-policy', label: 'Refund & Cancellation Policy' },
  { to: '/shipping-policy', label: 'Shipping & Delivery Policy' },
];

export default function LegalPageLayout({
  title,
  subtitle,
  lastUpdated = 'December 13, 2026',
  canonicalPath,
  children,
}) {
  const { pathname } = useLocation();
  const seoPath = canonicalPath || pathname;

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-8 sm:py-12 md:py-16 px-4 md:px-12 font-sans">
      <Seo
        title={`${title} | Baali Ayurveda — Organic Ayurveda`}
        description={subtitle || `${title} for Baali Ayurveda (Bali Ayurveda) organic Ayurvedic products.`}
        path={seoPath}
      />
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7 md:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#e9f0d3] text-[#1f4e3b] mb-4">
            <ShieldCheck size={14} className="shrink-0" /> Baali Ayurveda Legal &amp; Compliance
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#1f4e3b]">{title}</h1>
          {subtitle && (
            <p className="text-gray-600 mt-3 text-sm md:text-base leading-relaxed">{subtitle}</p>
          )}
          <p className="text-xs text-gray-400 mt-4">Last updated: {lastUpdated}</p>

          <nav
            aria-label="Policy navigation"
            className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-gray-100"
          >
            {POLICY_LINKS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#1f4e3b] text-white'
                      : 'bg-[#f4f2e9] text-gray-700 hover:bg-[#e9f0d3] hover:text-[#1f4e3b]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <article className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7 md:p-10 shadow-sm space-y-7 text-gray-700 text-sm md:text-[15px] leading-relaxed">
          {children}
        </article>

        <div className="bg-[#1f4e3b] text-white rounded-3xl p-5 sm:p-7 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-lg font-bold">Grievance &amp; Customer Support</h2>
            <p className="text-xs md:text-sm text-gray-200 max-w-xl">
              For questions regarding orders, payments, refunds, privacy, or these terms, contact Baali Ayurveda directly:
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs text-gray-200">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} className="text-[#a7c957]" /> Jind Applo Road, Jind, Haryana 126102, India
              </span>
              <a href="tel:+918295066245" className="inline-flex items-center gap-1.5 hover:text-white">
                <Phone size={14} className="text-[#a7c957]" /> +91 82950 66245
              </a>
              <a
                href="mailto:support@baaliayurveda.com"
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <Mail size={14} className="text-[#a7c957]" /> support@baaliayurveda.com
              </a>
            </div>
          </div>
          <Link
            to="/contact"
            className="shrink-0 bg-[#a7c957] hover:bg-[#95b846] text-[#1f4e3b] font-semibold px-6 py-3 rounded-full text-sm text-center transition-colors"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
