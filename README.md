# TicketSwap India

A MERN marketplace for reselling event tickets in Delhi, Noida, Gurugram, Ghaziabad, and Faridabad. Buyers can filter by city and event date. Sellers submit a ticket image and asking price for admin review. The asking price can be up to 10% above the ticket face value.

## Requirements

- Node.js 22 or newer
- npm
- MongoDB Atlas database and a database user
- Cloudinary account
- Razorpay Test Mode API keys

## Environment setup

Create local environment files from the examples if they do not already exist:

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

Fill `server/.env` with the values below. Keep the file private; `.env` files are ignored by Git.

| Variable | Purpose |
| --- | --- |
| `PORT` | Express server port, normally `5000` |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | Atlas connection URI with the database user's URL-encoded password |
| `JWT_SECRET` | Long random secret used to sign access tokens |
| `JWT_EXPIRES_IN` | Access token lifetime, for example `7d` |
| `CLIENT_URL` | Client origin, normally `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `RAZORPAY_KEY_ID` | Razorpay Test Mode key ID; must start with `rzp_test_` |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Mode key secret |
| `SMTP_HOST`, `SMTP_PORT` | Mail server for password reset emails, for example `smtp.gmail.com` and `587` |
| `SMTP_USER`, `SMTP_PASS` | Mail account and app password; if empty in development, the reset link is printed in the server terminal |
| `MAIL_FROM` | Sender address; defaults to `SMTP_USER` |

`client/.env` contains `VITE_API_URL`, normally `http://localhost:5000/api`.

In Atlas, allow the development machine's IP address in the network access list and create a database user with read/write access. Use a database password encoded for URI use when it contains reserved characters.

## Install and run

Run these commands from the `ticketswap` folder. Install each app's dependencies:

```powershell
cd .\server
npm install
cd ..\client
npm install
```

Start the API in one terminal:

```powershell
cd .\server
npm run dev
```

Start the client in a second terminal:

```powershell
cd .\client
npm run dev
```

Open the Vite address shown in the client terminal (normally `http://localhost:5173`). Check the API at `http://localhost:5000/api/health`.

## Admin account

Public registration always creates a regular user. To enable the admin dashboard for a trusted account, change that account's `role` to `admin` using MongoDB Atlas Data Explorer after registration. Do not expose an admin registration endpoint.

## Main API routes

- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/forgot-password`, `/api/auth/reset-password`
- Listings: `/api/listings`, `/api/listings/:id`, `/api/listings/my`
- Orders: `/api/orders`, `/api/orders/my`, `/api/orders/:id`, `/api/orders/verify`
- Admin: `/api/admin/listings`, `/api/admin/listings/:id/approve`, `/api/admin/listings/:id/reject`, `/api/admin/users/:id/ban`, `/api/admin/stats`

The access token is stored in an HTTP-only cookie. The client sends requests with credentials enabled. Razorpay secret credentials remain on the server.

## Manual test checklist

- [ ] `GET /api/health` reports MongoDB connected.
- [ ] Register a user, log in, refresh the page, and log out.
- [ ] Confirm a banned user cannot log in and cannot use protected routes.
- [ ] Register an admin account by changing its role in Atlas; confirm admin routes reject normal users.
- [ ] On the home page and listings page, filter using only location and event date.
- [ ] Submit a ticket with an image, future event date, and asking price no higher than 110% of face value.
- [ ] Confirm a price above the 10% limit is rejected by both client and API.
- [ ] Confirm new listings are pending and do not appear in public search until approved.
- [ ] Approve a listing; confirm it appears in public results with a blurred preview.
- [ ] Edit a listing; confirm it returns to pending review. Delete a listing and confirm its image is removed from Cloudinary.
- [ ] Try to buy your own listing and confirm the API rejects it.
- [ ] In Razorpay Test Mode, try successful, failed, and dismissed checkout flows. Confirm only a verified, captured payment marks an order paid and the listing sold.
- [ ] Confirm unpaid order views show a blurred ticket preview and paid buyer orders show the full image.
- [ ] Confirm the admin dashboard shows counts/revenue, approves and rejects listings, and can ban a user.
- [ ] Set a listing event date in the past in Atlas or a development fixture and confirm the scheduled job marks pending/active listings expired.
- [ ] Check the main pages at desktop and phone widths.

