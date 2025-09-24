import { fastifySession } from '@fastify/session';
import { fastifyCookie } from '@fastify/cookie';

declare module 'fastify' {
    interface Session {
        user?: {
            id: number;
            username: string;
            rol: string;
            nombre: string;
        };
    }
}

