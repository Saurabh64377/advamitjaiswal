const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);

const cleanHeader = value => String(value ?? '').replace(/[\r\n]+/g, ' ').trim();

const formatDate = value => {
  if (!value) return 'Not specified';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  }).format(date);
};

const safeLogoUrl = value => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? escapeHtml(url.toString()) : '';
  } catch {
    return '';
  }
};

export const buildConsultationEmail = ({ consultation, settings = {} }) => {
  const brandName = cleanHeader(settings.advocateName || settings.websiteName || 'Legal Practice');
  const initials = brandName.split(/\s+/).filter(Boolean).map(word => word[0]).slice(0, 2).join('').toUpperCase() || 'LP';
  const primaryColor = /^#[0-9a-f]{6}$/i.test(settings.primaryColor) ? settings.primaryColor : '#b88a44';
  const logoUrl = safeLogoUrl(settings.logo);
  const name = consultation.name || 'Prospective client';
  const practiceArea = consultation.practiceArea || 'General enquiry';
  const subjectLine = cleanHeader(consultation.subject || practiceArea || 'General enquiry');
  const preferredDate = formatDate(consultation.preferredDate);
  const submittedAt = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata'
  }).format(consultation.createdAt ? new Date(consultation.createdAt) : new Date());
  const reference = consultation._id ? String(consultation._id).slice(-8).toUpperCase() : 'NEW';
  const email = String(consultation.email || '').trim();
  const phone = String(consultation.phone || '').trim();
  const emailHref = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${escapeHtml(email)}` : '';
  const phoneHref = phone.replace(/[^\d+]/g, '');
  const message = escapeHtml(consultation.message || 'No message provided.').replace(/\r?\n/g, '<br>');
  const text = [
    'NEW CONSULTATION REQUEST',
    `Reference: #${reference}`,
    '',
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
    `Practice area: ${practiceArea}`,
    `Subject: ${consultation.subject || 'Not specified'}`,
    `Preferred date: ${preferredDate}`,
    '',
    'MESSAGE',
    consultation.message || 'No message provided.',
    '',
    `Submitted: ${submittedAt}`
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <title>New consultation request</title>
  <style>
    @media only screen and (max-width:620px) {
      .email-shell { width:100% !important; }
      .email-pad { padding-left:22px !important; padding-right:22px !important; }
      .detail-cell { display:block !important; padding-right:0 !important; width:100% !important; }
      .action-button { display:block !important; margin:0 0 10px !important; text-align:center !important; }
    }
  </style>
</head>
<body style="background:#eeece7;margin:0;padding:0;width:100%;">
  <div style="display:none;font-size:1px;color:#eeece7;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">New consultation request from ${escapeHtml(name)} regarding ${escapeHtml(practiceArea)}.</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#eeece7;border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="620" class="email-shell" style="background:#ffffff;border-collapse:separate;border-radius:20px;box-shadow:0 16px 50px rgba(23,32,29,.10);max-width:620px;overflow:hidden;width:620px;">
          <tr><td style="background:${primaryColor};font-size:0;height:5px;line-height:5px;">&nbsp;</td></tr>
          <tr>
            <td class="email-pad" style="background:#17201d;padding:34px 42px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="vertical-align:middle;">
                    ${logoUrl ? `<img src="${logoUrl}" width="48" height="48" alt="${escapeHtml(brandName)}" style="background:#ffffff;border-radius:12px;display:block;height:48px;object-fit:contain;width:48px;">` : `<div style="border:1px solid ${primaryColor};border-radius:12px;color:${primaryColor};font-family:Georgia,serif;font-size:18px;height:46px;line-height:46px;text-align:center;width:46px;">${escapeHtml(initials)}</div>`}
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <div style="color:#ffffff;font-family:Georgia,serif;font-size:20px;line-height:1.25;">${escapeHtml(brandName)}</div>
                    <div style="color:#aeb6b1;font-size:9px;font-weight:700;letter-spacing:1.7px;margin-top:5px;text-transform:uppercase;">Private client enquiry</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-pad" style="padding:42px 42px 10px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td>
                    <span style="background:#f4ebdc;border-radius:999px;color:#8b642a;display:inline-block;font-size:10px;font-weight:700;letter-spacing:1.3px;padding:8px 12px;text-transform:uppercase;">New consultation</span>
                    <h1 style="color:#17201d;font-family:Georgia,serif;font-size:34px;font-weight:400;letter-spacing:-.5px;line-height:1.2;margin:20px 0 10px;">A new client would like to speak with you.</h1>
                    <p style="color:#68716d;font-size:14px;line-height:1.7;margin:0;">Review the enquiry details below and respond at your earliest convenience.</p>
                  </td>
                  <td align="right" style="padding-left:16px;vertical-align:top;white-space:nowrap;">
                    <div style="color:#9a9f9c;font-size:9px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">Reference</div>
                    <div style="color:${primaryColor};font-family:Georgia,serif;font-size:16px;margin-top:6px;">#${escapeHtml(reference)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-pad" style="padding:24px 42px 8px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td class="detail-cell" style="padding:0 8px 16px 0;vertical-align:top;width:50%;">
                    <div style="background:#f7f5f0;border:1px solid #ebe6dc;border-radius:12px;padding:16px 18px;">
                      <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Client name</div>
                      <div style="color:#17201d;font-size:15px;font-weight:600;line-height:1.55;margin-top:6px;word-break:break-word;">${escapeHtml(name)}</div>
                    </div>
                  </td>
                  <td class="detail-cell" style="padding:0 0 16px 8px;vertical-align:top;width:50%;">
                    <div style="background:#f7f5f0;border:1px solid #ebe6dc;border-radius:12px;padding:16px 18px;">
                      <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Practice area</div>
                      <div style="color:#17201d;font-size:15px;font-weight:600;line-height:1.55;margin-top:6px;word-break:break-word;">${escapeHtml(practiceArea)}</div>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td class="detail-cell" style="padding:0 8px 16px 0;vertical-align:top;width:50%;">
                    <div style="background:#f7f5f0;border:1px solid #ebe6dc;border-radius:12px;padding:16px 18px;">
                      <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Phone</div>
                      <div style="color:#17201d;font-size:15px;font-weight:600;line-height:1.55;margin-top:6px;word-break:break-word;">${escapeHtml(phone)}</div>
                    </div>
                  </td>
                  <td class="detail-cell" style="padding:0 0 16px 8px;vertical-align:top;width:50%;">
                    <div style="background:#f7f5f0;border:1px solid #ebe6dc;border-radius:12px;padding:16px 18px;">
                      <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Email</div>
                      <div style="color:#17201d;font-size:15px;font-weight:600;line-height:1.55;margin-top:6px;word-break:break-word;">${escapeHtml(email)}</div>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td class="detail-cell" style="padding:0 8px 16px 0;vertical-align:top;width:50%;">
                    <div style="background:#f7f5f0;border:1px solid #ebe6dc;border-radius:12px;padding:16px 18px;">
                      <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Subject</div>
                      <div style="color:#17201d;font-size:15px;font-weight:600;line-height:1.55;margin-top:6px;word-break:break-word;">${escapeHtml(consultation.subject || 'Not specified')}</div>
                    </div>
                  </td>
                  <td class="detail-cell" style="padding:0 0 16px 8px;vertical-align:top;width:50%;">
                    <div style="background:#f7f5f0;border:1px solid #ebe6dc;border-radius:12px;padding:16px 18px;">
                      <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Preferred date</div>
                      <div style="color:#17201d;font-size:15px;font-weight:600;line-height:1.55;margin-top:6px;word-break:break-word;">${escapeHtml(preferredDate)}</div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-pad" style="padding:14px 42px 8px;">
              <div style="color:#8b7355;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Client message</div>
              <div style="border-left:3px solid ${primaryColor};color:#3e4844;font-family:Georgia,serif;font-size:17px;line-height:1.75;margin-top:12px;padding:4px 0 4px 20px;">${message}</div>
            </td>
          </tr>
          <tr>
            <td class="email-pad" style="padding:30px 42px 42px;">
              ${emailHref ? `<a href="${emailHref}" class="action-button" style="background:${primaryColor};border:1px solid ${primaryColor};border-radius:10px;color:#ffffff;display:inline-block;font-size:12px;font-weight:700;letter-spacing:.5px;margin-right:8px;padding:13px 20px;text-decoration:none;">Reply by email</a>` : ''}
              ${phoneHref ? `<a href="tel:${escapeHtml(phoneHref)}" class="action-button" style="background:#ffffff;border:1px solid #d8d4cb;border-radius:10px;color:#17201d;display:inline-block;font-size:12px;font-weight:700;letter-spacing:.5px;padding:13px 20px;text-decoration:none;">Call client</a>` : ''}
            </td>
          </tr>
          <tr>
            <td class="email-pad" style="background:#f7f5f0;border-top:1px solid #ebe6dc;color:#929793;font-size:10px;line-height:1.6;padding:20px 42px;text-align:center;">
              Submitted on ${escapeHtml(submittedAt)} via the ${escapeHtml(brandName)} website.<br>This notification contains confidential client information.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: `New consultation: ${subjectLine}`,
    text,
    html
  };
};