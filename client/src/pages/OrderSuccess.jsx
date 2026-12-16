import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, PackageCheck, Truck } from 'lucide-react';
import { formatPrice } from '../data/products';

const paymentLabels = {
  cod: 'Cash on Delivery',
  razorpay: 'Online Payment (Razorpay)',
  online: 'Online Payment (Razorpay)',
  upi: 'Online Payment (Razorpay - UPI)',
  card: 'Online Payment (Razorpay - Card)',
};

const readOrder = () => {
  try {
    const raw = localStorage.getItem('baali-last-order');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function OrderSuccess() {
  const order = readOrder();

  if (!order) {
    return (
      <div className="min-h-[60vh] bg-[#fcfaf8] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <PackageCheck size={40} className="text-[#a7c957]" />
        <h1 className="text-2xl font-bold text-gray-800">No recent order found</h1>
        <p className="text-gray-500 max-w-sm">Place an order to see your confirmation and order details here.</p>
        <Link
          to="/shop"
          className="bg-[#1f4e3b] hover:bg-[#153629] text-white px-8 py-3 rounded-full text-sm font-medium transition-colors"
        >
          Shop Products
        </Link>
      </div>
    );
  }

  const orderDate = new Date(order.date || order.createdAt || Date.now());
  const deliveryDate = new Date(orderDate);
  deliveryDate.setDate(deliveryDate.getDate() + 4);
  const formattedDelivery = deliveryDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const customer = order.customer || {
    firstName: order.shippingAddress?.fullName?.split(' ')[0] || 'Customer',
    lastName: order.shippingAddress?.fullName?.split(' ').slice(1).join(' ') || '',
    address: order.shippingAddress?.addressLine1 || '',
    city: order.shippingAddress?.city || '',
    state: order.shippingAddress?.state || '',
    pincode: order.shippingAddress?.pincode || '',
    phone: order.shippingAddress?.phone || '',
  };

  const displayOrderId = order.orderNumber || order.id || order._id;
  const displayShipping = order.shipping ?? order.shippingFee ?? 0;
  const displayTotal = order.total ?? order.totalAmount ?? 0;
  const displayPayment = order.payment || order.paymentChannel || order.paymentMethod || 'razorpay';

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-8 sm:py-12 px-4 md:px-12 font-sans">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={36} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#3a5a40]">Order Confirmed</h1>
          <p className="text-gray-500 mt-2">
            Thank you, {customer.firstName}! Your order has been placed successfully.
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Order ID: <span className="font-semibold text-[#1f4e3b]">{displayOrderId}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="bg-[#1f4e3b] text-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Truck size={20} className="text-[#a7c957]" />
              <span className="text-sm">Estimated delivery</span>
            </div>
            <span className="font-semibold">{formattedDelivery}</span>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-gray-800 mb-3">Items</h2>
              <div className="space-y-3">
                {(order.items || []).map((item, idx) => {
                  const qty = item.qty ?? item.quantity ?? 1;
                  return (
                    <div key={item.id || item._id || idx} className="flex items-center gap-3">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 object-contain bg-[#f9f8f4] rounded-lg mix-blend-multiply"
                        />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{item.nameHi || item.name}</p>
                        <p className="text-xs text-gray-500">Qty {qty}</p>
                      </div>
                      <span className="text-sm font-semibold text-gray-800">
                        {formatPrice(item.price * qty)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h2 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <MapPin size={16} className="text-[#a7c957]" /> Shipping to
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {customer.firstName} {customer.lastName}
                  <br />
                  {customer.address}
                  <br />
                  {customer.city}, {customer.state} - {customer.pincode}
                  <br />
                  {customer.phone}
                </p>
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-800 mb-2">Payment</h2>
                <p className="text-sm text-gray-600">{paymentLabels[displayPayment] ?? displayPayment}</p>
                {order.razorpayPaymentId && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    Payment ID: <span className="font-mono text-gray-700">{order.razorpayPaymentId}</span>
                  </p>
                )}
                <div className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Shipping</span>
                    <span>{displayShipping === 0 ? 'Free' : formatPrice(displayShipping)}</span>
                  </div>
                  {Number(order.gstAmount) > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>GST</span>
                      <span>{formatPrice(order.gstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-gray-900 pt-1">
                    <span>Total</span>
                    <span>{formatPrice(displayTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-8">
          <Link
            to="/shop"
            className="flex-1 bg-[#1f4e3b] hover:bg-[#153629] text-white text-center py-3 rounded-full font-medium transition-colors"
          >
            Continue Shopping
          </Link>
          <Link
            to="/account"
            className="flex-1 border border-[#1f4e3b] text-[#1f4e3b] text-center py-3 rounded-full font-medium hover:bg-[#f4f7ea] transition-colors"
          >
            View Account
          </Link>
        </div>
      </div>
    </div>
  );
}
