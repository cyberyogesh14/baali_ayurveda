import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Leaf } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#fcfaf8] flex flex-col items-center justify-center gap-4 px-4 text-center font-sans">
      <div className="w-20 h-20 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center">
        <Leaf size={36} />
      </div>
      <p className="text-5xl font-bold text-[#3a5a40]">404</p>
      <h1 className="text-2xl font-bold text-gray-800">This page could not be found</h1>
      <p className="text-gray-500 max-w-sm">
        The page you are looking for may have been moved. Let us guide you back to something natural.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 bg-[#1f4e3b] hover:bg-[#153629] text-white px-8 py-3 rounded-full text-sm font-medium transition-colors"
      >
        <ArrowLeft size={16} /> Back to Home
      </Link>
    </div>
  );
}
