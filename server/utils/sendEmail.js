const nodemailer = require("nodemailer");

const sendEmail = async (to, subject, html) => {
  console.log('=== Starting sendEmail ===');
  console.log('Environment:', {
    NODE_ENV: process.env.NODE_ENV,
    EMAIL_HOST: process.env.EMAIL_HOST ? 'Set' : 'Not set',
    EMAIL_PORT: process.env.EMAIL_PORT || 'Not set',
    EMAIL_USER: process.env.EMAIL_USER ? 'Set' : 'Not set',
    EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'Not set'
  });

  try {
    console.log('Validating recipient email...');
    if (!to) {
      throw new Error('No recipient email address provided');
    }
    
    const recipient = to.toString().trim();
    console.log('Recipient email validated:', recipient);
    
    console.log('Creating SMTP transporter...');
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587', 10),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS?.trim(),
      },
      tls: {
        rejectUnauthorized: false // Only for development
      },
      debug: true, // Enable debug output
      logger: true // Enable logging
    });

    console.log('Verifying SMTP connection...');
    await transporter.verify(function(error, success) {
      if (error) {
        console.error('SMTP Connection verification failed:', error);
        throw error;
      } else {
        console.log('SMTP Server is ready to take our messages');
      }
    });

    console.log('Preparing email message...');
    const mailOptions = {
      from: `"Maxlence" <${process.env.EMAIL_USER}>`,
      to: recipient,
      subject: subject,
      html: html,
    };
    console.log('Mail options:', JSON.stringify({
      ...mailOptions,
      html: mailOptions.html ? 'HTML content present' : 'No HTML content'
    }, null, 2));

    console.log('Sending email...');
    const info = await transporter.sendMail(mailOptions);
    
    console.log('Email sent successfully:', {
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      pending: info.pending,
      response: info.response,
      envelope: info.envelope
    });
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }
    
    return info;
  } catch (error) {
    console.error('Email sending failed:', {
      error: error.message,
      stack: error.stack,
      env: {
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        user: process.env.EMAIL_USER ? 'Set' : 'Not set',
        pass: process.env.EMAIL_PASS ? 'Set' : 'Not set'
      }
    });
    throw error; // Re-throw to be caught by the caller
  }
};

module.exports = sendEmail;
