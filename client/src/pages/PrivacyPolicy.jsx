import React from 'react';
import LegalPageLayout from '../components/LegalPageLayout';

export default function PrivacyPolicy() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="How Baali Ayurveda collects, uses, stores, and safeguards your personal and payment information."
      canonicalPath="/privacy-policy"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">1. Information We Collect</h2>
        <p>When you visit, register, place an order, or submit an inquiry on Baali Ayurveda, we may collect:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Identity &amp; Contact Details:</strong> Full name, email address, phone number, and delivery/billing
            addresses.
          </li>
          <li>
            <strong>Order &amp; Transaction Information:</strong> Purchased items, order totals, GST/invoice records,
            payment method, and payment gateway reference IDs (such as Razorpay order and payment IDs).
          </li>
          <li>
            <strong>Technical &amp; Session Data:</strong> Essential browser storage (shopping cart, session token) and
            server security logs (IP address, request timestamps) used for fraud prevention and rate limiting.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">2. How We Use Your Information</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>To process, confirm, pack, ship, and deliver your orders and generate tax/thermal invoices.</li>
          <li>To verify your account (via email OTP), prevent unauthorized access, and detect payment fraud.</li>
          <li>To send transactional order updates, shipping notifications, and customer support responses.</li>
          <li>To send promotional offers only if you have opted in (you may opt out anytime).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">3. Payment Processing via Razorpay</h2>
        <p>
          Online payments on Baali Ayurveda are processed through <strong>Razorpay Software Private Limited</strong>.
          When you pay via UPI, debit/credit card, netbanking, or wallet, your sensitive financial credentials are
          encrypted and transmitted directly to Razorpay in compliance with PCI-DSS standards. Baali Ayurveda never
          stores your card number, CVV, bank login, or UPI PIN. You can review Razorpay&apos;s privacy practices on
          Razorpay&apos;s official website.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">4. Data Sharing &amp; Disclosure</h2>
        <p>We do not sell or rent your personal data. We share necessary information only with:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Payment Gateway (Razorpay):</strong> To authorize payments, verify signatures, and process refunds.
          </li>
          <li>
            <strong>Courier &amp; Logistics Partners:</strong> Name, phone number, and delivery address strictly to
            deliver your shipment.
          </li>
          <li>
            <strong>Legal Authorities:</strong> Where disclosure is required by applicable Indian law, court order, or
            tax/regulatory compliance.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">5. Data Security &amp; Retention</h2>
        <p>
          We use HTTPS encryption, hashed passwords, signed authentication tokens, and strict access controls to protect
          your information. Account and order records are retained as long as necessary to provide services and comply
          with Indian tax and accounting laws.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#1f4e3b]">6. Your Rights &amp; Grievance Officer</h2>
        <p>
          In accordance with the Information Technology Act, 2000 and applicable Indian data protection rules, you may
          request access to, correction of, or deletion of your personal data (subject to statutory record-keeping
          obligations) by contacting our Grievance Officer:
        </p>
        <p>
          <strong>Grievance Officer — Baali Ayurveda</strong>
          <br />
          Address: Jind Applo Road, Jind, Haryana 126102, India
          <br />
          Email:{' '}
          <a href="mailto:support@baaliayurveda.com" className="text-[#1f4e3b] font-medium underline">
            support@baaliayurveda.com
          </a>
          <br />
          Phone:{' '}
          <a href="tel:+918295066245" className="text-[#1f4e3b] font-medium underline">
            +91 82950 66245
          </a>
        </p>
      </section>
    </LegalPageLayout>
  );
}
