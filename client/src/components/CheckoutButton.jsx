import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutButton({ listing, quantity }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const sellerId = typeof listing.seller === 'string' ? listing.seller : listing.seller?._id;
  const isSeller = user && sellerId === user.id;

  if (!user) {
    return <Link to="/login" state={{ from: { pathname: window.location.pathname } }} className="mt-6 flex w-full justify-center rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800">Log in to buy</Link>;
  }
  if (isSeller) {
    return <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-800">You can’t buy your own listing.</p>;
  }

  async function startCheckout() {
    setMessage('');
    setLoading(true);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error('Checkout could not load. Check your connection and try again.');

      const orderResponse = await api.post('/orders', { listing: listing._id, quantity });
      const { order, razorpay } = orderResponse.data.data;
      const checkout = new window.Razorpay({
        key: razorpay.keyId,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: 'TicketSwap India',
        description: listing.title,
        order_id: razorpay.orderId,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone,
        },
        theme: { color: '#047857' },
        modal: {
          ondismiss: () => setMessage('Checkout closed. Your order is still pending payment.'),
        },
        handler: async (paymentResponse) => {
          setLoading(true);
          try {
            await api.post('/orders/verify', {
              orderId: order._id,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
            });
            showToast('Payment confirmed. Your ticket image is ready.');
            navigate('/my-orders');
          } catch (error) {
            setMessage(error.response?.data?.message || 'We couldn’t verify your payment yet. Check My Orders before trying again.');
          } finally {
            setLoading(false);
          }
        },
      });
      checkout.on('payment.failed', (event) => {
        setMessage(event.error?.description || 'Payment did not complete. You can try again.');
      });
      checkout.open();
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || 'Could not start checkout. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return <div className="mt-6">
    <button type="button" onClick={startCheckout} disabled={loading} className="flex w-full justify-center rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">{loading ? 'Preparing secure checkout…' : 'Buy ticket'}</button>
    {message && <p role="alert" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{message}</p>}
    <p className="mt-3 text-center text-xs leading-5 text-slate-500">Your ticket image unlocks after payment is confirmed.</p>
  </div>;
}
