import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/verify/:id
 * Public endpoint — no auth required.
 * Takes a verificationId (from QR code scan).
 * Returns only safe, public data.
 */
export const verifyCard = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id || id.length < 16) {
    throw new ApiError(400, 'Invalid verification ID');
  }

  const card = await prisma.iDCard.findUnique({
    where: { verificationId: id },
    include: {
      member: {
        select: {
          firstName: true,
          lastName: true,
          memberNumber: true,
          photoUrl: true,
          position: true,
          department: true,
          memberType: true,
          // ⚠️ EXCLUDING: email, phone, address, tin, nin (private)
        },
      },
      organization: {
        select: {
          name: true,
          logoUrl: true,
        },
      },
    },
  });

  if (!card) {
    throw new ApiError(404, 'ID card not found');
  }

  // ✅ CARD STATUS CHECKS
  if (card.status === 'DRAFT' || card.status === 'PENDING_PAYMENT') {
    throw new ApiError(403, 'This card has not been paid for yet.');
  }

  if (card.status === 'REVOKED') {
    throw new ApiError(410, 'This card has been revoked by the issuing organization.');
  }

  // ✅ EXPIRY CHECK
  const now = new Date();
  const isExpired = card.expiresAt && new Date(card.expiresAt) < now;

  res.json({
    valid: !isExpired && card.status !== 'REVOKED',
    member: card.member,
    organization: card.organization,
    card: {
      cardNumber: card.cardNumber,
      status: isExpired ? 'EXPIRED' : card.status,
      issuedAt: card.issuedAt,
      expiresAt: card.expiresAt,
    },
  });
});
