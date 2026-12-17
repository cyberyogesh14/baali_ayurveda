import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, Heart } from 'lucide-react';
import Seo from '../components/Seo';

export default function AboutUs() {
  return (
    <div id="aboutus" className="bg-white font-sans">
      <Seo
        title="About Baali Ayurveda (Bali Ayurveda) | Pure Organic Ayurveda Brand"
        description="Learn about Baali Ayurveda (also known as Bali Ayurveda), our mission to bring pure, chemical-free organic Ayurveda herbs and traditional remedies to modern daily wellness."
        keywords="About Baali Ayurveda, Bali Ayurveda story, Organic Ayurveda India, pure ayurvedic wellness brand, natural herbal care"
        path="/about"
      />
      
      {/* Hero / Story Section */}
      <div className="max-w-7xl mx-auto py-10 sm:py-16 px-4 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          
          {/* Image Side */}
          <div className="relative">
            <img 
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSQ8defLU-BPJc0sMpcph2zSr6Nwtq1DtPN900ofJNg41BJj2gWTnPGasno&s=10" 
              alt="Ayurvedic Herbs" 
              className="rounded-2xl shadow-lg object-cover h-[260px] sm:h-[340px] md:h-[400px] w-full"
            />
            <div className="absolute -bottom-6 -right-6 bg-[#1f4e3b] text-white p-6 rounded-2xl shadow-xl hidden md:block">
              <p className="text-3xl font-bold text-[#a7c957]">100%</p>
              <p className="text-sm">Natural & Pure</p>
            </div>
          </div>

          {/* Text Side */}
          <div>
            <h4 className="text-[#d4a373] font-semibold tracking-wider mb-2 text-sm uppercase">Our Story</h4>
            <h1 className="text-3xl md:text-4xl font-bold text-[#3a5a40] mb-6">
              Bringing Ancient Organic Ayurvedic Wisdom to Modern Life
            </h1>
            <p className="text-gray-600 mb-4 leading-relaxed">
              At Baali Ayurveda (often searched as Bali Ayurveda), we believe that nature holds the key to true wellness. Our journey started with a simple mission: to provide pure, unadulterated organic Ayurveda remedies that heal from within.
            </p>
            <p className="text-gray-600 mb-8 leading-relaxed">
              Every product is carefully crafted using sustainably sourced herbs, traditional formulations, and rigorous quality checks to ensure you get nothing but the best for your body and mind.
            </p>
            <Link
              to="/ingredients"
              className="inline-block bg-[#1f4e3b] hover:bg-[#3a5a40] text-white px-8 py-3 rounded-full transition-colors duration-300 font-medium shadow-md"
            >
              Discover Our Ingredients
            </Link>
          </div>
        </div>
      </div>

      {/* Core Values Section */}
      <div className="bg-gray-50 py-12 sm:py-16 px-4 md:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-[#3a5a40]">Why Choose Us?</h2>
            <div className="w-16 h-1 bg-[#a7c957] mx-auto mt-4 rounded-full"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-center">
            {/* Value 1 */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 bg-[#e9f0d3] rounded-full flex items-center justify-center mx-auto mb-6 text-[#1f4e3b]">
                <Leaf size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">Pure & Organic</h3>
              <p className="text-gray-500 text-sm">Sourced directly from nature, free from harmful chemicals and artificial preservatives.</p>
            </div>

            {/* Value 2 */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 bg-[#e9f0d3] rounded-full flex items-center justify-center mx-auto mb-6 text-[#1f4e3b]">
                <ShieldCheck size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">Quality Assured</h3>
              <p className="text-gray-500 text-sm">Rigorous testing at every step to ensure the highest standards of safety and efficacy.</p>
            </div>

            {/* Value 3 */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 bg-[#e9f0d3] rounded-full flex items-center justify-center mx-auto mb-6 text-[#1f4e3b]">
                <Heart size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">Cruelty Free</h3>
              <p className="text-gray-500 text-sm">Made with love and compassion. We never test our products on animals.</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}