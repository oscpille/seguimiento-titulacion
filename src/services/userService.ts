import { FastifyInstance } from 'fastify';
import bcrypt from 'bcrypt';
import { NewUser, User } from '../types/user';



export async function registerUser(fastify: FastifyInstance, user: NewUser): Promise<void> {
  const { nombre, apellido_paterno, apellido_materno, turno, usuario, password, rol } = user;

  const password_hash = await bcrypt.hash(password, 10);

  try {
    await fastify.pg.query(
      `INSERT INTO usuarios (nombre, apellido_paterno, apellido_materno, turno, usuario, password, rol)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [nombre, apellido_paterno, apellido_materno, turno, usuario, password_hash, rol]
    );
  } catch (err: any) {
    if (err.code === '23505') { // Violación de clave única
      throw new Error('El nombre de usuario ya está en uso');
    }
    throw err;
  }
}

export async function getUserByUsername(fastify: FastifyInstance, username: string): Promise<User | null> {
    const { rows } = await fastify.pg.query(
        'SELECT * FROM usuarios WHERE usuario = $1',
        [username]
    );
    const user = rows[0];
    return user || null;
}

export async function loginUser(fastify: FastifyInstance, username: string, password: string):Promise<User | null> {
    const user = await getUserByUsername(fastify, username);

    if (!user || !user.password) {
        return null;
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
        return null;
    }

    return user;
}
