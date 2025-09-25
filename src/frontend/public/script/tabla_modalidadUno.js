console.log("tabla_modalidadUno.js loaded");

// Mapas para almacenar las opciones de titulación por modalidad
const opcionesPorModalidad = new Map();
let todasLasModalidades = [];
let todosLosResponsables = [];
let todasLasFormasTitulacion = [];

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaModalidadUnoBody = document.getElementById('tablaModalidadUnoBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');
    const filterModalidadSelect = document.getElementById('filterModalidad');

    async function cargarModalidadUno(page = 1, limit = 10, modalidad_tipo = '') {
        console.log(`cargarModalidadUno called with page: ${page}, limit: ${limit}, modalidad_tipo: ${modalidad_tipo}`);
        try {
            let url = `/api/expedientes/modalidadUno?page=${page}&limit=${limit}`;
            if (modalidad_tipo) {
                url += `&modalidad_tipo=${modalidad_tipo}`;
            }
            const res = await fetch(url);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            
            // Guardar datos para los dropdowns
            todasLasModalidades = data.modalidades;
            todosLosResponsables = data.responsables;
            todasLasFormasTitulacion = data.formas_titulacion;

            // Agrupar opciones por tipo de modalidad
            opcionesPorModalidad.clear();
            todasLasModalidades.forEach(mod => {
                if (!opcionesPorModalidad.has(mod.nombre)) {
                    opcionesPorModalidad.set(mod.nombre, []);
                }
                opcionesPorModalidad.get(mod.nombre).push({ id: mod.id_modalidad, nombre: mod.tipo });
            });

            // Actualizar el estatus de los expedientes mostrados
            if (data.modalidadUno && data.modalidadUno.length > 0) {
                const expedienteIds = data.modalidadUno.map(e => e.id_expediente);
                await fetch('/api/expedientes/estatus', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ids: expedienteIds, estatus: 'Modalidades' })
                });
            }

            renderizarTabla(data.modalidadUno, data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar expedientes de Modalidad Uno:', error);
            tablaModalidadUnoBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar los expedientes.</td></tr>`;
        }
    }

    function renderizarTabla(expedientes, total, page, limit) {
        tablaModalidadUnoBody.innerHTML = '';

        if (!expedientes || expedientes.length === 0) {
            tablaModalidadUnoBody.innerHTML = `<tr><td colspan="10" class="text-center">No hay expedientes en Modalidad Uno.</td></tr>`;
            return;
        }

        const gruposModalidad = [...opcionesPorModalidad.keys()].sort();
        const tipoModalidadOptionsHTML = gruposModalidad.map(grupo => `<option value="${grupo}">${grupo}</option>`).join('');
        const formasTitulacionOptionsHTML = todasLasFormasTitulacion.map(ft => `<option value="${ft.id}">${ft.proceso}</option>`).join('');


        expedientes.forEach(expediente => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="border px-2 py-1">${expediente.cuenta}</td>
                <td class="border px-2 py-1">${expediente.nombre_completo}</td>
                <td class="border px-2 py-1">${expediente.carrera}</td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (grupo) -->
                    <select class="w-full p-1 border rounded tipo-modalidad-select" data-initial-value="${expediente.tipo_modalidad}">
                        <option value="">Seleccionar...</option>
                        ${tipoModalidadOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (nombre específico) -->
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-initial-value="${expediente.opcion_titulacion}">
                         <option value="">Seleccionar...</option>
                         <!-- Opciones se llenan dinámicamente -->
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded forma-titulacion-select" data-initial-value="${expediente.id_forma_titulacion}">
                        <option value="">Seleccionar...</option>
                        ${formasTitulacionOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <textarea class="w-full p-1 border rounded observacion-input" rows="2" placeholder="Añadir observación..."></textarea>
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-observaciones-btn" data-id-alumno="${expediente.cuenta}">Observaciones</button>
                </td>
                <td class="border px-2 py-1 text-center">${expediente.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn" data-id-expediente="${expediente.id_expediente}">Guardar</button>
                </td>
            `;
            tablaModalidadUnoBody.appendChild(row);
        });

        document.querySelectorAll('select[data-initial-value]').forEach(select => {
            const initialValue = select.getAttribute('data-initial-value');
            if (initialValue && initialValue !== 'No asignada' && initialValue !== 'Inicio de trámite' && initialValue !== 'No asignado' && initialValue !== 'null' && initialValue !== null) {
                select.value = initialValue;
            } else {
                select.value = ""; // Establecer "Seleccionar..." por defecto
            }
        });

        addEventListenersToRows();
        renderPaginationControls(total, page, limit);
    }

    function addEventListenersToRows() {
        document.querySelectorAll('.tipo-modalidad-select').forEach(tipoSelect => {
            const row = tipoSelect.closest('tr');
            const opcionSelect = row.querySelector('.opcion-titulacion-select');

            function actualizarOpcionesModalidad(isInitialLoad = false) {
                const tipoSeleccionado = tipoSelect.value;
                const opciones = opcionesPorModalidad.get(tipoSeleccionado) || [];
                opcionSelect.innerHTML = '<option value="">Seleccionar...</option>';
                opciones.forEach(opt => {
                    opcionSelect.innerHTML += `<option value="${opt.nombre}">${opt.nombre}</option>`;
                });
                if (isInitialLoad) {
                    const initialValue = opcionSelect.getAttribute('data-initial-value');
                    if (initialValue && initialValue !== 'No asignada' && initialValue !== 'Inicio de trámite' && initialValue !== 'No asignado' && initialValue !== 'null' && initialValue !== null) {
                        opcionSelect.value = initialValue;
                    }
                }
            }

            // Actualizar al cambiar y al cargar
            tipoSelect.addEventListener('change', () => actualizarOpcionesModalidad(false));
            actualizarOpcionesModalidad(true); // Llenar al inicio
        });

        document.querySelectorAll('.ver-observaciones-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const idAlumno = e.target.getAttribute('data-id-alumno');
                window.location.href = `/observaciones?id_alumno=${idAlumno}`;
            });
        });

        document.querySelectorAll('.guardar-cambios-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const idExpediente = e.target.getAttribute('data-id-expediente');
                const row = e.target.closest('tr');
                const opcionTitulacion = row.querySelector('.opcion-titulacion-select').value;
                const idFormaTitulacion = row.querySelector('.forma-titulacion-select').value;
                const observacion = row.querySelector('.observacion-input').value;

                if (!opcionTitulacion && !idFormaTitulacion && !observacion.trim()) {
                    alert('No hay cambios para guardar.');
                    return;
                }

                let idModalidad = null;
                if (opcionTitulacion) {
                    const modalidadEncontrada = todasLasModalidades.find(m => m.tipo === opcionTitulacion);
                    if (modalidadEncontrada) {
                        idModalidad = modalidadEncontrada.id_modalidad;
                    } else {
                        alert(`La modalidad "${modalidad}" no es válida.`);
                        return;
                    }
                }

                try {
                    let changesSaved = false;
                    let observationSaved = false;

                    if (opcionTitulacion || idFormaTitulacion) {
                        const res = await fetch(`/api/expedientes/${idExpediente}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ 
                                id_modalidad: idModalidad, 
                                id_forma_titulacion: idFormaTitulacion ? parseInt(idFormaTitulacion, 10) : null,
                                responsable: null // No estamos actualizando el responsable desde aquí
                            }),
                        });
                        if (!res.ok) {
                            const errorData = await res.json();
                            throw new Error(errorData.message || 'Error al actualizar el expediente.');
                        }
                        changesSaved = true;
                    }

                    if (observacion.trim()) {
                        const resObs = await fetch(`/api/expedientes/${idExpediente}/observacion`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ comentario: observacion }),
                        });
                        if (!resObs.ok) {
                            const errorData = await resObs.json();
                            throw new Error(errorData.message || 'Error al guardar la observación.');
                        }
                        observationSaved = true;
                    }

                    if (changesSaved || observationSaved) {
                        alert('Cambios guardados correctamente.');
                        location.reload();
                    }

                } catch (error) {
                    console.error('Error:', error);
                    alert(`Error al guardar: ${error.message}`);
                }
            });
        });
    }

    function renderPaginationControls(total, page, limit) {
        const paginationControls = document.getElementById('paginationControls');
        if (!paginationControls) return;

        const totalPages = Math.ceil(total / limit);
        paginationControls.innerHTML = '';

        const info = document.createElement('div');
        info.innerText = `Mostrando ${((page - 1) * limit) + 1} a ${Math.min(page * limit, total)} de ${total} entradas`;
        paginationControls.appendChild(info);

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2';
        prevButton.disabled = page === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                const modalidad_tipo = filterModalidadSelect.value;
                cargarModalidadUno(currentPage, entriesPerPage, modalidad_tipo);
            }
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => {
                currentPage = i;
                const modalidad_tipo = filterModalidadSelect.value;
                cargarModalidadUno(currentPage, entriesPerPage, modalidad_tipo);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded';
        nextButton.disabled = page === totalPages;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                const modalidad_tipo = filterModalidadSelect.value;
                cargarModalidadUno(currentPage, entriesPerPage, modalidad_tipo);
            }
        });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1; // Reset to first page
        const modalidad_tipo = filterModalidadSelect.value;
        cargarModalidadUno(currentPage, entriesPerPage, modalidad_tipo);
    });

    filterModalidadSelect.addEventListener('change', (e) => {
        const modalidad_tipo = e.target.value;
        currentPage = 1; // Reset to first page
        cargarModalidadUno(currentPage, entriesPerPage, modalidad_tipo);
    });

    // Carga inicial
    cargarModalidadUno(currentPage, entriesPerPage, filterModalidadSelect.value);
});
