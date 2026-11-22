import { z } from 'zod';

export const UpdateProfileSchema = z.object({
  name: z.string().min(3).max(50).trim().optional(),
  favoriteNumber: z.coerce.number().positive().max(1000).optional(),
  image: z.string().min(1).optional(),
});

export type UpdateProfile = z.infer<typeof UpdateProfileSchema>;
