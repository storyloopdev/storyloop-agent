'use server'

import { publicAction } from '@/lib/actions'
import { authService } from '@shared/services/auth.service'
import { RegisterSchema } from '@shared/validations/auth'

export const register = publicAction.schema(RegisterSchema).action(async ({ parsedInput: data }) => {
  const alreadyHasUsers = await authService.hasUsers()
  if (alreadyHasUsers) {
    throw new Error('Registration is disabled after the first administrator account is created.')
  }

  const user = await authService.registerUser({
    username: data.username,
    email: data.email,
    name: data.name,
    password: data.password,
  })

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  }
})
