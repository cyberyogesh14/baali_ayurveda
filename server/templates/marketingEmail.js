const { escapeHtml, styles, layout } = require('./shared');

const marketingEmail = ({ customerName, subject, bodyHtml, unsubscribeUrl }) => {
  const greeting = customerName
    ? `<p style="${styles.p}">Hi ${escapeHtml(customerName)},</p>`
    : '';

  const body = `
    ${greeting}
    ${bodyHtml || '<p style="' + styles.p + '">' + escapeHtml(subject) + '</p>'}
    <hr style="${styles.hr}" />
    <p style="${styles.p}">
      You are receiving this because you opted in to receive promotional emails from Baali Ayurveda.
    </p>
  `;

  return layout({
    title: subject,
    badge: 'Baali Ayurveda',
    body,
    showFooter: true,
    unsubscribeUrl,
  });
};

module.exports = marketingEmail;