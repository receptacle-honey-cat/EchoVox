const nodemailer = require('nodemailer');

let transporter = null;
let etherealAccount = null;

async function getTransporter() {
  if (transporter) return transporter;

  // 1. Check for real Gmail App Password credentials
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
    console.log('📧 Using Gmail SMTP with account:', process.env.GMAIL_USER);
    return transporter;
  }

  // 2. Check for generic custom SMTP credentials
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('📧 Using Custom SMTP Host:', process.env.SMTP_HOST);
    return transporter;
  }

  // 3. Fallback: Ethereal test SMTP account (generates live test inbox URLs)
  try {
    etherealAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: etherealAccount.user,
        pass: etherealAccount.pass,
      },
    });
    console.log('📬 Initialized Ethereal Test Email account:', etherealAccount.user);
    console.log('💡 To deliver real emails to your Gmail inbox, add GMAIL_USER and GMAIL_APP_PASSWORD in server/.env');
    return transporter;
  } catch (err) {
    console.warn('⚠️ Could not create Ethereal account, falling back to simulated console mailer:', err.message);
    transporter = {
      sendMail: async (mailOptions) => {
        console.log('\n=========================================');
        console.log('📩 SIMULATED EMAIL INBOX NOTIFICATION');
        console.log(`To: ${mailOptions.to}`);
        console.log(`Subject: ${mailOptions.subject}`);
        console.log('=========================================\n');
        return { messageId: 'simulated-' + Date.now() };
      },
    };
    return transporter;
  }
}

/**
 * Send OTP verification email
 */
async function sendOtpEmail(toEmail, otp, action, payload = {}) {
  const transport = await getTransporter();

  let actionTitle = 'Security Verification';
  let actionDescription = 'Please use the One-Time Password (OTP) below to complete your requested action.';

  if (action === 'upload_audio') {
    actionTitle = '🎙️ Audio Tweet Publishing Verification';
    actionDescription = 'You requested to publish a new Audio Tweet on EchoVox. Enter the 6-digit verification code below to authorize your audio upload:';
  } else if (action === 'change_language') {
    const langName = payload.languageName || payload.language || 'new language';
    actionTitle = '🌐 Language Preference Change Verification';
    actionDescription = `You requested to change your platform language to <strong>${langName}</strong>. Enter the 6-digit verification code below to confirm this change:`;
  }

  const fromSender = process.env.GMAIL_USER 
    ? `"EchoVox Audio Tweet Platform" <${process.env.GMAIL_USER}>` 
    : `"EchoVox Platform" <noreply@echovox.app>`;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${actionTitle}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
        .container { max-width: 540px; margin: 0 auto; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid #334155; border-radius: 16px; padding: 32px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5); }
        .logo { font-size: 24px; font-weight: 800; color: #38bdf8; text-align: center; margin-bottom: 24px; letter-spacing: -0.5px; }
        .title { font-size: 20px; font-weight: 700; color: #ffffff; text-align: center; margin-bottom: 12px; }
        .desc { font-size: 15px; line-height: 1.6; color: #94a3b8; text-align: center; margin-bottom: 28px; }
        .otp-box { background: #0284c7; background: linear-gradient(135deg, #0284c7 0%, #6366f1 100%); border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 28px; }
        .otp-code { font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #ffffff; text-shadow: 0 2px 10px rgba(0,0,0,0.3); font-family: 'Courier New', monospace; }
        .warning { font-size: 13px; color: #f59e0b; background: rgba(245, 158, 11, 0.1); border-left: 3px solid #f59e0b; padding: 12px; border-radius: 6px; margin-bottom: 24px; }
        .footer { font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #334155; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">🎙️ EchoVox</div>
        <div class="title">${actionTitle}</div>
        <div class="desc">${actionDescription}</div>
        
        <div class="otp-box">
          <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #e0f2fe; margin-bottom: 6px;">Your 6-Digit One-Time Password</div>
          <div class="otp-code">${otp}</div>
        </div>

        <div class="warning">
          ⏱️ <strong>Note:</strong> This verification code expires in <strong>10 minutes</strong>. Never share this code with anyone.
        </div>

        <div class="footer">
          This is an automated security verification email from EchoVox Audio Tweet Platform.<br>
          If you did not request this OTP, you can safely ignore this email.
        </div>
      </div>
    </body>
    </html>
  `;

  const textContent = `${actionTitle}\n\n${actionDescription}\n\nYour OTP Verification Code: ${otp}\n\nThis code expires in 10 minutes. If you did not request this, please ignore this email.`;

  try {
    const info = await transport.sendMail({
      from: fromSender,
      to: toEmail,
      subject: `[EchoVox] ${otp} is your verification code for ${action === 'upload_audio' ? 'Audio Tweet' : 'Language Change'}`,
      text: textContent,
      html: htmlContent,
    });

    console.log(`✅ OTP email sent to ${toEmail}. Message ID: ${info.messageId}`);
    
    // If using Ethereal, log preview link
    if (etherealAccount && nodemailer.getTestMessageUrl) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log(`🔗 [Ethereal Preview URL]: ${previewUrl}`);
    }

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send OTP email:', error);
    // Log simulated OTP for developer convenience in case SMTP is blocked by local network
    console.log(`🔑 [DEVELOPER FALLBACK OTP FOR ${toEmail}]: ${otp}`);
    return { success: true, fallback: true, error: error.message };
  }
}

module.exports = {
  getTransporter,
  sendOtpEmail,
};
