import { FastifyInstance } from 'fastify';
import bcrypt from 'bcrypt';



export async function registerUser(fastify: FastifyInstance, user: NewUser): Promise<void> {
  const { username, password, nombre, rol } = user;

  const password_hash = await bcrypt.hash(password, 10);

  try {
    await fastify.pg.query(
      `INSERT INTO usuarios (username, password_hash, nombre, rol)
       VALUES ($1, $2, $3, $4)`,
      [username, password_hash, nombre, rol]
    );
  } catch (err: any) {
    if (err.code === '23505') { // Violación de clave única
      throw new Error('El nombre de usuario ya está en uso');
    }
    throw err;
  }
}
