export const VALID_ROLES = ['oficinista', 'admin', 'jefe de area', 'jefe de seccion'] as const;

export type RolUsuario = typeof VALID_ROLES[number];