import { z } from 'zod';
import { VALID_ROLES } from '../config/roles';

export const registroUsuarioSchema = z.object({
  nombre: z.string().min(3),
  apellido_paterno: z.string().optional(),
  apellido_materno: z.string().optional(),
  turno: z.enum(['M', 'V']).optional(),
  usuario: z.string().min(3),
  password: z.string().min(4),
  rol: z.enum(VALID_ROLES)
});
