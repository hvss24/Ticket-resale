import Razorpay from 'razorpay';

export function getRazorpayKeyId() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !keyId.startsWith('rzp_test_')) {
    const error = new Error('Add valid Razorpay test credentials to server/.env.');
    error.statusCode = 503;
    throw error;
  }
  return keyId;
}

export function getRazorpayClient() {
  const keyId = getRazorpayKeyId();
  return new Razorpay({
    key_id: keyId,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}
