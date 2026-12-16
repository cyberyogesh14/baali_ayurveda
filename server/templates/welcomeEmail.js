const { escapeHtml, styles, layout, primaryClientUrl } = require('./shared');

const welcomeEmail = ({ name, marketingConsent = false }) => {
  const body = `
    <h1 style="${styles.h1}">Welcome to Baali Ayurveda, ${escapeHtml(name)}!</h1>
    <p style="${styles.p}">
      Thanks for creating your account. Discover pure Ayurvedic care crafted with
      selected natural herbs for your daily routine.
    </p>
    <div style="${styles.infoBox}">
      <p style="margin:0 0 6px;font-size:14px;color:#334155;">
        <strong>100% Natural Ingredients</strong>
      </p>
      <p style="margin:0 0 6px;font-size:14px;color:#334155;">
        <strong>Inspired by Traditional Ayurveda</strong>
      </p>
      <p style="margin:0;font-size:14px;color:#334155;">
        Oral Care, Bath &amp; Body, Hair Care, Skin Care, and Daily Wellness.
      </p>
    </div>
    <p style="${styles.p}">
      ${marketingConsent
        ? 'You have also signed up for wellness tips, offers and new product updates. You can opt out anytime from your profile.'
        : 'Want wellness tips, offers and new product updates? You can opt in anytime from your profile.'}
    </p>
    <p style="margin:24px 0;">
      <a href="${escapeHtml(primaryClientUrl())}/shop" style="${styles.button}">Explore Store</a>
    </p>
    <p style="${styles.p}">Warm regards,<br />The Baali Ayurveda Team</p>
  `;

  return layout({
    title: 'Welcome to Baali Ayurveda!',
    badge: 'Welcome',
    body,
    showFooter: false,
  });
};

module.exports = welcomeEmail;
