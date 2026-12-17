import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import Seo from '../components/Seo';
import { apiFetch } from '../lib/api';

const initialForm = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Please enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Please enter a valid email';
    if (!form.message.trim()) nextErrors.message = 'Please write a message';
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      setForm(initialForm);
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full px-4 py-3 border rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50 transition-colors ${
      errors[field] ? 'border-red-400' : 'border-gray-200'
    }`;

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-10 sm:py-16 px-4 md:px-12 font-sans">
      <Seo
        title="Contact Baali Ayurveda | Organic Ayurveda Store & Support"
        description="Contact Baali Ayurveda (Bali Ayurveda) at Jind Applo Road, Jind, Haryana or email support@baaliayurveda.com for product guidance and order support."
        keywords="Contact Baali Ayurveda, Bali Ayurveda contact, Baali Ayurveda Jind Haryana, organic ayurveda customer support"
        path="/contact"
      />
      <div className="max-w-3xl mx-auto text-center mb-10 sm:mb-16">
        <h1 className="text-3xl md:text-5xl font-bold text-[#3a5a40] mb-4 sm:mb-6">Get in Touch</h1>
        <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
          Have a question about our Ayurvedic products or need help choosing the right remedy? We're here to
          guide you on your wellness journey.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-start">
        <div className="space-y-6 sm:space-y-8">
          <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-sm border border-gray-100 flex items-start gap-4 sm:gap-6 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#e9f0d3] rounded-full flex items-center justify-center shrink-0 text-[#1f4e3b]">
              <MapPin size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">Our Store</h3>
              <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
                Baali Ayurveda,<br />
                Jind Applo Road,<br />
                Jind, Haryana 126102, India
              </p>
            </div>
          </div>

          <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-sm border border-gray-100 flex items-start gap-4 sm:gap-6 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#e9f0d3] rounded-full flex items-center justify-center shrink-0 text-[#1f4e3b]">
              <Phone size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">Call Us</h3>
              <p className="text-gray-600 mb-1 text-sm sm:text-base">
                <a href="tel:+918295066245" className="hover:text-[#1f4e3b]">
                  +91 82950 66245
                </a>
              </p>
              <p className="text-gray-600 text-sm sm:text-base">Customer support & product guidance</p>
              <p className="text-sm text-[#a7c957] mt-2 font-medium">Mon - Sat (9:00 AM to 6:00 PM)</p>
            </div>
          </div>

          <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-sm border border-gray-100 flex items-start gap-4 sm:gap-6 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#e9f0d3] rounded-full flex items-center justify-center shrink-0 text-[#1f4e3b]">
              <Mail size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">Email Us</h3>
              <p className="text-gray-600 mb-1 text-sm sm:text-base">
                <a href="mailto:support@baaliayurveda.com" className="hover:text-[#1f4e3b] break-all">
                  support@baaliayurveda.com
                </a>
              </p>
              <p className="text-gray-600 text-sm sm:text-base">We usually reply within 24 hours.</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-8 md:p-10 rounded-3xl shadow-md border border-gray-100">
          <h2 className="text-2xl font-bold text-[#3a5a40] mb-6">Send us a Message</h2>

          {submitted ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Message sent</h3>
              <p className="text-sm text-gray-500 mb-6">
                Thank you for reaching out. Our team will get back to you soon.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-sm font-semibold text-[#1f4e3b] hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  className={inputClass('name')}
                />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className={inputClass('email')}
                />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="How can we help you?"
                  className={inputClass('subject')}
                />
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows="5"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Write your message here..."
                  className={`${inputClass('message')} resize-none`}
                ></textarea>
                {errors.message && <p className="text-xs text-red-500 mt-1">{errors.message}</p>}
              </div>

              {submitError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1f4e3b] hover:bg-[#3a5a40] disabled:opacity-60 disabled:cursor-not-allowed text-white py-4 rounded-xl font-medium transition-colors shadow-md flex items-center justify-center gap-2"
              >
                {submitting ? 'Sending...' : 'Send Message'} <Send size={18} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
