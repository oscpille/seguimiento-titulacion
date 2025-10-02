--
-- PostgreSQL database dump
--

\restrict T5fkYabapZoBTLO5BAwWqur67cObTthN2LHdlgrTy4bJ0GcWCqa0FATbeAcSWzT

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
    IF NEW.estatus IS DISTINCT FROM OLD.estatus THEN
        INSERT INTO historial_expedientes (
            id_alumno,
            id_expediente,
            id_usuario_accion,
            campo_estatus,
            comentario
        ) VALUES (
            OLD.id_alumno,
            OLD.id_expediente,
            current_setting('app.current_user_id', true)::INT,
            OLD.estatus,
            'Cambio de estatus del expediente'
        );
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
    asistencia boolean,
    documentacion boolean
);


ALTER TABLE public.citas OWNER TO postgres;

--
-- Name: citas_id_cita_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.citas_id_cita_seq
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
-- Name: examen_profesional; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.examen_profesional (
    id_examen integer NOT NULL,
    fecha_examen timestamp without time zone,
    aprobacion boolean,
    reagendacion timestamp without time zone,
    id_exa_alumno character(9)
);


ALTER TABLE public.examen_profesional OWNER TO postgres;

--
-- Name: examen_profesional_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.examen_profesional_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.examen_profesional_id_seq OWNER TO postgres;

--
-- Name: examen_profesional_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.examen_profesional_id_seq OWNED BY public.examen_profesional.id_examen;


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
    id_rev_ofic integer,
    id_rev_jefe integer,
    id_rev_acad integer,
    prioridad character varying(50),
    id_examen integer
);


ALTER TABLE public.expedientes OWNER TO postgres;

--
-- Name: expedientes_id_expediente_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.expedientes_id_expediente_seq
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
-- Name: historial_expedientes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.historial_expedientes (
    id_historial integer NOT NULL,
    id_alumno character(9),
    id_expediente integer,
    id_usuario_accion integer,
    fecha_hora timestamp without time zone DEFAULT now() NOT NULL,
    campo_estatus character varying(100),
    comentario text
);


ALTER TABLE public.historial_expedientes OWNER TO postgres;

--
-- Name: historial_expedientes_id_historial_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.historial_expedientes_id_historial_seq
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
    id_tipo_observacion integer,
    detalle text,
    atendido boolean
);


ALTER TABLE public.observaciones OWNER TO postgres;

--
-- Name: observaciones_id_observacion_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.observaciones_id_observacion_seq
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
-- Name: revision; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.revision (
    id integer NOT NULL,
    rev_estatus character varying(255) NOT NULL
);


ALTER TABLE public.revision OWNER TO postgres;

--
-- Name: revision_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.revision_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.revision_id_seq OWNER TO postgres;

--
-- Name: revision_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.revision_id_seq OWNED BY public.revision.id;


--
-- Name: tipo_observaciones; Type: TABLE; Schema: public; Owner: pille
--

CREATE TABLE public.tipo_observaciones (
    id_tipo_observacion integer NOT NULL,
    tipo_observacion character varying(100) NOT NULL
);


ALTER TABLE public.tipo_observaciones OWNER TO pille;

--
-- Name: tipo_observaciones_id_tipo_observacion_seq; Type: SEQUENCE; Schema: public; Owner: pille
--

CREATE SEQUENCE public.tipo_observaciones_id_tipo_observacion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tipo_observaciones_id_tipo_observacion_seq OWNER TO pille;

--
-- Name: tipo_observaciones_id_tipo_observacion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pille
--

ALTER SEQUENCE public.tipo_observaciones_id_tipo_observacion_seq OWNED BY public.tipo_observaciones.id_tipo_observacion;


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
-- Name: examen_profesional id_examen; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examen_profesional ALTER COLUMN id_examen SET DEFAULT nextval('public.examen_profesional_id_seq'::regclass);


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

ALTER TABLE ONLY public.revision ALTER COLUMN id SET DEFAULT nextval('public.revision_id_seq'::regclass);


--
-- Name: tipo_observaciones id_tipo_observacion; Type: DEFAULT; Schema: public; Owner: pille
--

ALTER TABLE ONLY public.tipo_observaciones ALTER COLUMN id_tipo_observacion SET DEFAULT nextval('public.tipo_observaciones_id_tipo_observacion_seq'::regclass);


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
-- Name: examen_profesional examen_profesional_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examen_profesional
    ADD CONSTRAINT examen_profesional_pkey PRIMARY KEY (id_examen);


--
-- Name: expedientes expedientes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_pkey PRIMARY KEY (id_expediente);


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
-- Name: revision revision_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.revision
    ADD CONSTRAINT revision_pkey PRIMARY KEY (id);


--
-- Name: tipo_observaciones tipo_observaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: pille
--

ALTER TABLE ONLY public.tipo_observaciones
    ADD CONSTRAINT tipo_observaciones_pkey PRIMARY KEY (id_tipo_observacion);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id_usuario);


--
-- Name: expedientes trg_log_estatus; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_log_estatus AFTER UPDATE OF estatus ON public.expedientes FOR EACH ROW EXECUTE FUNCTION public.log_expediente_estatus();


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
-- Name: expedientes expedientes_id_examen_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_examen_fkey FOREIGN KEY (id_examen) REFERENCES public.examen_profesional(id_examen);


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
-- Name: expedientes expedientes_id_rev_acad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_rev_acad_fkey FOREIGN KEY (id_rev_acad) REFERENCES public.revision(id);


--
-- Name: expedientes expedientes_id_rev_jefe_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_rev_jefe_fkey FOREIGN KEY (id_rev_jefe) REFERENCES public.revision(id);


--
-- Name: expedientes expedientes_id_rev_ofic_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expedientes
    ADD CONSTRAINT expedientes_id_rev_ofic_fkey FOREIGN KEY (id_rev_ofic) REFERENCES public.revision(id);


--
-- Name: examen_profesional fk_examen_alumno; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examen_profesional
    ADD CONSTRAINT fk_examen_alumno FOREIGN KEY (id_exa_alumno) REFERENCES public.alumnos(id_alumno);


--
-- Name: observaciones fk_tipo_observacion; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.observaciones
    ADD CONSTRAINT fk_tipo_observacion FOREIGN KEY (id_tipo_observacion) REFERENCES public.tipo_observaciones(id_tipo_observacion);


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
-- Name: TABLE examen_profesional; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.examen_profesional TO pille;


--
-- Name: SEQUENCE examen_profesional_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.examen_profesional_id_seq TO pille;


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
-- Name: TABLE revision; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.revision TO pille;


--
-- Name: SEQUENCE revision_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.revision_id_seq TO pille;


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

\unrestrict T5fkYabapZoBTLO5BAwWqur67cObTthN2LHdlgrTy4bJ0GcWCqa0FATbeAcSWzT

