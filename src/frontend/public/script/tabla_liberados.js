console.log("tabla_liberados.js loaded");

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaBody = document.getElementById('tablaLiberadosBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');

    tablaBody.addEventListener('click', function(e) {
        if (e.target && e.target.classList.contains('observacion-input')) {
            const row = e.target.closest('tr');
            const idExpediente = e.target.closest('tr').querySelector('.guardar-cambios-btn').getAttribute('data-id-expediente');
            const idAlumno = row.querySelector('.observacion-input').getAttribute('data-id-alumno');
            
            // La función onSave que se pasará al modal
            const onSave = (comentario, idTipo) => {
                const liberado = row.querySelector('.siguiente-paso-checkbox').checked;
                guardarCambios(idExpediente, comentario, idTipo, liberado);
            };

            window.openObservacionModal({ idExpediente, idAlumno, onSave });
        }
    });

    async function guardarCambios(idExpediente, comentario, idTipo, liberado) {
        try {
            const res = await fetch(`/api/expedientes/${idExpediente}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ comentario, id_tipo_observacion: idTipo, liberado }),
            });
            if (!res.ok) throw new Error((await res.json()).message);
            alert('Cambios guardados correctamente.');
            cargarLiberados(currentPage, entriesPerPage);
            if (window.checkNotifications) {
                window.checkNotifications();
            }
        } catch (error) {
            console.error('Error:', error);
            alert(`Error al guardar: ${error.message}`);
        }
    }

    async function cargarLiberados(page = 1, limit = 10) {
        try {
            const url = `/api/expedientes/liberados?page=${page}&limit=${limit}`;
            const res = await fetch(url);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            renderizarTabla(data.expedientes, data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar expedientes liberados:', error);
            tablaBody.innerHTML = `<tr><td colspan="9" class="text-center text-red-500">Error al cargar los expedientes.</td></tr>`;
        }
    }

    function renderizarTabla(expedientes, total, page, limit) {
        tablaBody.innerHTML = '';
        const headers = document.getElementById('tablaLiberadosHeader');
        headers.innerHTML = `
            <tr>
                <th class="px-2 py-2">Cuenta</th>
                <th class="px-2 py-2">Nombre Completo</th>
                <th class="px-2 py-2">Carrera</th>
                <th class="px-2 py-2">Usuario</th>
                <th class="px-2 py-2">Modalidad</th>
                <th class="px-2 py-2">Opción de Titulación</th>
                <th class="px-2 py-2">Siguiente Paso</th>
                <th class="px-2 py-2">Observaciones</th>
                <th class="px-2 py-2">Tiempo Transcurrido</th>
                <th class="px-2 py-2">Guardar</th>
            </tr>
        `;

        if (!expedientes || expedientes.length === 0) {
            tablaBody.innerHTML = `<tr><td colspan="10" class="text-center">No hay expedientes liberados.</td></tr>`;
            return;
        }

        expedientes.forEach(expediente => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="border px-2 py-1">${expediente.cuenta}</td>
                <td class="border px-2 py-1">${expediente.nombre_completo}</td>
                <td class="border px-2 py-1">${expediente.carrera}</td>
                <td class="border px-2 py-1">${expediente.usuario}</td>
                <td class="border px-2 py-1">${expediente.tipo_modalidad}</td>
                <td class="border px-2 py-1">${expediente.opcion_titulacion}</td>
                <td class="border px-2 py-1 text-center">
                    <input type="checkbox" class="siguiente-paso-checkbox" ${expediente.liberado ? 'checked data-initial-checked' : ''}>
                </td>
                <td class="border px-2 py-1">
                    <textarea class="w-full p-1 border rounded observacion-input" rows="2" placeholder="Añadir observación..." readonly style="cursor: pointer; background-color: #f9f9f9;" data-id-alumno="${expediente.cuenta}"></textarea>
                </td>
                <td class="border px-2 py-1 text-center">${expediente.dias_transcurridos} días</td>
                <td class="border px-2 py-1 text-center">
                    <button class="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded guardar-cambios-btn" data-id-expediente="${expediente.id_expediente}">Guardar</button>
                </td>
            `;
            tablaBody.appendChild(row);
        });

        addEventListenersToRows();
        renderPaginationControls(total, page, limit);
    }

    function addEventListenersToRows() {
        document.querySelectorAll('.guardar-cambios-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const idExpediente = e.target.getAttribute('data-id-expediente');
                const row = button.closest('tr');
                const liberado = row.querySelector('.siguiente-paso-checkbox').checked; // Solo para detectar cambios
                const eraLiberado = row.querySelector('.siguiente-paso-checkbox').hasAttribute('data-initial-checked'); // Solo para detectar cambios

                // Si solo se cambia el checkbox sin abrir el modal de observación
                if (liberado !== eraLiberado) {
                    guardarCambios(idExpediente, '', null, liberado);
                } else {
                    alert('No hay cambios para guardar.');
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
        prevButton.addEventListener('click', () => { if (currentPage > 1) { currentPage--; cargarLiberados(currentPage, entriesPerPage); } });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => { currentPage = i; cargarLiberados(currentPage, entriesPerPage); });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded';
        nextButton.disabled = page === totalPages;
        nextButton.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; cargarLiberados(currentPage, entriesPerPage); } });
        buttons.appendChild(nextButton);

        paginationControls.appendChild(buttons);
    }

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1;
        cargarLiberados(currentPage, entriesPerPage);
    });

    cargarLiberados(currentPage, entriesPerPage);
});