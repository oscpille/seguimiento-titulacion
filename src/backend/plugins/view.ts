import { FastifyInstance } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import fastifyView from '@fastify/view';
import ejs from 'ejs';
import path from 'path';

async function viewPlugin(fastify: FastifyInstance) {
  fastify.register(fastifyView, {
    engine: {
      ejs: ejs,
    },
    // Se establece el directorio raíz para tus plantillas.
    root: path.join(__dirname, '../../frontend/views'),
    // El archivo de layout global.
    layout: 'layout.ejs',
    // Permite usar <%- include('partials/header') %> sin la extensión .ejs.
    includeViewExtension: true, 
    options: {
      // Ayuda a EJS a resolver las rutas de los 'includes' desde el directorio raíz.
      filename: path.resolve(path.join(__dirname, '../../frontend/views')),
    }
  });
}

export default fastifyPlugin(viewPlugin);