import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '../components/LegalPageLayout';

export default function TermsAndConditions() {
  return (
    <LegalPageLayout
      title="Terms & Conditions"
      subtitle="Please read these Terms & Conditions carefully before accessing, browsing, registering on, or placing an order with Baali Ayurveda."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">1. Introduction &amp; Acceptance</h2>
        <p>
          This website is operated by <strong>Baali Ayurveda</strong>, having its principal place of business at Jind
          Applo Road, Jind, Haryana 126102, India (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;). By
          accessing our website, creating an account, or purchasing products from us, you agree to be bound by these
          Terms &amp; Conditions, together with our{' '}
          <Link to="/privacy-policy" className="text-[#1f4e3b] font-medium underline">
            Privacy Policy
          </Link>
          ,{' '}
          <Link to="/refund-policy" className="text-[#1f4e3b] font-medium underline">
            Refund &amp; Cancellation Policy
          </Link>
          , and{' '}
          <Link to="/shipping-policy" className="text-[#1f4e3b] font-medium underline">
            Shipping &amp; Delivery Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">2. Eligibility &amp; Account Responsibility</h2>
        <p>
          You must be at least 18 years of age (or accessing the site under the supervision of a parent or legal
          guardian) and legally capable of entering into a binding contract under the Indian Contract Act, 1872. You
          are responsible for maintaining the confidentiality of your account credentials and for providing accurate,
          complete contact and shipping information.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">3. Products, Formulations &amp; Wellness Disclaimer</h2>
        <p>
          Baali Ayurveda offers traditional Ayurvedic and herbal personal care, oral care, hair care, skin care, and
          wellness products. Product images are for illustrative purposes, and natural herbal ingredients may show
          minor variations in colour, aroma, or texture between batches.
        </p>
        <p>
          Information on this website is intended solely for general wellness awareness and is not a substitute for
          qualified medical advice, diagnosis, or treatment. Please review the listed ingredients carefully before use
          and consult a qualified healthcare practitioner if you have allergies, are pregnant, nursing, or under
          medication.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">4. Pricing, Taxes &amp; Order Acceptance</h2>
        <p>
          All prices listed on our store are in Indian Rupees (INR / ₹). Applicable GST and delivery charges are
          calculated transparently and displayed at checkout and on your order invoice. All prices and stock availability
          are verified by our server when an order is placed.
        </p>
        <p>
          We reserve the right to decline or cancel any order due to stock unavailability, typographical or pricing
          errors, unserviceable delivery locations, or suspected unauthorized or fraudulent activity. If a cancelled
          order was already paid online, the full amount will be refunded to your original payment source.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">5. Payments &amp; Razorpay Payment Gateway</h2>
        <p>
          We accept online payments via UPI, Credit Cards, Debit Cards, NetBanking, and supported digital wallets
          processed securely through <strong>Razorpay</strong> (a PCI-DSS compliant payment gateway), as well as Cash
          on Delivery (COD) where eligible.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            By selecting an online payment method, you authorize Baali Ayurveda and Razorpay to process the transaction
            amount for your order.
          </li>
          <li>
            Baali Ayurveda does not collect or store your full card number, CVV, banking passwords, or UPI PIN on its
            servers.
          </li>
          <li>
            In case of a payment deduction without order confirmation due to a network or bank timeout, the amount is
            automatically reconciled or refunded to your source account in accordance with Razorpay and banking
            settlement timelines (typically 5–7 business days).
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">6. Shipping, Cancellations &amp; Refunds</h2>
        <p>
          Orders are dispatched and delivered in accordance with our{' '}
          <Link to="/shipping-policy" className="text-[#1f4e3b] font-medium underline">
            Shipping &amp; Delivery Policy
          </Link>
          . Order cancellations, returns, replacements, and refunds are governed strictly by our{' '}
          <Link to="/refund-policy" className="text-[#1f4e3b] font-medium underline">
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">7. Intellectual Property &amp; Prohibited Use</h2>
        <p>
          All trademarks, logos, product names, text, graphics, and imagery on this website belong to Baali Ayurveda
          or its licensors and may not be copied, reproduced, scraped, or commercially exploited without prior written
          permission. You agree not to misuse the platform, attempt unauthorized access, or engage in fraudulent
          transactions or chargeback abuse.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">8. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by applicable Indian law, Baali Ayurveda shall not be liable for any
          indirect, incidental, special, or consequential damages arising from your use of the website or products. Our
          total aggregate liability for any claim related to an order shall not exceed the amount actually paid by you
          for that order.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">9. Governing Law &amp; Dispute Resolution</h2>
        <p>
          These Terms &amp; Conditions are governed by and construed in accordance with the laws of India. Any dispute
          arising out of or in connection with these terms or any transaction on this website shall be subject to the
          exclusive jurisdiction of the competent courts in Jind, Haryana, India.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">10. Changes to Terms &amp; Contact Information</h2>
        <p>
          We may update these Terms &amp; Conditions from time to time; the latest version will always be published on
          this page. For support or grievances, email{' '}
          <a href="mailto:support@baaliayurveda.com" className="text-[#1f4e3b] font-medium underline">
            support@baaliayurveda.com
          </a>{' '}
          or call{' '}
          <a href="tel:+918295066245" className="text-[#1f4e3b] font-medium underline">
            +91 82950 66245
          </a>{' '}
          (Mon–Sat, 9:00 AM – 6:00 PM IST).
        </p>
      </section>
    </LegalPageLayout>
  );
}
