--
-- PostgreSQL database dump
--

\restrict I4Fu2zSxMsLkHc1W9NWhIv6j2rKmNdGcnZBI8jXWwOKbSfHvoqLbdVAQR72Hbr7

-- Dumped from database version 17.6 (Debian 17.6-0+deb13u1)
-- Dumped by pg_dump version 17.6 (Debian 17.6-0+deb13u1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: log_expediente_estatus(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.log_expediente_estatus() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Comprueba si el valor de la columna 'estatus' ha cambiado.
    IF NEW.estatus IS DISTINCT FROM OLD.estatus THEN
        -- Inserta un nuevo registro en el historial con el estatus anterior.
        INSERT INTO historial_expedientes
            (id_alumno,
             id_expediente,
             id_usuario_accion,
             accion,
             campo_estatus, -- Columna renombrada
             valor_anterior,
             valor_nuevo,
             comentario)
        VALUES
            (OLD.id_alumno,
             OLD.id_expediente,
             -- Intenta obtener el usuario de la sesión de la app, si no, es NULL.
             current_setting('app.current_user_id', true)::INT,
             'UPDATE',
             OLD.estatus, -- Guarda el estatus que tenía ANTES del cambio.
             OLD.estatus,
             NEW.estatus,
             'Cambio de estatus del expediente');
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.log_expediente_estatus() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alumnos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.alumnos (
    id_alumno character(9) NOT NULL,
    nombre character varying(100) NOT NULL,
    apellido_paterno character varying(100),
    apellido_materno character varying(100),
    clave_carrera character(5)
);


ALTER TABLE public.alumnos OWNER TO postgres;

--
-- Name: carreras; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.carreras (
    clave_carrera character(5) NOT NULL,
    nombre character varying(255) NOT NULL
);


ALTER TABLE public.carreras OWNER TO postgres;

--
-- Name: citas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.citas (
    id_cita integer NOT NULL,
    fecha_hora timestamp without time zone NOT NULL,
    id_alumno character(9),
    id_receptor integer,
    asistio boolean,
    documentos_recibidos boolean
);


ALTER TABLE public.citas OWNER TO postgres;

--
-- Name: citas_id_cita_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.citas_id_cita_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.citas_id_cita_seq OWNER TO postgres;

--
-- Name: citas_id_cita_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.citas_id_cita_seq OWNED BY public.citas.id_cita;


--
-- Name: expedientes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.expedientes (
    id_expediente integer NOT NULL,
    id_alumno character(9),
    id_modalidad integer,
    id_responsable integer,
    id_cita integer,
    estatus character varying(50),
    fecha_inicio timestamp without time zone,
    fecha_examen timestamp without time zone,
    recepcion_acta timestamp without time zone,
    envio_acta timestamp without time zone,
    id_revision integer
);


ALTER TABLE public.expedientes OWNER TO postgres;

--
-- Name: expedientes_id_expediente_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.expedientes_id_expediente_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.expedientes_id_expediente_seq OWNER TO postgres;

--
-- Name: expedientes_id_expediente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.expedientes_id_expediente_seq OWNED BY public.expedientes.id_expediente;


--
-- Name: revision; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.revision (
    id integer NOT NULL,
    rev_oficinista character varying(255) NOT NULL,
    rev_jefe character varying(255),
    rev_acad character varying(255)
);


ALTER TABLE public.revision OWNER TO postgres;

--
-- Name: forma_titulacion_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.forma_titulacion_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.forma_titulacion_id_seq OWNER TO postgres;

--
-- Name: forma_titulacion_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.forma_titulacion_id_seq OWNED BY public.revision.id;


--
-- Name: historial_expedientes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.historial_expedientes (
    id_historial integer NOT NULL,
    id_alumno character(9),
    id_expediente integer,
    id_usuario_accion integer,
    fecha_hora timestamp without time zone DEFAULT now() NOT NULL,
    accion character varying(50) NOT NULL,
    campo_estatus character varying(100),
    valor_anterior text,
    valor_nuevo text,
    comentario text
);


ALTER TABLE public.historial_expedientes OWNER TO postgres;

--
-- Name: historial_expedientes_id_historial_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.historial_expedientes_id_historial_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.historial_expedientes_id_historial_seq OWNER TO postgres;

--
-- Name: historial_expedientes_id_historial_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.historial_expedientes_id_historial_seq OWNED BY public.historial_expedientes.id_historial;


--
-- Name: modalidades; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.modalidades (
    id_modalidad integer NOT NULL,
    nombre character varying(255) NOT NULL,
    tipo character varying(255)
);


ALTER TABLE public.modalidades OWNER TO postgres;

--
-- Name: modalidades_id_modalidad_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.modalidades_id_modalidad_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.modalidades_id_modalidad_seq OWNER TO postgres;

--
-- Name: modalidades_id_modalidad_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.modalidades_id_modalidad_seq OWNED BY public.modalidades.id_modalidad;


--
-- Name: observaciones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.observaciones (
    id_observacion integer NOT NULL,
    id_expediente integer,
    id_cita integer,
    fecha_hora timestamp without time zone NOT NULL,
    tipo character varying(100),
    detalle text,
    atendido boolean
);


ALTER TABLE public.observaciones OWNER TO postgres;

--
-- Name: observaciones_id_observacion_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.observaciones_id_observacion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.observaciones_id_observacion_seq OWNER TO postgres;

--
-- Name: observaciones_id_observacion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.observaciones_id_observacion_seq OWNED BY public.observaciones.id_observacion;


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.usuarios (
    id_usuario integer NOT NULL,
    nombre character varying(100) NOT NULL,
    apellido_paterno character varying(100),
    apellido_materno character varying(100),
    turno character(1),
    usuario character varying(20),
    password character varying(100) NOT NULL,
    rol character varying(30),
    CONSTRAINT usuarios_turno_check CHECK ((turno = ANY (ARRAY['M'::bpchar, 'V'::bpchar])))
);


ALTER TABLE public.usuarios OWNER TO postgres;

--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.usuarios_id_usuario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.usuarios_id_usuario_seq OWNER TO postgres;

--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.usuarios_id_usuario_seq OWNED BY public.usuarios.id_usuario;


--
-- Name: citas id_cita; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citas ALTER COLUMN id_cita SET DEFAULT nextval('public.citas_id_cita_seq'::regclass);


--
-- Name: expedientes id_expediente; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes ALTER COLUMN id_expediente SET DEFAULT nextval('public.expedientes_id_expediente_seq'::regclass);


--
-- Name: historial_expedientes id_historial; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_expedientes ALTER COLUMN id_historial SET DEFAULT nextval('public.historial_expedientes_id_historial_seq'::regclass);


--
-- Name: modalidades id_modalidad; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.modalidades ALTER COLUMN id_modalidad SET DEFAULT nextval('public.modalidades_id_modalidad_seq'::regclass);


--
-- Name: observaciones id_observacion; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.observaciones ALTER COLUMN id_observacion SET DEFAULT nextval('public.observaciones_id_observacion_seq'::regclass);


--
-- Name: revision id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.revision ALTER COLUMN id SET DEFAULT nextval('public.forma_titulacion_id_seq'::regclass);


--
-- Name: usuarios id_usuario; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios ALTER COLUMN id_usuario SET DEFAULT nextval('public.usuarios_id_usuario_seq'::regclass);


--
-- Name: alumnos alumnos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alumnos
    ADD CONSTRAINT alumnos_pkey PRIMARY KEY (id_alumno);


--
-- Name: carreras carreras_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.carreras
    ADD CONSTRAINT carreras_pkey PRIMARY KEY (clave_carrera);


--
-- Name: citas citas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citas
    ADD CONSTRAINT citas_pkey PRIMARY KEY (id_cita);


--
-- Name: expedientes expedientes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_pkey PRIMARY KEY (id_expediente);


--
-- Name: revision forma_titulacion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.revision
    ADD CONSTRAINT forma_titulacion_pkey PRIMARY KEY (id);


--
-- Name: historial_expedientes historial_expedientes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_expedientes
    ADD CONSTRAINT historial_expedientes_pkey PRIMARY KEY (id_historial);


--
-- Name: modalidades modalidades_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.modalidades
    ADD CONSTRAINT modalidades_pkey PRIMARY KEY (id_modalidad);


--
-- Name: observaciones observaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.observaciones
    ADD CONSTRAINT observaciones_pkey PRIMARY KEY (id_observacion);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id_usuario);


--
-- Name: alumnos alumnos_clave_carrera_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alumnos
    ADD CONSTRAINT alumnos_clave_carrera_fkey FOREIGN KEY (clave_carrera) REFERENCES public.carreras(clave_carrera);


--
-- Name: citas citas_id_alumno_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citas
    ADD CONSTRAINT citas_id_alumno_fkey FOREIGN KEY (id_alumno) REFERENCES public.alumnos(id_alumno);


--
-- Name: citas citas_id_receptor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citas
    ADD CONSTRAINT citas_id_receptor_fkey FOREIGN KEY (id_receptor) REFERENCES public.usuarios(id_usuario);


--
-- Name: expedientes expedientes_id_alumno_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_alumno_fkey FOREIGN KEY (id_alumno) REFERENCES public.alumnos(id_alumno);


--
-- Name: expedientes expedientes_id_cita_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_cita_fkey FOREIGN KEY (id_cita) REFERENCES public.citas(id_cita);


--
-- Name: expedientes expedientes_id_forma_titulacion_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_forma_titulacion_fkey FOREIGN KEY (id_revision) REFERENCES public.revision(id);


--
-- Name: expedientes expedientes_id_modalidad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_modalidad_fkey FOREIGN KEY (id_modalidad) REFERENCES public.modalidades(id_modalidad);


--
-- Name: expedientes expedientes_id_responsable_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_responsable_fkey FOREIGN KEY (id_responsable) REFERENCES public.usuarios(id_usuario);


--
-- Name: historial_expedientes historial_expedientes_id_alumno_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_expedientes
    ADD CONSTRAINT historial_expedientes_id_alumno_fkey FOREIGN KEY (id_alumno) REFERENCES public.alumnos(id_alumno);


--
-- Name: historial_expedientes historial_expedientes_id_expediente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_expedientes
    ADD CONSTRAINT historial_expedientes_id_expediente_fkey FOREIGN KEY (id_expediente) REFERENCES public.expedientes(id_expediente);


--
-- Name: historial_expedientes historial_expedientes_id_usuario_accion_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_expedientes
    ADD CONSTRAINT historial_expedientes_id_usuario_accion_fkey FOREIGN KEY (id_usuario_accion) REFERENCES public.usuarios(id_usuario);


--
-- Name: observaciones observaciones_id_cita_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.observaciones
    ADD CONSTRAINT observaciones_id_cita_fkey FOREIGN KEY (id_cita) REFERENCES public.citas(id_cita);


--
-- Name: observaciones observaciones_id_expediente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.observaciones
    ADD CONSTRAINT observaciones_id_expediente_fkey FOREIGN KEY (id_expediente) REFERENCES public.expedientes(id_expediente);


--
-- Name: TABLE alumnos; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.alumnos TO pille;


--
-- Name: TABLE carreras; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.carreras TO pille;


--
-- Name: TABLE citas; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.citas TO pille;


--
-- Name: SEQUENCE citas_id_cita_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.citas_id_cita_seq TO pille;


--
-- Name: TABLE expedientes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.expedientes TO pille;


--
-- Name: SEQUENCE expedientes_id_expediente_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.expedientes_id_expediente_seq TO pille;


--
-- Name: TABLE historial_expedientes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.historial_expedientes TO pille;


--
-- Name: SEQUENCE historial_expedientes_id_historial_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.historial_expedientes_id_historial_seq TO pille;


--
-- Name: TABLE modalidades; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.modalidades TO pille;


--
-- Name: SEQUENCE modalidades_id_modalidad_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.modalidades_id_modalidad_seq TO pille;


--
-- Name: TABLE observaciones; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.observaciones TO pille;


--
-- Name: SEQUENCE observaciones_id_observacion_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.observaciones_id_observacion_seq TO pille;


--
-- Name: TABLE usuarios; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.usuarios TO pille;


--
-- Name: SEQUENCE usuarios_id_usuario_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.usuarios_id_usuario_seq TO pille;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: pille
--

ALTER DEFAULT PRIVILEGES FOR ROLE pille IN SCHEMA public GRANT ALL ON TABLES TO pille;


--
-- PostgreSQL database dump complete
--

\unrestrict I4Fu2zSxMsLkHc1W9NWhIv6j2rKmNdGcnZBI8jXWwOKbSfHvoqLbdVAQR72Hbr7

