import React from 'react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/products';
import LegalPageLayout from '../components/LegalPageLayout';

export default function ShippingPolicy() {
  const { freeShippingThreshold, deliveryFee } = useCart();

  return (
    <LegalPageLayout
      title="Shipping & Delivery Policy"
      subtitle="Dispatch timelines, delivery coverage across India, and shipping fee details for Baali Ayurveda orders."
      canonicalPath="/shipping-policy"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">1. Order Processing &amp; Dispatch</h2>
        <p>
          All confirmed orders are carefully packed at our facility in Jind, Haryana and dispatched within{' '}
          <strong>1–2 business days</strong> (Monday to Saturday, excluding national and state public holidays).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">2. Estimated Delivery Timeline</h2>
        <p>
          We deliver across India through trusted courier partners. Estimated delivery times from the date of
          dispatch are:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Haryana &amp; Delhi NCR:</strong> 2–4 business days
          </li>
          <li>
            <strong>Metro Cities &amp; Major Towns:</strong> 3–5 business days
          </li>
          <li>
            <strong>Rest of India &amp; Remote PIN Codes:</strong> 5–7 business days
          </li>
        </ul>
        <p className="text-xs text-gray-500">
          Note: Deliveries may occasionally experience delays due to weather, regional restrictions, or courier
          disruptions beyond our control.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">3. Shipping Charges</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            Orders of <strong>{formatPrice(freeShippingThreshold)}</strong> or more qualify for{' '}
            <strong>Free Shipping</strong> across India.
          </li>
          <li>
            Orders below {formatPrice(freeShippingThreshold)} carry a standard shipping fee of{' '}
            <strong>{deliveryFee > 0 ? formatPrice(deliveryFee) : '₹0 (Free)'}</strong>, displayed clearly before
            payment at checkout.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">4. Address Accuracy &amp; Undelivered Shipments</h2>
        <p>
          Please ensure your shipping address, landmark, PIN code, and active phone number are entered accurately at
          checkout. If a package is returned to us due to an incorrect address or repeated unavailability of the
          recipient, our support team will contact you to arrange re-dispatch (additional courier fees may apply) or
          process a refund minus two-way shipping charges for prepaid orders.
        </p>
      </section>
    </LegalPageLayout>
  );
}
