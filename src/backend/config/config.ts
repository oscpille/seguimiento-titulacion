
import dotenv from 'dotenv';

dotenv.config();

export const SCHEMAS ={
    ACADEMICO: process.env.SCHEMA_ACADEMICO ?? 'public',
    TITULACION: process.env.SCHEMA_TITULACION  ?? 'public',
}