import { z } from 'zod';

export const updateOrganizationSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(120).optional(),
    email: z
      .string()
      .email('Invalid email address')
      .toLowerCase()
      .optional()
      .or(z.literal('')),
    phone: z.string().max(20).optional().or(z.literal('')),
    address: z.string().max(255).optional().or(z.literal('')),
    website: z
      .string()
      .optional()
      .transform((val) => {
        if (!val || val.trim() === '') return null;
        const trimmed = val.trim();
        return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      })
      .refine((val) => val === null || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val), {
        message: 'Please enter a valid website URL (e.g., https://example.com)',
      }),
  }),
});
