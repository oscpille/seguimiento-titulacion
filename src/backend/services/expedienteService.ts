import { FastifyInstance } from "fastify";
import { getIdByFullName } from "./userService";

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number | null, responsable: string | null, id_forma_titulacion: number | null, comentario: string | null, id_usuario_accion: number): Promise<void> {
  try {
    let id_responsable = null;
    if (responsable && responsable.trim() !== '') {
      id_responsable = await getIdByFullName(fastify, responsable); // Esto puede ser null si no se encuentra
      if (!id_responsable) {
        throw new Error(`Responsable con nombre "${responsable}" no encontrado.`);
      }
    }

    // Obtener estado actual para generar el comentario
    const expedienteActual = await fastify.pg.query('SELECT * FROM expedientes WHERE id_expediente = $1', [id_expediente]);
    if (expedienteActual.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
    const { id_alumno, estatus: estatus_anterior, id_modalidad: id_modalidad_anterior, id_responsable: id_responsable_anterior, id_forma_titulacion: id_forma_titulacion_anterior } = expedienteActual.rows[0];

    // Determinar el nuevo estatus si cambia la forma de titulación
    let nuevoEstatus = estatus_anterior;
    const formaTitulacionActual = id_forma_titulacion || id_forma_titulacion_anterior;

    if (formaTitulacionActual) {
        const formaTitulacionRes = await fastify.pg.query('SELECT proceso FROM forma_titulacion WHERE id = $1', [formaTitulacionActual]);
        if (formaTitulacionRes.rowCount > 0) {
            nuevoEstatus = formaTitulacionRes.rows[0].proceso;
        }
    }

    const result = await fastify.pg.query(
      `UPDATE expedientes 
       SET 
         id_modalidad = COALESCE($1, id_modalidad), 
         id_responsable = COALESCE($2, id_responsable),
         id_forma_titulacion = COALESCE($3, id_forma_titulacion),
         estatus = $5
       WHERE id_expediente = $4
       RETURNING *`,
      [
        id_modalidad,
        (responsable === '' ? null : id_responsable), 
        id_forma_titulacion,
        id_expediente,
        nuevoEstatus
      ]
    );

    if (result.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }

    // Generar comentario detallado para el historial
    const cambios = [];
    if (id_modalidad && id_modalidad !== id_modalidad_anterior) {
      const res = await fastify.pg.query('SELECT tipo FROM modalidades WHERE id_modalidad = $1', [id_modalidad]);
      cambios.push(`Opción de Titulación actualizada a: '${res.rows[0].tipo}'`);
    }
    if (id_responsable && id_responsable !== id_responsable_anterior) {
      cambios.push(`Responsable actualizado a: '${responsable}'`);
    }
    if (id_forma_titulacion && id_forma_titulacion !== id_forma_titulacion_anterior) {
      const res = await fastify.pg.query('SELECT proceso FROM forma_titulacion WHERE id = $1', [id_forma_titulacion]);
      cambios.push(`Siguiente Proceso actualizado a: '${res.rows[0].proceso}'`);
    }

    if (cambios.length > 0) {
      let comentarioHistorial = `Se realizaron los siguientes cambios: ${cambios.join(', ')}.`;
      if (comentario && comentario.trim()) {
        comentarioHistorial += ` Comentario adicional: '${comentario.trim()}'.`;
      }

      await fastify.pg.query(
        `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion, campo_estatus)
         VALUES ($1, $2, 'Actualización de Expediente', $3, $4, $5)`,
        [id_expediente, id_alumno, comentarioHistorial, id_usuario_accion, estatus_anterior]
      );
    }

    // Si solo hay un comentario, pero no hay otros cambios
    if (cambios.length === 0 && comentario && comentario.trim()) {
        await fastify.pg.query(
            `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion, campo_estatus)
             VALUES ($1, $2, 'Observación', $3, $4, $5)`,
            [id_expediente, id_alumno, comentario.trim(), id_usuario_accion, estatus_anterior]
        );
    }

    // Si se proporcionó un comentario, guardarlo también en la tabla de observaciones
    if (comentario && comentario.trim()) {
      await fastify.pg.query(
        `INSERT INTO observaciones (id_expediente, fecha_hora, tipo, detalle, atendido) VALUES ($1, NOW(), 'Seguimiento', $2, false)`,
        [id_expediente, comentario.trim()]
      );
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
      `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion, campo_estatus)
       VALUES ($1, $2, 'Observación', $3, $4, (SELECT estatus FROM expedientes WHERE id_expediente = $1))
       RETURNING id_historial`,
      [id_expediente, id_alumno, comentario, id_usuario]
    );
    return result;
  } catch (error) {
    console.error("Error al agregar observación al expediente:", error);
    throw new Error("Error al agregar observación al expediente");
  }
}