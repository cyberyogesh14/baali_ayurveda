import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Sparkles } from 'lucide-react';
import Seo from '../components/Seo';

// Ingredients Data (Images Unsplash se li gayi hain)
const ingredients = [
  {
    id: 1,
    name: "Ashwagandha",
    botanicalName: "Withania somnifera",
    benefit: "Reduces stress, anxiety, and boosts energy levels & immunity.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRDr_1Kq92fDuWX3OJUd5EidBfmsOko9N9KjDiVOqGa1P5neEZao-7JbN4&s=10"
  },
  {
    id: 2,
    name: "Turmeric (Haldi)",
    botanicalName: "Curcuma longa",
    benefit: "Powerful anti-inflammatory and antioxidant for glowing skin.",
    image: "https://5.imimg.com/data5/CV/JB/LJ/ANDROID-102570934/images-6-jpeg-500x500.jpeg"
  },
  {
    id: 3,
    name: "Neem",
    botanicalName: "Azadirachta indica",
    benefit: "Purifies blood, clears acne, and promotes a healthy scalp.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTcwfLMBnvKRnwKoO3LXLSKWCJqTtpeGzOPFblY6HHjWg&s=10"
  },
  {
    id: 4,
    name: "Aloe Vera",
    botanicalName: "Aloe barbadensis miller",
    benefit: "Deeply hydrates, soothes irritation, and heals the skin.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTgDZpRmiIEUHbSvQC7ZJ2nV5YkoYUzg-BSwfF3OUq5Sw&s=10"
  },
  {
    id: 5,
    name: "Holy Basil (Tulsi)",
    botanicalName: "Ocimum tenuiflorum",
    benefit: "Natural detoxifier that protects against infections and aging.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSQblGFMhkBmXZI7MgrqPyIdxULM_ap8xme4UU9r7r9S0f7du7XCuYr4VE&s=10"
  },
  {
    id: 6,
    name: "Sandalwood (Chandan)",
    botanicalName: "Santalum album",
    benefit: "Cools the body, removes tan, and gives a radiant complexion.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSA4Etulc7YMWTODjxZ-DMHKIan1MbOxYYa4xcLqI4LTZdG0jhhRhzjxbg&s=10"
  }
];

export default function OurIngredients() {
  return (
    <div className="bg-[#fcfaf8] min-h-screen py-10 sm:py-16 px-4 md:px-12 font-sans">
      <Seo
        title="Organic Ayurvedic Ingredients — Ashwagandha, Neem, Tulsi & Haldi | Baali Ayurveda"
        description="Discover the sacred organic Ayurveda herbs used by Baali Ayurveda (Bali Ayurveda): Ashwagandha, Turmeric (Haldi), Neem, Aloe Vera, Holy Basil (Tulsi), and Sandalwood."
        keywords="Organic Ayurveda ingredients, Baali Ayurveda herbs, Bali Ayurveda ingredients, Ashwagandha, Neem, Tulsi, Haldi, Aloe Vera, Sandalwood"
        path="/ingredients"
      />
      
      {/* Page Header */}
      <div className="max-w-3xl mx-auto text-center mb-10 sm:mb-16">
        <div className="flex justify-center items-center gap-2 text-[#d4a373] mb-3">
          <Sparkles size={20} />
          <span className="font-semibold tracking-wider text-sm uppercase">Nature's Best</span>
          <Sparkles size={20} />
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-[#3a5a40] mb-4 sm:mb-6">
          Our Sacred Ingredients
        </h1>
        <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
          We source the finest, purest, and most potent herbs directly from nature. 
          Discover the ancient Ayurvedic ingredients that make our formulations so effective.
        </p>
      </div>

      {/* Ingredients Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-10">
        {ingredients.map((item) => (
          <div 
            key={item.id} 
            className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 group flex flex-col items-center text-center"
          >
            {/* Circular Image Container */}
            <div className="relative w-32 h-32 sm:w-40 sm:h-40 mb-5 sm:mb-6 rounded-full p-2 border-2 border-dashed border-[#a7c957] group-hover:border-[#3a5a40] transition-colors duration-300">
              <img 
                src={item.image} 
                alt={item.name} 
                className="w-full h-full object-cover rounded-full shadow-inner"
              />
              <div className="absolute -bottom-2 -right-2 bg-[#1f4e3b] p-2 rounded-full text-white shadow-md">
                <Leaf size={16} />
              </div>
            </div>

            {/* Ingredient Details */}
            <h3 className="text-2xl font-bold text-gray-800 mb-1">{item.name}</h3>
            <p className="text-[#a7c957] text-sm italic mb-4 font-medium">
              {item.botanicalName}
            </p>
            <p className="text-gray-600 text-sm leading-relaxed">
              {item.benefit}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom Banner */}
      <div className="max-w-7xl mx-auto mt-12 sm:mt-20 bg-[#1f4e3b] rounded-3xl p-6 sm:p-8 md:p-12 text-center text-white shadow-lg relative overflow-hidden">
        {/* Decorative background circle */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full transform -translate-x-1/2 translate-y-1/2 pointer-events-none"></div>
        
        <h2 className="text-2xl md:text-3xl font-bold mb-4 relative z-10">
          Experience the Power of Ayurveda
        </h2>
        <p className="text-white/80 max-w-2xl mx-auto mb-8 relative z-10">
          All our ingredients are ethically sourced, 100% organic, and free from harmful chemicals. 
          Your skin and body deserve nothing but the purest care.
        </p>
        <Link
          to="/shop"
          className="inline-block bg-[#d4a373] hover:bg-[#c39162] text-white px-8 py-3 rounded-full font-medium transition-colors relative z-10 shadow-md"
        >
          Shop Products
        </Link>
      </div>

    </div>
  );
}