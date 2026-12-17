import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startListingExpiryJob } from './utils/expireListings.js';

const port = Number(process.env.PORT || 5000);

try {
  await connectDB();
  startListingExpiryJob();

  app.listen(port, () => {
    console.log(`TicketSwap India API listening on port ${port}`);
  });
} catch (error) {
  console.error('Unable to start the API:', error.message);
  process.exitCode = 1;
}
