console.log("tabla_modalidadUno.js loaded");

// Mapas para almacenar las opciones de titulación por modalidad
const opcionesPorModalidad = new Map();
let todasLasModalidades = [];
let todosLosResponsables = [];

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

            // Agrupar opciones por tipo de modalidad
            opcionesPorModalidad.clear();
            data.modalidades.forEach(mod => {
                if (!opcionesPorModalidad.has(mod.tipo)) {
                    opcionesPorModalidad.set(mod.tipo, []);
                }
                opcionesPorModalidad.get(mod.tipo).push({ id: mod.id_modalidad, nombre: mod.nombre });
            });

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

        const gruposModalidad = [...opcionesPorModalidad.keys()];
        const responsablesOptions = todosLosResponsables.map(r => `<option value="${r.nombre_completo}">${r.nombre_completo}</option>`).join('');
        const tipoModalidadOptionsHTML = gruposModalidad.map(grupo => `<option value="${grupo}">${grupo}</option>`).join('');

        const nombreModalidadOptionsHTML = (tipoSeleccionado) => {
            const opciones = opcionesPorModalidad.get(tipoSeleccionado) || [];
            return opciones.map(opt => `<option value="${opt.nombre}">${opt.nombre}</option>`).join('');
        };

        expedientes.forEach(expediente => {
            const row = document.createElement('tr');
            let opcionesNombreModalidadIniciales = '';
            if (expediente.opcion_titulacion && expediente.opcion_titulacion !== 'No asignada') {
                opcionesNombreModalidadIniciales = nombreModalidadOptionsHTML(expediente.opcion_titulacion);
            }

            row.innerHTML = `
                <td class="border px-2 py-1">${expediente.cuenta}</td>
                <td class="border px-2 py-1">${expediente.nombre_completo}</td>
                <td class="border px-2 py-1">${expediente.carrera}</td>
                <td class="border px-2 py-1"> <!-- Columna Modalidad (nombre) -->
                    <select class="w-full p-1 border rounded opcion-titulacion-select" data-initial-value="${expediente.modalidad}" ${!opcionesNombreModalidadIniciales ? 'disabled' : ''}>
                         <option value="">Seleccionar...</option>
                         ${opcionesNombreModalidadIniciales}
                    </select>
                </td>
                <td class="border px-2 py-1"> <!-- Columna Opción de Titulación (tipo) -->
                    <select class="w-full p-1 border rounded tipo-modalidad-select" data-initial-value="${expediente.opcion_titulacion}">
                        <option value="">Seleccionar...</option>
                        ${tipoModalidadOptionsHTML}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <select class="w-full p-1 border rounded responsable-select" data-initial-value="${expediente.responsable}">
                        <option value="">Seleccionar...</option>
                        ${responsablesOptions}
                    </select>
                </td>
                <td class="border px-2 py-1">
                    <textarea class="w-full p-1 border rounded observacion-input" rows="2" placeholder="Añadir observación..."></textarea>
                </td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded ver-observaciones-btn" data-id-alumno="${expediente.cuenta}">Ver Observaciones</button>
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
            if (initialValue && initialValue !== 'No asignada' && initialValue !== 'Inicio de trámite' && initialValue !== 'No asignado') {
                select.value = initialValue;
            }
        });

        addEventListenersToRows();
        renderPaginationControls(total, page, limit);
    }

    function addEventListenersToRows() {
        document.querySelectorAll('.tipo-modalidad-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const tipoSeleccionado = e.target.value;
                const row = e.target.closest('tr');
                const opcionSelect = row.querySelector('.opcion-titulacion-select');
                opcionSelect.innerHTML = '<option value="">Seleccionar...</option>';
                if (tipoSeleccionado) {
                    const opciones = opcionesPorModalidad.get(tipoSeleccionado) || [];
                    opcionSelect.innerHTML += opciones.map(opt => `<option value="${opt.nombre}">${opt.nombre}</option>`).join('');
                }
                opcionSelect.disabled = !tipoSeleccionado;
            });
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
                const tipoModalidad = row.querySelector('.tipo-modalidad-select').value;
                const responsable = row.querySelector('.responsable-select').value;
                const observacion = row.querySelector('.observacion-input').value;

                if (!tipoModalidad && !opcionTitulacion && !responsable && !observacion.trim()) {
                    alert('No hay cambios para guardar.');
                    return;
                }

                let idModalidad = null;
                if (opcionTitulacion) {
                    const modalidadEncontrada = todasLasModalidades.find(m => m.nombre === opcionTitulacion);
                    if (modalidadEncontrada) {
                        idModalidad = modalidadEncontrada.id_modalidad;
                    }
                }

                try {
                    let changesSaved = false;
                    let observationSaved = false;

                    if (opcionTitulacion || responsable) {
                        const res = await fetch(`/api/expedientes/${idExpediente}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id_modalidad: idModalidad, opcion_titulacion: opcionTitulacion, responsable: responsable, tipo_modalidad: tipoModalidad }),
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
