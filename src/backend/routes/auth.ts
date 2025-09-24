import { FastifyInstance } from 'fastify';
import { registerUser, loginUser } from '../services/userService';
import {registroUsuarioSchema} from '../schemas/user';

export default async function authRoutes(fastify: FastifyInstance) {
    // GET /login
    fastify.get('/login', async (req, reply) => {
        return reply.view('login.ejs', { title: 'Iniciar Sesión' });
    });

    // POST /login (procesar login)
    fastify.post('/api/login', async (req, reply) => {
        const { usuario, password } = req.body as { usuario: string; password: string };
        
        const user = await loginUser(fastify, usuario, password);

        if (!user || !user.rol || !user.usuario) {
            return reply.code(401).send('Usuario o contraseña incorrectos o el usuario no tiene un rol asignado.');
        }

        req.session.user = {
            id: user.id_usuario,
            username: user.usuario,
            nombre: user.nombre,
            rol: user.rol,
        };
        
        // Set the app.current_user_id for the trigger
        await fastify.pg.query(`SET app.current_user_id = ${user.id_usuario}`);

        reply.redirect('/'); // Redirigir al inicio después de iniciar sesión
    });

    fastify.get('/api/logout', async (req, reply) => {
        req.session.destroy((err) => {
            if (err) {
                console.error('Error al cerrar sesión:', err);
                return reply.code(500).send('Error al cerrar sesión');
            }
            reply.redirect('/login'); // Redirigir al login después de cerrar sesión
        });
    });

    // GET /register
    fastify.get('/register', async (req, reply) => {
        return reply.view('register.ejs', { title: 'Registro de Usuario' });
    });

    // POST /register
    fastify.post('/api/register', async (req, reply) => {
        
        try {
            const datos = registroUsuarioSchema.parse(req.body);
            await registerUser(fastify, datos);
            reply.redirect('/'); 
        } catch (error: any) {
            return reply.code(400).send(`Error: ${error.message}`);
        }
    });
}
