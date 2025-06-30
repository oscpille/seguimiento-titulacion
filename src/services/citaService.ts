import { FastifyInstance } from "fastify";

export async function obtener_citas(fastify: FastifyInstance, query_citas: query_citas): Promise<{ citas: any; total: any; }> {
  const { limit } = query_citas;
  try {

    const citas = await fastify.pg.query(
      `select * from citas order by fecha desc, horario`,
      // [limit || 10],
    );
    const total = await fastify.pg.query(
      `select count(*) from citas;`
    );
    return {citas:citas.rows, total:total.rows[0]};
  } catch (error) {
    throw new Error('Error al obtener las citas');
  }

}

export async function actualizar_cita(fastify: FastifyInstance,cita : query_citas): Promise<void> {
  const {asistio, atentido_por, expediente_recibido, observaciones, id} = cita;
  try {
    const result = await fastify.pg.query(
      `UPDATE citas SET asistio = $1, atendido_por = $2, recibido = $3, observaciones = $4 WHERE id = $5`,
      [asistio, atentido_por, expediente_recibido, observaciones, id]
    );
    if (result.rowCount === 0) {
      throw new Error('Cita no encontrada');
      
    }
  } catch (error) {
    throw new Error('Error al actualizar la cita:'+ error);
  }
}