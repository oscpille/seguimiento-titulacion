import { FastifyReply, FastifyRequest } from 'fastify';
import { RolUsuario } from '../config/roles';

export function requireLogin(req: FastifyRequest, reply: FastifyReply) {
  if (!req.session.user) {
    return reply.redirect('/login');
  }
}

export function requireRole(role: RolUsuario) {
  return (req: FastifyRequest, reply: FastifyReply) => {
    requireLogin(req, reply); // Asegurarse de que el usuario esté logueado

    const user = req.session.user;
    if (!user || user.rol !== role) {
      return reply.code(403).send('Acceso denegado');
    }
  };
}