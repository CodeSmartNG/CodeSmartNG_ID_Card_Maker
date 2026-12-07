import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { format } from 'date-fns';
import { uploadCardPdf } from './storageService.js';
import { generateQrBuffer } from './qrService.js';
import { logger } from '../config/logger.js';

const CARD_WIDTH = 243;
const CARD_HEIGHT = 153;

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#4f46e5');
  return result
    ? {
        r: parseInt(result[1], 16) / 255,
        g: parseInt(result[2], 16) / 255,
        b: parseInt(result[3], 16) / 255,
      }
    : { r: 0.31, g: 0.27, b: 0.9 };
};

export const generateCardPdf = async ({ member, organization, card, designJson }) => {
  console.log('🎬 [PDF] Starting generation for card:', card?.id);
  
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const primaryColor = hexToRgb(designJson?.front?.primaryColor || '#4f46e5');
  const template = designJson?.front?.template || 'classic';

  /* =========================================================
     PAGE 1: FRONT OF CARD
     ========================================================= */
  const frontPage = pdfDoc.addPage([CARD_WIDTH, CARD_HEIGHT]);
  const { width, height } = frontPage.getSize();

  // Background
  frontPage.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });

  // Header bar
  const headerHeight = 35;
  frontPage.drawRectangle({
    x: 0, y: height - headerHeight, width, height: headerHeight,
    color: template === 'classic' ? rgb(0.06, 0.09, 0.16) : rgb(primaryColor.r, primaryColor.g, primaryColor.b),
  });

  // Organization Name
  frontPage.drawText(organization.name.toUpperCase(), {
    x: 12, y: height - 22, size: 9, font: fontBold, color: rgb(1, 1, 1),
  });

  // Member Name
  frontPage.drawText(`${member.firstName} ${member.lastName}`, {
    x: 100, y: height - 60, size: 14, font: fontBold, color: rgb(0.06, 0.09, 0.16),
  });

  // Member Type
  frontPage.drawText((member.memberType || 'MEMBER').toUpperCase(), {
    x: 100, y: height - 75, size: 7, font: fontBold,
    color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
  });

  // Member Position
  if (member.position) {
    frontPage.drawText(member.position, {
      x: 100, y: height - 85, size: 7, font, color: rgb(0.4, 0.4, 0.4),
    });
  }

  // ID Number
  frontPage.drawText('ID NUMBER', {
    x: 100, y: height - 100, size: 5, font: fontBold, color: rgb(0.6, 0.6, 0.6),
  });
  frontPage.drawText(member.memberNumber, {
    x: 100, y: height - 110, size: 9, font: fontMono, color: rgb(0.06, 0.09, 0.16),
  });

  // Address
  if (member.address) {
    frontPage.drawText(`Addr: ${member.address.substring(0, 30)}`, {
      x: 100, y: height - 122, size: 6, font, color: rgb(0.5, 0.5, 0.5),
    });
  }

  // REAL PHOTO (with safety fallback)
  if (member.photoUrl && member.photoUrl.startsWith('http')) {
    try {
      const photoResponse = await fetch(member.photoUrl);
      if (!photoResponse.ok) throw new Error('Photo fetch failed');
      
      const photoBuffer = await photoResponse.arrayBuffer();
      const isPng = member.photoUrl.toLowerCase().includes('.png');
      const image = isPng ? await pdfDoc.embedPng(photoBuffer) : await pdfDoc.embedJpg(photoBuffer);
      
      frontPage.drawImage(image, { x: 15, y: height - 130, width: 70, height: 85 });
      console.log('✅ [PDF] Photo embedded');
    } catch (err) {
      console.warn('⚠️ [PDF] Photo failed, using placeholder:', err.message);
      frontPage.drawRectangle({ x: 15, y: height - 105, width: 70, height: 85, color: rgb(0.9, 0.9, 0.9) });
      frontPage.drawText('PHOTO', { x: 38, y: height - 72, size: 6, font, color: rgb(0.5, 0.5, 0.5) });
    }
  } else {
    frontPage.drawRectangle({ x: 15, y: height - 105, width: 70, height: 85, color: rgb(0.9, 0.9, 0.9) });
    frontPage.drawText('PHOTO', { x: 38, y: height - 72, size: 6, font, color: rgb(0.5, 0.5, 0.5) });
  }

  // Expiry
  const expiryDate = card.expiresAt ? format(new Date(card.expiresAt), 'MM/yyyy') : 'N/A';
  frontPage.drawText(`VALID UNTIL: ${expiryDate}`, {
    x: 12, y: 8, size: 6, font, color: rgb(0.4, 0.4, 0.4),
  });

  /* =========================================================
     PAGE 2: BACK OF CARD
     ========================================================= */
  const backPage = pdfDoc.addPage([CARD_WIDTH, CARD_HEIGHT]);

  backPage.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });

  // Header
  backPage.drawRectangle({
    x: 0, y: height - headerHeight, width, height: headerHeight,
    color: template === 'classic' ? rgb(0.06, 0.09, 0.16) : rgb(primaryColor.r, primaryColor.g, primaryColor.b),
  });

  backPage.drawText('TERMS & CONDITIONS', {
    x: 12, y: height - 22, size: 8, font: fontBold, color: rgb(1, 1, 1),
  });

  // Terms Text
  const termsText = designJson?.back?.terms || `This card remains the property of ${organization.name}. It must be presented upon request.`;
  backPage.drawText(termsText.substring(0, 120), {
    x: 12, y: height - 50, size: 5, font, color: rgb(0.3, 0.3, 0.3), maxWidth: width - 90, lineHeight: 7,
  });

  // Signature Line
  backPage.drawLine({
    start: { x: 12, y: 30 }, end: { x: 90, y: 30 }, thickness: 1, color: rgb(0.5, 0.5, 0.5),
  });
  backPage.drawText('AUTHORIZED SIGNATURE', { x: 12, y: 20, size: 5, font, color: rgb(0.5, 0.5, 0.5) });

  // 👇 REAL SIGNATURE (with safety fallback)
  if (organization.signatureUrl && organization.signatureUrl.startsWith('http')) {
    try {
      const sigResponse = await fetch(organization.signatureUrl);
      if (!sigResponse.ok) throw new Error('Signature fetch failed');
      
      const sigBuffer = await sigResponse.arrayBuffer();
      const isPng = organization.signatureUrl.toLowerCase().includes('.png');
      const sigImage = isPng ? await pdfDoc.embedPng(sigBuffer) : await pdfDoc.embedJpg(sigBuffer);
      
      // Draw the signature right above the line (y: 30)
      backPage.drawImage(sigImage, { 
        x: 15,     // Slight indent from the left
        y: 32,     // Right on top of the line
        width: 70, // Width of signature
        height: 20, // Height of signature
      });
      console.log('✅ [PDF] Signature embedded');
    } catch (err) {
      console.warn('⚠️ [PDF] Signature failed to load:', err.message);
    }
  }

  // REAL QR CODE (with safety fallback)
  try {
    const qrBuffer = await generateQrBuffer(card.verificationId);
    const qrImage = await pdfDoc.embedPng(qrBuffer);
    backPage.drawImage(qrImage, { x: width - 80, y: 20, width: 60, height: 60 });
    backPage.drawText('Scan to Verify', { x: width - 75, y: 12, size: 5, font, color: rgb(0.5, 0.5, 0.5) });
    console.log('✅ [PDF] QR code embedded');
  } catch (err) {
    console.warn('⚠️ [PDF] QR failed:', err.message);
    backPage.drawRectangle({ x: width - 80, y: 20, width: 60, height: 60, color: rgb(0.06, 0.09, 0.16) });
    backPage.drawText('QR', { x: width - 55, y: 48, size: 10, font: fontBold, color: rgb(1, 1, 1) });
  }

  // Footer
  backPage.drawText(organization.website || 'www.company.com', {
    x: 12, y: 5, size: 5, font, color: rgb(0.5, 0.5, 0.5),
  });

  /* =========================================================
     SAVE & UPLOAD
     ========================================================= */
  const pdfBytes = await pdfDoc.save();
  const buffer = Buffer.from(pdfBytes);
  console.log('🎬 [PDF] PDF size:', buffer.length, 'bytes');

  const pdfUrl = await uploadCardPdf(buffer, card.id);
  console.log('✅ [PDF] Uploaded:', pdfUrl);

  return { buffer, pdfUrl };
};
