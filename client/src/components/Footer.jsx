import React from 'react';
import { Link } from 'react-router-dom';
import {
  FaEnvelope,
  FaFacebook,
  FaInstagram,
  FaLeaf,
  FaMapMarkerAlt,
  FaPhone,
  FaYoutube,
} from 'react-icons/fa';
import BrandLogo from './BrandLogo';

const quickLinks = [
  { to: '/', label: 'होम (Home)' },
  { to: '/shop', label: 'हमारे उत्पाद (Shop)' },
  { to: '/about', label: 'हमारे बारे में (About Us)' },
  { to: '/ingredients', label: 'सामग्री (Ingredients)' },
  { to: '/account', label: 'मेरा खाता (Account)' },
];

const serviceLinks = [
  { to: '/contact', label: 'संपर्क करें (Contact Us)' },
  { to: '/cart', label: 'मेरा कार्ट (My Cart)' },
  { to: '/checkout', label: 'चेकआउट (Checkout)' },
  { to: '/shipping-policy', label: 'शिपिंग नीति (Shipping Policy)' },
  { to: '/refund-policy', label: 'रिफंड व रद्दीकरण (Refund Policy)' },
];

export default function Footer() {
  return (
    <footer className="bg-[#1f4e3b] text-white pt-12 sm:pt-16 pb-8 px-4 sm:px-6 md:px-12 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10 sm:mb-12">
        <div className="space-y-4">
          <Link to="/" className="inline-flex items-center bg-white px-3 py-2 rounded-xl w-max shadow-xs">
            <BrandLogo compact />
          </Link>
          <p className="text-sm text-gray-300 pr-4 leading-relaxed">
            हम प्रकृति की शक्ति में विश्वास करते हैं। हमारे आयुर्वेदिक उत्पाद आपकी रोज़मर्रा की देखभाल के लिए सुरक्षित,
            शुद्ध और प्रभावी हैं।
          </p>
          <div className="flex space-x-4 pt-2">
            <a
              href="https://www.facebook.com/Khasharyana/"
              target="_blank"
              rel="noreferrer"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#a7c957] transition-colors"
              aria-label="Facebook"
            >
              <FaFacebook size={16} />
            </a>
            <a
              href="https://www.instagram.com/baaliayurveda?fqnt=MTVmbGRmaDd5YmFpZw%3D%3D&utm_source=qr"
              target="_blank"
              rel="noreferrer"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#a7c957] transition-colors"
              aria-label="Instagram"
            >
              <FaInstagram size={16} />
            </a>
            <a
              href="https://www.youtube.com/@khas_haryana"
              target="_blank"
              rel="noreferrer"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#a7c957] transition-colors"
              aria-label="YouTube"
            >
              <FaYoutube size={16} />
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-lg font-bold mb-6 flex items-center gap-2">
            <FaLeaf size={18} className="text-[#a7c957]" /> क्विक लिंक्स
          </h4>
          <ul className="space-y-3 text-sm text-gray-300">
            {quickLinks.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="hover:text-white transition-colors">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-bold mb-6 flex items-center gap-2">
            <FaLeaf size={18} className="text-[#a7c957]" /> ग्राहक सेवा
          </h4>
          <ul className="space-y-3 text-sm text-gray-300">
            {serviceLinks.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="hover:text-white transition-colors">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-bold mb-6 flex items-center gap-2">
            <FaLeaf size={18} className="text-[#a7c957]" /> संपर्क जानकारी
          </h4>
          <ul className="space-y-4 text-sm text-gray-300">
            <li className="flex items-start gap-3">
              <FaMapMarkerAlt size={18} className="text-[#a7c957] shrink-0 mt-0.5" />
              <span>JIND APPLO ROAD</span>
            </li>
            <li className="flex items-center gap-3">
              <FaPhone size={18} className="text-[#a7c957] shrink-0" />
              <a href="tel:+918295066245" className="hover:text-white">
                +91 82950-66245
              </a>
            </li>
            <li className="flex items-center gap-3 min-w-0">
              <FaEnvelope size={18} className="text-[#a7c957] shrink-0" />
              <a href="mailto:support@baaliayurveda.com" className="hover:text-white break-all">
                support@baaliayurveda.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-white/20 pt-6 mt-6 flex flex-col md:flex-row justify-between items-center text-center md:text-left text-xs text-gray-400">
        <p>© {new Date().getFullYear()} Baali Ayurveda. सर्वाधिकार सुरक्षित।</p>
        <div className="flex flex-wrap justify-center gap-x-3 sm:gap-x-4 gap-y-2 mt-4 md:mt-0">
          <Link to="/privacy-policy" className="hover:text-white">
            गोपनीयता नीति (Privacy Policy)
          </Link>
          <span>|</span>
          <Link to="/terms-and-conditions" className="hover:text-white">
            नियम और शर्तें (Terms &amp; Conditions)
          </Link>
          <span>|</span>
          <Link to="/refund-policy" className="hover:text-white">
            रिफंड नीति (Refund Policy)
          </Link>
          <span>|</span>
          <Link to="/shipping-policy" className="hover:text-white">
            शिपिंग नीति (Shipping Policy)
          </Link>
        </div>
      </div>
    </footer>
  );
}
