 import { FastifyInstance } from 'fastify';
 import bcrypt from 'bcrypt';
 import { NewUser, User } from '../types/user';
 import { SCHEMAS } from '../config/config';
 
 
 export async function registerUser(fastify: FastifyInstance, user: NewUser): Promise<void> {
   const { nombre, apellido_paterno, apellido_materno, turno, usuario, password, rol } = user;
 
   const password_hash = await bcrypt.hash(password, 10);
 
   try {
     await fastify.pg.query(
       `INSERT INTO ${SCHEMAS.TITULACION}.usuarios (nombre, apellido_paterno, apellido_materno, turno, usuario, password, rol)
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
         `SELECT * FROM ${SCHEMAS.TITULACION}.usuarios WHERE usuario = $1`,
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
 
 export async function getUsersByRole(fastify: FastifyInstance, role: string): Promise<{ nombre: string, apellido_paterno: string }[]> {
   try {
     const result = await fastify.pg.query(
       `SELECT nombre, apellido_paterno FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol = $1 ORDER BY nombre, apellido_paterno`,
       [role]
     );
     return result.rows;
   } catch (error) {
     console.error("Error fetching users by role:", error);
     throw new Error("Error fetching users by role");
   }
 }
 
 /**
  * Obtiene el ID de un usuario a partir de su nombre completo.
  * Asume que el nombre completo es único.
  * @param fastify Instancia de Fastify
  * @param fullName Nombre completo del usuario (ej. "Nombre Apellido")
  * @returns El ID del usuario o null si no se encuentra.
  */
 export async function getIdByFullName(fastify: FastifyInstance, fullName: string): Promise<number | null> {
   try {
     const userResult = await fastify.pg.query(
       `SELECT id_usuario FROM ${SCHEMAS.TITULACION}.usuarios WHERE nombre || ' ' || COALESCE(apellido_paterno, '') = $1`,
       [fullName]
     );
 
     if (userResult.rowCount > 0) {
       return userResult.rows[0].id_usuario;
     }
     return null;
   } catch (error) {
     console.error(`Error al buscar usuario por nombre completo "${fullName}":`, error);
  } 
 } 

 export async function getAllUsers(fastify: FastifyInstance): Promise<{ id_usuario: number, nombre_completo: string }[]> {
  try {
    const result = await fastify.pg.query(
      `SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios ORDER BY nombre_completo`
    );
    return result.rows;
  } catch (error) {
    console.error("Error fetching all users:", error);
    throw new Error("Error fetching all users");
  }
}