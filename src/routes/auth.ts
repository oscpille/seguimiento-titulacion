import { FastifyInstance } from 'fastify';
import { registerUser } from '../services/userService';
import bcrypt from 'bcrypt';
import {registroUsuarioSchema} from '../schemas/user';

export default async function authRoutes(fastify: FastifyInstance) {
    // GET /login
    fastify.get('/login', async (req, reply) => {
        return reply.view('login.ejs', { title: 'Iniciar Sesión' });
    });

    // POST /login (procesar login)
    fastify.post('/api/login', async (req, reply) => {
        const { username, password } = req.body as { username: string; password: string };
        // TODO: verificar usuario en base de datos
        console.log('Intento de login:', username, password);
        const { rows } = await fastify.pg.query(
            'SELECT * FROM usuarios WHERE username = $1',
            [username]
        );
        const user = rows[0];
        console.log('Usuario encontrado:', user);
        if (!user) return reply.code(401).send('Usuario no encontrado');

        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) return reply.code(401).send('Contraseña incorrecta');
        req.session.user = {
            id: user.id,
            username: user.username,
            nombre: user.nombre,
            rol: user.rol,
        };
        console.log('Usuario autenticado:', req.session.user);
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
