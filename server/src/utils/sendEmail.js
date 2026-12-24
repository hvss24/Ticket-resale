import nodemailer from 'nodemailer';

export async function sendPasswordResetEmail(user, resetUrl) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, NODE_ENV } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    // Lets you test locally without an email account. Never log links in production.
    if (NODE_ENV === 'development') {
      console.log(`Password reset link for ${user.email}: ${resetUrl}`);
      return;
    }
    throw new Error('SMTP settings are missing from server/.env.');
  }

  const port = Number(SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: MAIL_FROM || SMTP_USER,
    to: user.email,
    subject: 'Reset your TicketSwap India password',
    text: `Hi ${user.name},\n\nUse this link to set a new password. It works once and expires in 30 minutes.\n\n${resetUrl}\n\nIf you did not ask for this, you can ignore this email.`,
  });
}
