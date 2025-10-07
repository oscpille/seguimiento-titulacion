
import dotenv from 'dotenv';

dotenv.config();

export const SCHEMAS ={
    ACADEMICO: process.env.SCHEMA_ACADEMICO,
    TITULACION: process.env.SCHEMA_TITULACION ,
}