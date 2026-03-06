// Consolidated sendEmail utility
const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // Use configured SMTP settings or fall back to Mailtrap/Ethereal defaults for dev
  let transporter;
  const useSmtp = process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS;

  if (useSmtp) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT || 587,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      secure: process.env.EMAIL_SECURE === 'true',
      tls: {
        rejectUnauthorized: false
      }
    });
  } else {
    // Fallback to Ethereal for development
    console.log('SMTP not fully configured, creating Ethereal test account...');
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  const message = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  const info = await transporter.sendMail(message);
  console.log(`Message sent: ${info.messageId}`);

  if (nodemailer.getTestMessageUrl) {
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log(`Ethereal Preview URL: ${preview}`);
  }

  return info;
};

module.exports = sendEmail;
