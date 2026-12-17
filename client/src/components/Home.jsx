import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Heart,
  Leaf,
  PackageCheck,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
} from 'lucide-react';
import ProductCard from './ProductCard';
import Seo, { DEFAULT_DESCRIPTION, DEFAULT_KEYWORDS, DEFAULT_TITLE } from './Seo';
import { useProducts } from '../context/ProductsContext';

const HERO_IMAGE = 'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_8dmiha8dmiha8dmi.png';

const features = [
  { icon: <Leaf size={24} />, title: 'प्राकृतिक सामग्री', desc: 'चयनित और उच्च गुणवत्ता वाली' },
  { icon: <Sparkles size={24} />, title: 'आयुर्वेद से प्रेरित', desc: 'परंपरा और आधुनिक देखभाल का संगम' },
  { icon: <Heart size={24} />, title: 'रोज़मर्रा की देखभाल', desc: 'आपके पूरे परिवार के लिए' },
  { icon: <PackageCheck size={24} />, title: 'सुरक्षित पैकेजिंग', desc: 'उत्पाद की ताज़गी और सुरक्षा के साथ' },
];

const categories = [
  { id: 'oral-care', label: 'Oral Care', hi: 'दंत देखभाल' },
  { id: 'bath-body', label: 'Bath & Body', hi: 'स्नान और त्वचा' },
  { id: 'hair-care', label: 'Hair Care', hi: 'बालों की देखभाल' },
  { id: 'skin-care', label: 'Skin Care', hi: 'त्वचा की देखभाल' },
  { id: 'wellness', label: 'Wellness', hi: 'स्वास्थ्य' },
];

const testimonials = [
  {
    name: 'Priya Sharma',
    city: 'Delhi',
    text: 'The herbal dantmanjan has completely changed my oral care routine. It feels gentle and my gums feel healthier.',
  },
  {
    name: 'Rahul Verma',
    city: 'Jaipur',
    text: 'I have been using the bhringraj oil for three months. My hair fall has reduced noticeably and my scalp feels nourished.',
  },
  {
    name: 'Anjali Gupta',
    city: 'Mumbai',
    text: 'The face wash is so refreshing and does not dry out my skin. Knowing the ingredients are natural makes it even better.',
  },
];

export default function Home() {
  const { getFeaturedProducts } = useProducts();
  const featured = getFeaturedProducts();

  return (
    <div className="w-full font-sans bg-[#f9f8f4]">
      <Seo
        title={DEFAULT_TITLE}
        description={DEFAULT_DESCRIPTION}
        keywords={DEFAULT_KEYWORDS}
        path="/"
      />
      <section className="relative w-full overflow-hidden px-4 sm:px-6 md:px-12 py-10 sm:py-12 md:py-16 flex items-center">
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4f2e9] to-[#e6ecd8] -z-10"></div>

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center w-full gap-8 md:gap-10">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="w-full md:w-1/2 pr-0 md:pr-8 space-y-5 sm:space-y-6"
          >
            <span className="inline-flex items-center gap-2 bg-white/70 text-[#1f4e3b] text-xs font-semibold px-3 py-1.5 rounded-full">
              <Leaf size={14} className="text-[#a7c957] shrink-0" /> 100% प्राकृतिक आयुर्वेदिक देखभाल
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-[#1f4e3b] leading-tight">
              प्रकृति की शुद्धता,
              <br />
              <span className="text-[#b58c54]">
                अब आपकी रोज़मर्रा की देखभाल में Baali Ayurveda
              </span>
            </h1>
            <p className="text-gray-700 text-base sm:text-lg md:text-xl">
              दंतमंजन, ऑर्गेनिक साबुन, हर्बल शैम्पू और फेस वॉश – आयुर्वेद से प्रेरित प्राकृतिक देखभाल।
            </p>

            <div className="flex flex-wrap gap-3 sm:gap-4 pt-2">
              <Link
                to="/shop"
                className="bg-[#1f4e3b] text-white px-5 sm:px-6 py-3 rounded-full text-sm flex items-center gap-2 hover:bg-[#153629] transition-colors shadow-md"
              >
                <ShoppingCart size={16} /> अभी खरीदें <ArrowRight size={16} />
              </Link>
              <Link
                to="/ingredients"
                className="text-[#1f4e3b] px-5 sm:px-6 py-3 rounded-full text-sm flex items-center gap-2 hover:bg-white/60 transition-colors"
              >
                सामग्री देखें <ArrowRight size={16} />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-4 text-sm text-gray-600">
              <div>
                <p className="text-xl sm:text-2xl font-bold text-[#1f4e3b]">10k+</p>
                <p className="text-xs">Happy customers</p>
              </div>
              <div className="h-8 w-px bg-gray-300" />
              <div>
                <p className="text-xl sm:text-2xl font-bold text-[#1f4e3b]">4.8/5</p>
                <p className="text-xs">Average rating</p>
              </div>
              <div className="h-8 w-px bg-gray-300" />
              <div>
                <p className="text-xl sm:text-2xl font-bold text-[#1f4e3b]">100%</p>
                <p className="text-xs">Natural herbs</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="w-full md:w-1/2 flex justify-center items-center relative"
          >
            <div className="relative w-full h-[240px] sm:h-[320px] md:h-[420px] flex justify-center items-center mix-blend-multiply">
              <img
                src={HERO_IMAGE}
                alt="Baali Ayurveda product collection"
                className="w-full h-full object-contain"
                loading="eager"
              />
            </div>
            <div className="absolute bottom-2 sm:bottom-4 left-2 md:left-6 bg-white/90 backdrop-blur rounded-xl px-3 py-2 sm:px-4 sm:py-3 shadow-md flex items-center gap-2.5 sm:gap-3">
              <Shield size={18} className="text-[#1f4e3b] shrink-0" />
              <div>
                <p className="text-xs font-bold text-gray-800">Shielded quality</p>
                <p className="text-[10px] text-gray-500">Lab tested & safe</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="border-y border-gray-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {features.map((item) => (
            <div key={item.title} className="flex items-center gap-4 justify-start">
              <div className="p-3 rounded-full border border-gray-100 shadow-sm bg-[#f9f8f4] flex-shrink-0 text-[#3a5a40]">
                {item.icon}
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 text-sm">{item.title}</h4>
                <p className="text-xs text-gray-500">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-10 sm:py-14 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto">
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1f4e3b] mb-2">श्रेणियाँ</h2>
          <p className="text-gray-500 text-sm">अपनी ज़रूरत के अनुसार प्राकृतिक देखभाल चुनें</p>
          <Leaf className="text-[#a7c957] mt-3 mx-auto" size={24} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/shop?category=${category.id}`}
              className="group bg-white border border-gray-100 rounded-2xl p-4 sm:p-6 text-center hover:border-[#a7c957] hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center mx-auto mb-3 group-hover:bg-[#1f4e3b] group-hover:text-white transition-colors">
                <Leaf size={22} />
              </div>
              <p className="font-semibold text-sm text-gray-800">{category.label}</p>
              <p className="text-xs text-gray-500 mt-1">{category.hi}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="py-10 sm:py-14 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1f4e3b] mb-2">लोकप्रिय उत्पाद</h2>
            <p className="text-gray-500 text-sm">प्राकृतिक, सुरक्षित और रोज़मर्रा की देखभाल के लिए</p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-[#1f4e3b] flex items-center gap-1 hover:text-[#a7c957] w-max"
          >
            सभी उत्पाद देखें <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="py-12 sm:py-16 px-4 sm:px-6 md:px-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1f4e3b] mb-2">हमारे ग्राहक क्या कहते हैं</h2>
            <p className="text-gray-500 text-sm">असली लोग, असली अनुभव</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((testimonial) => (
              <div key={testimonial.name} className="bg-[#f9f8f4] rounded-2xl p-6 border border-gray-100">
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, index) => (
                    <Star key={index} size={14} className="fill-[#d4a373] text-[#d4a373]" />
                  ))}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">“{testimonial.text}”</p>
                <div className="mt-4">
                  <p className="font-semibold text-sm text-gray-800">{testimonial.name}</p>
                  <p className="text-xs text-gray-500">{testimonial.city}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-14 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto">
        <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-10 shadow-xs">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#b58c54]">
              Pure Organic Ayurveda
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1f4e3b] mt-1 mb-3">
              Why Baali Ayurveda for Everyday Organic Wellness?
            </h2>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-3">
              <strong>Baali Ayurveda</strong> (also searched as <strong>Bali Ayurveda</strong>) brings authentic{' '}
              <strong>organic Ayurveda</strong> formulations crafted with time-tested Indian herbs like Ashwagandha,
              Neem, Tulsi, Haldi, and Bhringraj. From herbal dantmanjan and cold-processed organic herbal soap to
              nourishing hair oil and gentle face wash, every batch is made without harsh parabens or sulphates.
            </p>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
              Explore our complete{' '}
              <Link to="/shop" className="text-[#1f4e3b] font-semibold underline hover:text-[#3a5a40]">
                organic Ayurvedic products
              </Link>{' '}
              or read about{' '}
              <Link to="/ingredients" className="text-[#1f4e3b] font-semibold underline hover:text-[#3a5a40]">
                our pure herbal ingredients
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 md:px-12 py-12 sm:pb-16 max-w-7xl mx-auto">
        <div className="bg-[#1f4e3b] rounded-3xl p-6 sm:p-8 md:p-12 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full translate-x-1/3 -translate-y-1/3"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold mb-2">आयुर्वेद की शक्ति से जुड़ें</h2>
              <p className="text-white/80 max-w-xl text-sm">
                शुद्ध जड़ी-बूटियों से बने उत्पादों के साथ अपनी रोज़मर्रा की देखभाल को प्राकृतिक बनाएं।
              </p>
            </div>
            <Link
              to="/shop"
              className="bg-[#d4a373] hover:bg-[#c39162] text-white px-8 py-3 rounded-full font-medium transition-colors shadow-md flex items-center gap-2 whitespace-nowrap"
            >
              Shop Now <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
