import { z } from 'zod';
import { VALID_ROLES } from '../config/roles';

export const registroUsuarioSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(4),
  nombre: z.string().min(3),
  rol: z.enum(VALID_ROLES)
});