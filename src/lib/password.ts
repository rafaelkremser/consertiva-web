import { z } from '@/lib/zod'

// The API's minimum, wherever a password is chosen: the owner's at sign-up,
// a new teammate's and one's own new one. Signing in takes any length
export const PASSWORD_MIN_LENGTH = 8

export const newPasswordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
  )
