require('dotenv').config({ path: '../.env' });
const sendEmail = require('../utils/sendEmail');

(async () => {
    console.log('Testing Email Configuration...');
    console.log('Host:', process.env.EMAIL_HOST);
    console.log('User:', process.env.EMAIL_USER);
    console.log('Port:', process.env.EMAIL_PORT);

    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER) {
        console.error('ERROR: EMAIL_HOST or EMAIL_USER not set in .env');
        process.exit(1);
    }

    try {
        const result = await sendEmail({
            to: process.env.EMAIL_USER, // Send to self
            subject: 'SMTP Test',
            text: 'If you see this, SMTP is working correctly.',
        });
        console.log('SUCCESS: Email sent!', result);
    } catch (err) {
        console.error('FAILURE: Could not send email.', err);
    }
})();
