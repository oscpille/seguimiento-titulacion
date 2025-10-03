import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { requireLogin } from '../utils/auth';

type ServiceFunction = (fastify: FastifyInstance, page: number, limit: number) => Promise<any>;

export function createExpedienteRoute(fastify: FastifyInstance, routePath: string, serviceFunction: ServiceFunction, errorMessage: string) {
  fastify.get(routePath, async (req: FastifyRequest, reply: FastifyReply) => {
    requireLogin(req, reply);
    try {
      const { page = 1, limit = 10 } = req.query as { page?: number; limit?: number };
      const data = await serviceFunction(fastify, page, limit);
      return reply.send(data);
    } catch (error) {
      console.error(error);
      return reply.code(500).send(errorMessage);
    }
  });
}