/**
 * ═══════════════════════════════════════════════════════
 *  Ashraf Hussan Babor — Portfolio Contact Form Backend
 *  Stack: Node.js + Express + Nodemailer
 * ═══════════════════════════════════════════════════════
 *
 *  SETUP INSTRUCTIONS
 *  ──────────────────
 *  1. Install dependencies:
 *       npm install
 *
 *  2. Create a .env file in the same folder:
 *       PORT=3001
 *       EMAIL_USER=ashrafhussanmailofficial@gmail.com
 *       EMAIL_PASS=your_gmail_app_password_here
 *       RECIPIENT_EMAIL=ashrafhussanmailofficial@gmail.com
 *
 *  3. Gmail App Password setup (required — normal password won't work):
 *       → Go to https://myaccount.google.com/security
 *       → Enable 2-Step Verification
 *       → Go to "App passwords" → Generate one for "Mail"
 *       → Paste that 16-char code as EMAIL_PASS in .env
 *
 *  4. Run the server:
 *       node server.js
 *         or for auto-restart on changes:
 *       npx nodemon server.js
 *
 *  5. In your portfolio HTML, the form already points to:
 *       http://localhost:3001/api/contact
 *     For production, deploy to Render/Railway/Vercel and
 *     update the API_URL constant in the HTML.
 * ═══════════════════════════════════════════════════════
 */

require('dotenv').config();
const express    = require('express');
const nodemailer = require('nodemailer');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──────────────────────────────────────────
app.use(express.json());
app.use(cors({
  origin: '*', // Lock this down to your domain in production
  methods: ['POST', 'GET'],
}));

// Rate limit: max 5 contact requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many messages sent. Please try again in 15 minutes.' },
});

// ── Nodemailer Transporter ──────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify connection on startup
transporter.verify((error) => {
  if (error) {
    console.error('❌ Email transporter error:', error.message);
    console.error('   Check your EMAIL_USER and EMAIL_PASS in .env');
  } else {
    console.log('✅ Email transporter ready — connected to Gmail');
  }
});

// ── POST /api/contact ───────────────────────────────────
app.post('/api/contact', limiter, async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Server-side validation
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Invalid email address.' });
  }
  if (message.trim().length < 10) {
    return res.status(400).json({ success: false, message: 'Message too short.' });
  }

  // ── Email to Ashraf (notification) ─────────────────
  const toAshraf = {
    from:    `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
    to:      process.env.RECIPIENT_EMAIL,
    replyTo: email,
    subject: `📩 Portfolio Message: ${subject}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#0d0f18;color:#f0f0f4;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#60efff,#a78bfa,#f472b6);padding:3px;">
          <div style="background:#0d0f18;padding:2rem 2.5rem;border-radius:10px;">
            <h1 style="font-size:1.4rem;font-weight:700;margin-bottom:0.3rem;color:#f0f0f4;">
              New Portfolio Message
            </h1>
            <p style="color:rgba(240,240,244,0.5);font-size:0.85rem;margin:0;">
              From your portfolio contact form
            </p>
          </div>
        </div>

        <div style="padding:2rem 2.5rem;">
          <table style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="padding:0.8rem 0;border-bottom:1px solid rgba(255,255,255,0.08);color:rgba(240,240,244,0.45);font-size:0.8rem;width:100px;">NAME</td>
              <td style="padding:0.8rem 0;border-bottom:1px solid rgba(255,255,255,0.08);font-weight:600;">${escapeHtml(name)}</td>
            </tr>
            <tr>
              <td style="padding:0.8rem 0;border-bottom:1px solid rgba(255,255,255,0.08);color:rgba(240,240,244,0.45);font-size:0.8rem;">EMAIL</td>
              <td style="padding:0.8rem 0;border-bottom:1px solid rgba(255,255,255,0.08);">
                <a href="mailto:${escapeHtml(email)}" style="color:#60efff;">${escapeHtml(email)}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:0.8rem 0;border-bottom:1px solid rgba(255,255,255,0.08);color:rgba(240,240,244,0.45);font-size:0.8rem;">SUBJECT</td>
              <td style="padding:0.8rem 0;border-bottom:1px solid rgba(255,255,255,0.08);">${escapeHtml(subject)}</td>
            </tr>
          </table>

          <div style="margin-top:1.5rem;">
            <p style="color:rgba(240,240,244,0.45);font-size:0.8rem;letter-spacing:1px;text-transform:uppercase;margin-bottom:0.6rem;">MESSAGE</p>
            <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:1.2rem;font-size:0.9rem;line-height:1.7;color:#f0f0f4;">
              ${escapeHtml(message).replace(/\n/g, '<br>')}
            </div>
          </div>

          <div style="margin-top:2rem;text-align:center;">
            <a href="mailto:${escapeHtml(email)}?subject=Re: ${encodeURIComponent(subject)}"
               style="display:inline-block;padding:0.75rem 2rem;background:linear-gradient(135deg,#60efff,#a78bfa);color:#08090d;font-weight:700;border-radius:100px;text-decoration:none;font-size:0.85rem;">
              Reply to ${escapeHtml(name)} →
            </a>
          </div>
        </div>

        <div style="padding:1rem 2.5rem;border-top:1px solid rgba(255,255,255,0.06);text-align:center;color:rgba(240,240,244,0.25);font-size:0.72rem;">
          Ashraf Hussan Babor · Portfolio Contact Form · London 2025
        </div>
      </div>
    `,
  };

  // ── Auto-reply to sender ────────────────────────────
  const toSender = {
    from:    `"Ashraf Hussan Babor" <${process.env.EMAIL_USER}>`,
    to:      email,
    subject: `Thanks for reaching out, ${name}! 👋`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0d0f18;color:#f0f0f4;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#60efff,#a78bfa,#f472b6);padding:3px;">
          <div style="background:#0d0f18;padding:2rem 2.5rem;border-radius:10px;">
            <h1 style="font-size:1.3rem;font-weight:700;color:#f0f0f4;">
              Hey ${escapeHtml(name)}! 👋
            </h1>
            <p style="color:rgba(240,240,244,0.5);font-size:0.85rem;margin-top:0.3rem;">
              Thanks for getting in touch.
            </p>
          </div>
        </div>

        <div style="padding:2rem 2.5rem;">
          <p style="line-height:1.75;color:rgba(240,240,244,0.75);margin-bottom:1.2rem;">
            I've received your message regarding <strong style="color:#a78bfa;">"${escapeHtml(subject)}"</strong> 
            and will get back to you as soon as possible — usually within 24–48 hours.
          </p>

          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:1.2rem;margin-bottom:1.5rem;">
            <p style="color:rgba(240,240,244,0.4);font-size:0.72rem;letter-spacing:1px;text-transform:uppercase;margin-bottom:0.5rem;">Your message:</p>
            <p style="font-size:0.85rem;line-height:1.65;color:rgba(240,240,244,0.6);">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
          </div>

          <p style="font-size:0.85rem;color:rgba(240,240,244,0.6);line-height:1.7;">
            In the meantime, feel free to connect with me on 
            <a href="https://www.linkedin.com/in/ahbabor12/" style="color:#60efff;">LinkedIn</a> 
            or explore my work on 
            <a href="https://github.com/ashrafhussan" style="color:#60efff;">GitHub</a>.
          </p>

          <p style="margin-top:1.5rem;font-size:0.9rem;color:#f0f0f4;">
            Best regards,<br>
            <strong style="background:linear-gradient(135deg,#60efff,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
              Ashraf Hussan Babor
            </strong><br>
            <span style="color:rgba(240,240,244,0.4);font-size:0.8rem;">AI Data Analyst · London, UK</span>
          </p>
        </div>

        <div style="padding:1rem 2.5rem;border-top:1px solid rgba(255,255,255,0.06);text-align:center;color:rgba(240,240,244,0.25);font-size:0.72rem;">
          MSc Distinction (80.34%) · IEEE Published · Azure AZ-900
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(toAshraf);
    await transporter.sendMail(toSender);

    console.log(`✉️  Contact form: "${name}" <${email}> — "${subject}"`);
    res.json({
      success: true,
      message: `Message sent! I'll reply to ${email} within 48 hours. You've also been sent a confirmation.`,
    });
  } catch (err) {
    console.error('❌ Failed to send email:', err.message);
    res.status(500).json({
      success: false,
      message: 'Failed to send email. Please try emailing directly: ashrafhussanmailofficial@gmail.com',
    });
  }
});

// ── Health check ────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Start ───────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Portfolio backend running on http://localhost:${PORT}`);
  console.log(`   Contact endpoint: POST http://localhost:${PORT}/api/contact`);
  console.log(`   Health check:     GET  http://localhost:${PORT}/api/health\n`);
});

// ── Helpers ─────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
