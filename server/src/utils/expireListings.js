import cron from 'node-cron';
import Listing from '../models/Listing.js';

export async function expirePastListings() {
  const result = await Listing.updateMany(
    {
      status: { $in: ['pending', 'active'] },
      eventDate: { $lte: new Date() },
    },
    { $set: { status: 'expired' } },
  );

  if (result.modifiedCount > 0) {
    console.log(`Expired ${result.modifiedCount} past ticket listing(s).`);
  }

  return result.modifiedCount;
}

export function startListingExpiryJob() {
  return cron.schedule('0 * * * *', () => {
    expirePastListings().catch((error) => {
      console.error('Listing expiry job failed:', error.message);
    });
  });
}
