/**
 * Rider Rescue - Google Apps Script Email Dispatcher
 *
 * HOW TO DEPLOY (Takes 1 minute, 100% Free):
 * 1. Go to https://script.google.com while signed in as bintrash47@gmail.com
 * 2. Click "+ New project"
 * 3. Delete any code in Code.gs and paste this entire file content
 * 4. Click "Deploy" (top right) -> "New deployment"
 * 5. Select type: "Web app" (click the gear icon -> Web app)
 *    - Description: Rider Rescue Emailer
 *    - Execute as: Me (bintrash47@gmail.com)
 *    - Who has access: Anyone
 * 6. Click "Deploy" -> Click "Authorize access" -> choose your account -> Advanced -> Go to Untitled project (unsafe) -> Allow
 * 7. Copy the "Web app URL" (it looks like: https://script.google.com/macros/s/AKfycb.../exec)
 * 8. Paste it in backend/.env:
 *    GOOGLE_SCRIPT_EMAIL_URL=https://script.google.com/macros/s/AKfycb.../exec
 */

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var recipient = data.email;
    var name = data.name || 'Rider';
    var otp = data.otp;

    if (!recipient || !otp) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, error: 'Recipient and OTP are required' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var subject = '🔑 [Rider Rescue] Your 6-Digit Verification Code: ' + otp;
    var body =
      'Hello ' +
      name +
      ',\n\nYour Rider Rescue 6-digit OTP verification code is: ' +
      otp +
      '\n\nThis code expires in 5 minutes.\n\nStay safe on the road!\n- Rider Rescue Team';

    var htmlBody =
      '<div style="background-color: #080B12; color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, Roboto, sans-serif; padding: 32px; border-radius: 16px; max-width: 500px; margin: auto; border: 1px solid rgba(245, 158, 11, 0.4);">' +
      '<div style="text-align: center; margin-bottom: 20px;">' +
      '<h1 style="color: #F59E0B; margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 2px;">RIDER<span style="color: #FFF;">RESCUE</span></h1>' +
      '<p style="color: #06B6D4; font-size: 11px; margin-top: 4px; text-transform: uppercase; letter-spacing: 2px; font-weight: 700;">24/7 Roadside Assistance & Fuel Dispatch</p>' +
      '</div>' +
      '<div style="height: 1px; background: rgba(255,255,255,0.1); margin: 16px 0;"></div>' +
      '<p style="font-size: 14px; color: #E2E8F0;">Hello <strong>' +
      name +
      '</strong>,</p>' +
      '<p style="font-size: 13px; color: #94A3B8; line-height: 1.5;">Your 6-digit verification security code is below. Enter this code to verify your account:</p>' +
      '<div style="background: rgba(245, 158, 11, 0.08); border: 2px dashed #F59E0B; border-radius: 12px; padding: 18px; text-align: center; margin: 20px 0;">' +
      '<span style="font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #F59E0B; font-family: monospace;">' +
      otp +
      '</span>' +
      '</div>' +
      '<p style="font-size: 12px; color: #64748B; text-align: center; margin: 0;">⏱️ Valid for <strong>5 minutes</strong>.</p>' +
      '</div>';

    MailApp.sendEmail({
      to: recipient,
      subject: subject,
      body: body,
      htmlBody: htmlBody,
    });

    return ContentService.createTextOutput(
      JSON.stringify({ success: true, message: 'Email sent successfully' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, error: err.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
