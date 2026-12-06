import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { uploadCardPdf } from './storageService.js';
import { generateQrBuffer } from './qrService.js';
import { logger } from '../config/logger.js';

const CARD_WIDTH = 242.6;
const CARD_HEIGHT = 153;

const truncate = (str, maxLength) => {
  if (!str) return '';
  return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
};

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#0f172a');
  return result
    ? { r: parseInt(result[1], 16) / 255, g: parseInt(result[2], 16) / 255, b: parseInt(result[3], 16) / 255 }
    : { r: 0.06, g: 0.09, b: 0.16 };
};

/* =========================================================
   FRONT PAGE
   ========================================================= */
const drawFront = async (page, { card, member, organization, designJson, font, boldFont, pdfDoc }) => {
  const template = designJson?.front?.template || 'classic';
  const primaryColor = designJson?.front?.primaryColor || '#0f172a';
  const headerColor = template === 'classic' ? rgb(0.06, 0.09, 0.16) : hexToRgb(primaryColor);

  // Background
  page.drawRectangle({ x: 0, y: 0, width: CARD_WIDTH, height: CARD_HEIGHT, color: rgb(1, 1, 1) });

  // Header
  page.drawRectangle({ x: 0, y: 113, width: CARD_WIDTH, height: 40, color: headerColor });

  // Organization Name (centered)
  const orgName = truncate(organization?.name || 'Organization', 35);
  const orgNameWidth = boldFont.widthOfTextAtSize(orgName, 12);
  page.drawText(orgName, {
    x: (CARD_WIDTH - orgNameWidth) / 2,
    y: 128,
    size: 12,
    font: boldFont,
    color: rgb(1, 1, 1),
  });

  if (organization?.cacNumber || organization?.tin) {
    const orgIdText = organization.cacNumber ? `RC: ${organization.cacNumber}` : `TIN: ${organization.tin}`;
    const orgIdWidth = font.widthOfTextAtSize(orgIdText, 7);
    page.drawText(orgIdText, {
      x: (CARD_WIDTH - orgIdWidth) / 2,
      y: 116,
      size: 7,
      font,
      color: rgb(0.6, 0.6, 0.6),
    });
  }

  // Photo (Safe fetch)
  if (member?.photoUrl && member.photoUrl.startsWith('http')) {
    try {
      const photoResponse = await fetch(member.photoUrl);
      if (!photoResponse.ok) throw new Error('Photo fetch failed');
      
      const photoBuffer = await photoResponse.arrayBuffer();
      const isPng = member.photoUrl.toLowerCase().includes('.png');
      const image = isPng ? await pdfDoc.embedPng(photoBuffer) : await pdfDoc.embedJpg(photoBuffer);
      page.drawImage(image, { x: 15, y: 35, width: 60, height: 70 });
    } catch (err) {
      logger.warn(`Could not embed photo for ${member.memberNumber}: ${err.message}`);
      // Draw placeholder if photo fails
      page.drawRectangle({ x: 15, y: 35, width: 60, height: 70, color: rgb(0.9, 0.9, 0.9), borderColor: rgb(0.7, 0.7, 0.7), borderWidth: 1 });
    }
  } else {
    // Photo placeholder
    page.drawRectangle({ x: 15, y: 35, width: 60, height: 70, color: rgb(0.9, 0.9, 0.9), borderColor: rgb(0.7, 0.7, 0.7), borderWidth: 1 });
  }

  // Member name
  page.drawText(truncate(`${member?.firstName || ''} ${member?.lastName || ''}`, 25), {
    x: 90, y: 95, size: 16, font: boldFont, color: rgb(0, 0, 0),
  });

  // Member type
  page.drawText(truncate((member?.memberType || 'MEMBER').toUpperCase(), 30), {
    x: 90, y: 83, size: 10, font: boldFont, color: hexToRgb(primaryColor),
  });

  // Position
  page.drawText(truncate(member?.position || 'Position', 30), {
    x: 90, y: 73, size: 8, font, color: rgb(0.4, 0.4, 0.4),
  });

  // ID Number
  page.drawText(truncate(`ID: ${member?.memberNumber || 'N/A'}`, 18), {
    x: 90, y: 63, size: 9, font, color: rgb(0, 0, 0),
  });

  // Address
  if (member?.address) {
    page.drawText(`Addr: ${truncate(member.address, 28)}`, {
      x: 90, y: 51, size: 7, font, color: rgb(0.4, 0.4, 0.4),
    });
  }

  // TIN / NIN
  if (member?.tin || member?.nin) {
    const tinNinText = [member.tin ? `TIN: ${member.tin}` : null, member.nin ? `NIN: ${member.nin}` : null].filter(Boolean).join(' | ');
    page.drawText(truncate(tinNinText, 32), {
      x: 90, y: 40, size: 7, font, color: rgb(0.4, 0.4, 0.4),
    });
  }

  // Footer
  page.drawRectangle({ x: 0, y: 0, width: CARD_WIDTH, height: 20, color: headerColor });
  page.drawText(`Valid Until: ${card?.expiresAt ? new Date(card.expiresAt).toLocaleDateString() : 'N/A'}`, {
    x: 15, y: 6, size: 8, font, color: rgb(1, 1, 1),
  });

  // QR Code (Safe)
  try {
    if (card?.verificationId) {
      const qrBuffer = await generateQrBuffer(card.verificationId);
      const qrImage = await pdfDoc.embedPng(qrBuffer);
      page.drawImage(qrImage, { x: 185, y: 25, width: 45, height: 45 });
      page.drawText('Scan to Verify', { x: 186, y: 17, size: 6, font, color: rgb(0.4, 0.4, 0.4) });
    }
  } catch (err) {
    logger.warn('Could not embed QR code on front page:', err.message);
  }
};

/* =========================================================
   BACK PAGE
   ========================================================= */
const drawBack = async (page, { card, member, organization, designJson, font, boldFont, pdfDoc }) => {
  const template = designJson?.front?.template || 'classic';
  const primaryColor = designJson?.front?.primaryColor || '#0f172a';
  const headerColor = template === 'classic' ? rgb(0.06, 0.09, 0.16) : hexToRgb(primaryColor);

  // Background
  page.drawRectangle({ x: 0, y: 0, width: CARD_WIDTH, height: CARD_HEIGHT, color: rgb(1, 1, 1) });

  // Header
  page.drawRectangle({ x: 0, y: 113, width: CARD_WIDTH, height: 40, color: headerColor });
  
  const headerText = 'TERMS & CONDITIONS';
  const headerWidth = boldFont.widthOfTextAtSize(headerText, 10);
  page.drawText(headerText, {
    x: (CARD_WIDTH - headerWidth) / 2,
    y: 128,
    size: 10,
    font: boldFont,
    color: rgb(1, 1, 1),
  });

  // Terms text
  const terms = designJson?.back?.terms || `This card remains the property of ${organization?.name || 'the issuing organization'}. It must be presented upon request.`;
  page.drawText(terms, {
    x: 15,
    y: 85,
    size: 7,
    font,
    color: rgb(0.3, 0.3, 0.3),
    maxWidth: 200,
    lineHeight: 9,
  });

  // Signature Line
  page.drawLine({
    start: { x: 15, y: 30 },
    end: { x: 90, y: 30 },
    thickness: 1,
    color: rgb(0.5, 0.5, 0.5),
  });
  page.drawText('Authorized Signature', {
    x: 15, y: 22, size: 6, font, color: rgb(0.5, 0.5, 0.5),
  });

  // QR Code (Safe)
  try {
    if (card?.verificationId) {
      const qrBuffer = await generateQrBuffer(card.verificationId);
      const qrImage = await pdfDoc.embedPng(qrBuffer);
      page.drawImage(qrImage, { x: 170, y: 25, width: 55, height: 55 });
      page.drawText('Scan to Verify', { x: 178, y: 17, size: 6, font, color: rgb(0.5, 0.5, 0.5) });
    }
  } catch (err) {
    logger.warn('Could not embed QR code on back page:', err.message);
  }

  // Footer
  page.drawRectangle({ x: 0, y: 0, width: CARD_WIDTH, height: 20, color: headerColor });
  page.drawText(organization?.website || organization?.email || 'www.company.com', {
    x: 15, y: 6, size: 7, font, color: rgb(1, 1, 1),
  });
};

/* =========================================================
   MAIN EXPORT
   ========================================================= */
export const generateCardPdf = async ({ card, member, organization, designJson }) => {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // FRONT PAGE
  const frontPage = pdfDoc.addPage([CARD_WIDTH, CARD_HEIGHT]);
  await drawFront(frontPage, { card, member, organization, designJson, font, boldFont, pdfDoc }); // 👈 pdfDoc added here

  // BACK PAGE
  const backPage = pdfDoc.addPage([CARD_WIDTH, CARD_HEIGHT]);
  await drawBack(backPage, { card, member, organization, designJson, font, boldFont, pdfDoc });

  // Save & upload
  const pdfBytes = await pdfDoc.save();
  const buffer = Buffer.from(pdfBytes);
  const pdfUrl = await uploadCardPdf(buffer, card.id);
  
  logger.info({ cardId: card.id, template: designJson?.front?.template }, '✅ 2-page PDF generated');
  
  return { buffer, pdfUrl };
};

export const generateCardPreview = async (data) => {
  const result = await generateCardPdf(data);
  return {
    pdfBase64: result.buffer.toString('base64'),
    template: data.designJson?.front?.template || 'classic',
  };
};
