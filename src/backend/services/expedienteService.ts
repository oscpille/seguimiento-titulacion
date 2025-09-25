import { FastifyInstance } from "fastify";
import { getIdByFullName } from "./userService";

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number | null, responsable: string | null, id_forma_titulacion: number | null): Promise<void> {
  try {
    let id_responsable = null;
    if (responsable && responsable.trim() !== '') {
      id_responsable = await getIdByFullName(fastify, responsable); // Esto puede ser null si no se encuentra
      if (!id_responsable) {
        throw new Error(`Responsable con nombre "${responsable}" no encontrado.`);
      }
    }

    const result = await fastify.pg.query(
      `UPDATE expedientes 
       SET 
         id_modalidad = COALESCE($1, id_modalidad), 
         id_responsable = COALESCE($2, id_responsable),
         id_forma_titulacion = COALESCE($3, id_forma_titulacion),
         estatus = COALESCE((SELECT nombre FROM modalidades WHERE id_modalidad = $1), estatus)
       WHERE id_expediente = $4
       RETURNING *`,
      [
        id_modalidad,
        (responsable === '' ? null : id_responsable), 
        id_forma_titulacion,
        id_expediente
      ]
    );

    if (result.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "Error al actualizar el expediente";
    throw new Error(errorMessage);
  }
}

export async function agregar_observacion_expediente(fastify: FastifyInstance, id_expediente: number, comentario: string, id_usuario: number): Promise<any> {
  try {
    const expedienteResult = await fastify.pg.query(`SELECT id_alumno FROM expedientes WHERE id_expediente = $1`, [id_expediente]);
    if (expedienteResult.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
    const id_alumno = expedienteResult.rows[0].id_alumno;

    const result = await fastify.pg.query(
      `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion)
       VALUES ($1, $2, 'Observación', $3, $4)
       RETURNING id_historial`,
      [id_expediente, id_alumno, comentario, id_usuario]
    );
    return result;
  } catch (error) {
    console.error("Error al agregar observación al expediente:", error);
    throw new Error("Error al agregar observación al expediente");
  }
}