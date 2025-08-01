import { error } from "console";
import { FastifyInstance } from "fastify";
import { promise } from "zod";

export async function estadisticasTitulacion(fastify:FastifyInstance):Promise<{total:any,modalidad1:any,modalidad2:any,modalidad3:any}> {
    try {
        
            //remplazar esto con consultas a la BD
        const total ="1000";
        const modalidad1 = 200;
        const modalidad2 = 350;
        const modalidad3 = 450;
            
        
        return {total, modalidad1, modalidad2, modalidad3};
    } catch (error) {
        throw new Error("No se puedieron obtener los datos");
    }
}