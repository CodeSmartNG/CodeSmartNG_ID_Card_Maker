import { asyncHandler } from '../utils/asyncHandler.js';
import { prisma } from '../config/database.js';
import { uploadMemberPhoto } from '../services/storageService.js';
import { logger } from '../config/logger.js';

export const updateOrganization = asyncHandler(async (req, res) => {
  const { name, email, phone, address, website } = req.body;
  const organizationId = req.user.organizationId;

  // ✅ Build a clean data object — only include fields that were actually sent
  const data = {};
  
  if (name !== undefined) data.name = name?.trim() || null;
  if (email !== undefined) data.email = email?.trim() || null;
  if (phone !== undefined) data.phone = phone?.trim() || null;
  if (address !== undefined) data.address = address?.trim() || null;
  
  // ✅ Auto-format website URL
  if (website !== undefined) {
    const trimmed = website?.trim();
    if (!trimmed) {
      data.website = null;
    } else {
      // Add https:// if missing
      data.website = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    }
  }

  // ✅ Prevent Prisma crash if no fields to update
  if (Object.keys(data).length === 0) {
    return res.json({ organization: req.user.organization });
  }

  try {
    const organization = await prisma.organization.update({
      where: { id: organizationId },
      data,
    });
    res.json({ organization });
  } catch (err) {
    logger.error({ err, organizationId, data }, 'Organization update failed');
    throw err;
  }
});

export const uploadLogo = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No logo uploaded' });
  
  try {
    const logoUrl = await uploadMemberPhoto(
      req.file.buffer, 
      req.file.originalname, 
      req.user.organizationId
    );

    const organization = await prisma.organization.update({
      where: { id: req.user.organizationId },
      data: { logoUrl },
    });

    res.json({ organization });
  } catch (err) {
    logger.error({ err, organizationId: req.user.organizationId }, 'Logo upload failed');
    throw err;
  }
});

export const uploadSignature = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No signature uploaded' });
  
  try {
    const signatureUrl = await uploadMemberPhoto(
      req.file.buffer, 
      req.file.originalname, 
      `sig-${req.user.organizationId}` // unique prefix
    );

    const organization = await prisma.organization.update({
      where: { id: req.user.organizationId },
      data: { signatureUrl },
    });

    res.json({ organization });
  } catch (err) {
    logger.error({ err, organizationId: req.user.organizationId }, 'Signature upload failed');
    throw err;
  }
});
