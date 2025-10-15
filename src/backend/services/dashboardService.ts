import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { getNotificationCounts } from "./notificationService";

export async function obtener_datos_dashboard(fastify: FastifyInstance): Promise<any> {
  const client = await fastify.pg.connect();
  try {
    // 1. KPIs (Indicadores Clave)
    const kpisResult = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_status NOT IN (10, 11)) AS total_activos,
        (SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_status = 10) AS finalizados,
        (SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_status = 11) AS cancelados
    `);

    // Consulta separada para el tiempo promedio para mayor robustez
    const tiempoPromedioResult = await client.query(`
      SELECT AVG(DATE_PART('day', he.fecha_hora - e.fecha_inicio)) AS tiempo_promedio_dias
      FROM ${SCHEMAS.TITULACION}.expedientes e 
      JOIN ${SCHEMAS.TITULACION}.historial_expedientes he ON e.id_expediente = he.id_expediente 
      WHERE e.id_status = 10 AND he.campo_status = 'Finalizados'
    `);

    const notificationCounts = await getNotificationCounts(fastify);

    // 3. Conteo de expedientes por modalidad
    const modalidadesResult = await client.query(`
      SELECT m.nombre, COUNT(e.id_expediente) AS count
      FROM ${SCHEMAS.TITULACION}.expedientes e
      JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad
      GROUP BY m.nombre
      ORDER BY count DESC
      LIMIT 10;
    `);

    // 4. Expedientes con más tiempo en su etapa actual (atascados)
    const atascadosResult = await client.query(`
      SELECT 
        a.id as cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido) AS nombre_completo,
        s.tipo_status AS estatus_actual,
        DATE_PART('day', NOW() - e.fecha_inicio) AS dias_en_etapa
      FROM ${SCHEMAS.TITULACION}.expedientes e
      JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
      JOIN ${SCHEMAS.TITULACION}.status s ON e.id_status = s.id_status
      WHERE e.id_status NOT IN (10, 11)
      ORDER BY dias_en_etapa DESC
      LIMIT 5;
    `);

    return {
      kpis: {
        total_activos: kpisResult.rows[0].total_activos || 0,
        finalizados: kpisResult.rows[0].finalizados || 0,
        cancelados: kpisResult.rows[0].cancelados || 0,
        tiempo_promedio: Math.round(tiempoPromedioResult.rows[0]?.tiempo_promedio_dias) || 0,
      },
      estatus_expedientes: {
        labels: [
          'Citas', 'Nuevas Solicitudes', 'Modalidad 1', 'Modalidad 2', 'Modalidad 3', 
          'Liberados', 'Ex. Profesional', 'Impresión Acta', 'Envío DGAE'
        ],
        data: [
          notificationCounts.citas, notificationCounts.nuevas_solicitudes, notificationCounts['modalidad-uno'],
          notificationCounts['modalidad-dos'], notificationCounts['modalidad-tres'], notificationCounts.liberados,
          notificationCounts.examen_profesional, notificationCounts.impresion_acta, notificationCounts.envio_dgae
        ].map(count => count || 0), // Asegurarse de que no haya valores undefined
      },
      modalidades_populares: {
        labels: modalidadesResult.rows.map(r => r.nombre),
        data: modalidadesResult.rows.map(r => r.count),
      },
      expedientes_atascados: atascadosResult.rows,
    };
  } finally {
    client.release();
  }
}

export async function obtener_expedientes_atascados_paginados(fastify: FastifyInstance, page: number, limit: number): Promise<any> {
  const client = await fastify.pg.connect();
  try {
    const offset = (page - 1) * limit;

    const countResult = await client.query(`
      SELECT COUNT(*)
      FROM ${SCHEMAS.TITULACION}.expedientes e
      WHERE e.id_status NOT IN (10, 11)
    `);

    const total = parseInt(countResult.rows[0].count, 10);

    const atascadosResult = await client.query(`
      SELECT 
        a.id as cuenta,
        e.id_status,
        CONCAT(a.nombre, ' ', a.primer_apellido) AS nombre_completo,
        s.tipo_status AS estatus_actual,
        DATE_PART('day', NOW() - e.fecha_inicio) AS dias_en_etapa
      FROM ${SCHEMAS.TITULACION}.expedientes e
      JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
      JOIN ${SCHEMAS.TITULACION}.status s ON e.id_status = s.id_status
      WHERE e.id_status NOT IN (10, 11)
      ORDER BY dias_en_etapa DESC
      LIMIT $1 OFFSET $2;
    `, [limit, offset]);

    return {
      expedientes: atascadosResult.rows,
      total
    };
  } finally {
    client.release();
  }
}