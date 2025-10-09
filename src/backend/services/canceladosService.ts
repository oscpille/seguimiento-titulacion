import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function obtener_cancelados(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ expedientes: any; total: any; modalidades: any[], responsables: any[], formas_titulacion: any[] }> {
  try {
    const offset = (page - 1) * limit;
    const whereString = `WHERE e.id_status = 12`;

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY nombre, tipo`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const formasTitulacionResult: any[] = []; // Tabla ya no existe
    
    const expedientesResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id AS cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        CONCAT(car.id, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS tipo_modalidad,
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion,
        e.id_status as forma_titulacion,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable,
        STRING_AGG(
         CASE
             WHEN he.fecha_hora IS NOT NULL AND he.comentario IS NOT NULL THEN
                 he.fecha_hora::text || ' - ' || he.comentario
         END,
         '; ' ORDER BY he.fecha_hora) AS historial,
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos,
        a.id
    FROM ${SCHEMAS.TITULACION}.expedientes e 
    JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
    JOIN ${SCHEMAS.ACADEMICO}.carrera car ON a.id_carrera = car.id
    LEFT JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad 
    LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN ${SCHEMAS.TITULACION}.historial_expedientes he ON e.id_expediente = he.id_expediente
    JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
    ${whereString}
    GROUP BY 
        e.id_expediente, a.id, a.nombre, a.primer_apellido, a.segundo_apellido, 
        car.id, car.nombre, m.nombre, m.tipo, ur.nombre, ur.apellido_paterno
    ORDER BY e.fecha_inicio DESC, e.id_expediente
    LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countQuery = `
      SELECT COUNT(DISTINCT e.id_expediente) as count
      FROM ${SCHEMAS.TITULACION}.expedientes e
      JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
      ${whereString}
    `;

    const total = await fastify.pg.query(countQuery);

    return { 
      expedientes: expedientesResult.rows, 
      total: total.rows[0].count, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      formas_titulacion: formasTitulacionResult };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes Cancelados");
  }
}