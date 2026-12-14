import React from 'react';
import LegalPageLayout from '../components/LegalPageLayout';

export default function RefundPolicy() {
  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      subtitle="Clear guidelines for order cancellations, 7-day returns/replacements, and Razorpay refund timelines."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">1. Order Cancellation</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            You may request cancellation of an order <strong>before it is dispatched</strong> by emailing{' '}
            <a href="mailto:support@baaliayurveda.com" className="text-[#1f4e3b] font-medium underline">
              support@baaliayurveda.com
            </a>{' '}
            or calling{' '}
            <a href="tel:+918295066245" className="text-[#1f4e3b] font-medium underline">
              +91 82950 66245
            </a>{' '}
            with your Order Number.
          </li>
          <li>
            Once an order has been marked <strong>Shipped</strong> or handed over to the courier partner, it cannot be
            cancelled.
          </li>
          <li>
            For prepaid orders cancelled before dispatch (or cancelled by Baali Ayurveda due to stock unavailability), a
            100% refund is initiated to your original payment method.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">2. 7-Day Return &amp; Replacement Eligibility</h2>
        <p>
          We stand behind the purity and quality of our Ayurvedic products. You may request a return, replacement, or
          refund within <strong>7 days of delivery</strong> if:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>The product arrived damaged, leaking, broken, or with a tampered seal.</li>
          <li>You received the wrong product, variant, or missing items from your order.</li>
          <li>The product delivered is past its expiry date or exhibits a verified manufacturing defect.</li>
        </ul>
        <p>
          For transit damage or missing-item claims, please notify us within <strong>48 hours of delivery</strong> with
          clear photos or a short unboxing video showing the shipping label and product condition.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">3. Non-Returnable Items</h2>
        <p>
          Due to hygiene and safety standards for personal care and consumable Ayurvedic remedies, products that have
          been opened, used, altered, or returned without original packaging/seals are not eligible for return unless
          proven defective on arrival.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">4. Refund Processing &amp; Timelines</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Online Payments (Razorpay — UPI, Cards, NetBanking, Wallets):</strong> Once your cancellation or
            return is approved and inspected, the refund is initiated within <strong>2–3 business days</strong> and
            typically credited to your original payment source within <strong>5–7 business days</strong>, depending on
            your bank or card issuer.
          </li>
          <li>
            <strong>Cash on Delivery (COD) Orders:</strong> Approved refunds for COD orders are transferred via UPI or
            NEFT/IMPS bank transfer within <strong>5–7 business days</strong> after collecting verified bank/UPI
            details.
          </li>
        </ul>
      </section>
    </LegalPageLayout>
  );
}
