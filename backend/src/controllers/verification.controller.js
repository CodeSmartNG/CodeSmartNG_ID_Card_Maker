import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { prisma } from '../config/database.js';

export const verifyCard = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id || id.length < 16) {
    throw new ApiError(400, 'Invalid verification ID format');
  }

  const card = await prisma.iDCard.findUnique({
    where: { verificationId: id },
    include: {
      member: {
        select: {
          firstName: true,
          lastName: true,
          memberNumber: true,
          position: true,
          department: true,
          memberType: true,
          photoUrl: true,
          // ⚠️ Deliberately excluding: email, phone, address, tin, nin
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
    throw new ApiError(404, 'Invalid ID Card. Not found in our system.');
  }

  // 🔴 Block cards that were never paid for
  if (card.status === 'DRAFT' || card.status === 'PENDING_PAYMENT') {
    throw new ApiError(403, 'This card has not been activated yet.');
  }

  // 🔴 Block revoked cards
  if (card.status === 'REVOKED') {
    throw new ApiError(403, 'This ID card has been revoked and is no longer valid.');
  }

  // 🔴 Check expiry date
  const now = new Date();
  const isExpired = card.expiresAt && new Date(card.expiresAt) < now;

  // Return the card with its computed status
  res.json({
    valid: !isExpired,
    card: {
      cardNumber: card.cardNumber,
      // 👇 Override the status to 'EXPIRED' if the date has passed
      status: isExpired ? 'EXPIRED' : card.status,
      issuedAt: card.issuedAt,
      expiresAt: card.expiresAt,
    },
    member: card.member,
    organization: card.organization,
  });
});
