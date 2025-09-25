import { FastifyInstance } from "fastify";

async function getCount(fastify: FastifyInstance, whereClause: string): Promise<number> {
    const query = `SELECT COUNT(DISTINCT e.id_expediente) as count FROM expedientes e ${whereClause}`;
    const result = await fastify.pg.query(query);
    return parseInt(result.rows[0].count, 10) || 0;
}

export async function getNotificationCounts(fastify: FastifyInstance) {
    const counts: { [key: string]: number } = {};

    // Nuevas Solicitudes
    counts.nuevas_solicitudes = await getCount(fastify, 
        `JOIN citas c ON e.id_cita = c.id_cita WHERE (c.asistio = TRUE AND c.documentos_recibidos = TRUE) AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)`
    );

    // Modalidades
    counts.modalidades = await getCount(fastify, 
        `JOIN citas c ON e.id_cita = c.id_cita WHERE (c.asistio = TRUE AND c.documentos_recibidos = TRUE) AND (e.id_forma_titulacion IS NULL OR e.id_forma_titulacion NOT IN (1, 2, 3, 4, 5)) AND (e.id_modalidad IS NOT NULL OR e.id_responsable IS NOT NULL)`
    );

    // Etapas por forma_titulacion
    counts.examen_profesional = await getCount(fastify, `WHERE e.id_forma_titulacion = 1`);
    counts.integracion_carpeta = await getCount(fastify, `WHERE e.id_forma_titulacion = 2`);
    counts.envio_dgae = await getCount(fastify, `WHERE e.id_forma_titulacion = 3`);
    counts.finalizados = await getCount(fastify, `WHERE e.id_forma_titulacion = 4`);
    counts.cancelados = await getCount(fastify, `WHERE e.id_forma_titulacion = 5`);

    return counts;
}