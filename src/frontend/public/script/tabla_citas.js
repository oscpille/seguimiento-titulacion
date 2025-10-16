console.log("tabla_citas.js loaded");

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaCitasBody = document.getElementById('tablaCitasBody');
    const entriesPerPageSelect = document.getElementById('entriesPerPage');
    const searchButton = document.getElementById('searchButton');
    const clearButton = document.getElementById('clearButton');
    const searchCuenta = document.getElementById('searchCuenta');
    const searchNombre = document.getElementById('searchNombre');
    const searchPrimerApellido = document.getElementById('searchPrimerApellido');
    const searchSegundoApellido = document.getElementById('searchSegundoApellido');
    const searchCarrera = document.getElementById('searchCarrera');

    const filterInputs = [searchCuenta, searchNombre, searchPrimerApellido, searchSegundoApellido, searchCarrera];

    async function loadCarreras() {
        try {
            const res = await fetch('/api/carreras');
            const carreras = await res.json();
            carreras.forEach(carrera => {
                const option = document.createElement('option');
                option.value = carrera.id;
                option.textContent = `${carrera.id} - ${carrera.nombre}`;
                searchCarrera.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar carreras:', error);
        }
    }
    
    async function cargarCitas(page = 1, limit = entriesPerPage) {
        const params = new URLSearchParams({
            page,
            limit,
            cuenta: searchCuenta.value,
            nombre: searchNombre.value,
            primer_apellido: searchPrimerApellido.value,
            segundo_apellido: searchSegundoApellido.value,
            carrera: searchCarrera.value
        });
        try {
            const res = await fetch(`/api/citas?${params.toString()}`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            renderizarTabla(data.citas);
            renderizarPaginacion(data.total, page, limit);
        } catch (error) {
            console.error('Error al cargar citas:', error);
            tablaCitasBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar las citas.</td></tr>`;
        }
    }

    function renderizarTabla(citas) {
        tablaCitasBody.innerHTML = '';

        if (!citas || citas.length === 0) {
            tablaCitasBody.innerHTML = `<tr><td colspan="10" class="text-center">No hay citas.</td></tr>`;
            return;
        }

        citas.forEach(cita => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="border px-2 py-1">${cita.fecha}</td>
                <td class="border px-2 py-1">${cita.hora}</td>
                <td class="border px-2 py-1">${cita.numero_cuenta}</td>
                <td class="border px-2 py-1">${cita.nombre_alumno}</td>
                <td class="border px-2 py-1">${cita.carrera}</td>
                <td class="border px-2 py-1 text-center">
                    <label class="flex justify-center items-center h-full w-full p-2 cursor-pointer"><input type="checkbox" class="h-5 w-5" ${cita.asistencia ? 'checked' : ''}></label>
                </td>
                <td class="border px-2 py-1"><input type="text" value="${cita.atendido_por || ''}"></td>
                <td class="border px-2 py-1 text-center">
                    <label class="flex justify-center items-center h-full w-full p-2 cursor-pointer"><input type="checkbox" class="h-5 w-5" ${cita.documentacion ? 'checked' : ''}></label>
                </td>
                <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full observacion-input" readonly style="cursor: pointer; background-color: #f9f9f9;" data-id-expediente="${cita.id_expediente}" data-id-alumno="${cita.numero_cuenta}" data-id-cita="${cita.id_cita}">${cita.observaciones || ''}</textarea></td>
                <td class="border px-2 py-1 text-center">
                  <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded guardar-cita-btn" data-id="${cita.id_cita}">Guardar</button>
                </td>
            `;
            tablaCitasBody.appendChild(row);
        });
    }

    function renderizarPaginacion(total, page, limit) {
        const paginationControls = document.getElementById('paginationControls');
        const paginationInfo = document.getElementById('paginationInfo');
        if (!paginationControls || !paginationInfo) return;

        paginationControls.innerHTML = '';
        paginationInfo.innerHTML = '';

        const totalPaginas = Math.ceil(total / limit);

        paginationInfo.innerText = `Mostrando ${((page - 1) * limit) + 1} a ${Math.min(page * limit, total)} de ${total} entradas`;

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2 disabled:opacity-50';
        prevButton.disabled = page === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                cargarCitas(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(prevButton);

        for (let i = 1; i <= totalPaginas; i++) {
            const pageButton = document.createElement('button');
            pageButton.innerText = i;
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : 'hover:bg-gray-200'}`;
            pageButton.addEventListener('click', () => {
                currentPage = i;
                cargarCitas(currentPage, entriesPerPage);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded disabled:opacity-50';
        nextButton.disabled = page === totalPaginas;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPaginas) {
                currentPage++;
                cargarCitas(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(nextButton);
        
        paginationControls.appendChild(buttons);
    }

    tablaCitasBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('guardar-cita-btn')) {
            guardarCita(e.target);
        }
        if (e.target.classList.contains('observacion-input')) {
            const idExpediente = e.target.getAttribute('data-id-expediente');
            const idAlumno = e.target.getAttribute('data-id-alumno');
            const idCita = e.target.getAttribute('data-id-cita');

            window.openObservacionModal({ idExpediente, idAlumno, idCita });
        }
    });

    entriesPerPageSelect.addEventListener('change', (e) => {
        entriesPerPage = parseInt(e.target.value, 10);
        currentPage = 1;
        cargarCitas(currentPage, entriesPerPage);
    });

    searchButton.addEventListener('click', () => {
        currentPage = 1;
        cargarCitas(currentPage, entriesPerPage);
    });

    clearButton.addEventListener('click', () => {
        filterInputs.forEach(input => {
            if (input.tagName === 'SELECT') {
                input.value = '';
            } else {
                input.value = '';
            }
        });
        currentPage = 1;
        cargarCitas(currentPage, entriesPerPage);
    });

    filterInputs.forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchButton.click();
            }
        });
    });

    // Para autocompletar desde la URL
    const urlParams = new URLSearchParams(window.location.search);
    const cuentaFromUrl = urlParams.get('cuenta');
    if (cuentaFromUrl) {
        searchCuenta.value = cuentaFromUrl;
    }

    loadCarreras();
    cargarCitas(currentPage, entriesPerPage);
});

async function guardarCita(button) {
    const row = button.closest('tr');
    const asistencia = row.cells[5].querySelector('input').checked;
    const atentido_por = row.cells[6].querySelector('input').value;
    const documentacion = row.cells[7].querySelector('input').checked;
    const observaciones = row.cells[8].querySelector('textarea').value;
    const idCita = button.getAttribute('data-id');
    const cita = {
        asistencia: asistencia,
        atentido_por: atentido_por,
        documentacion: documentacion,
        observaciones: observaciones,
    };

    try {
        const res = await fetch(`/api/citas/${idCita}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(cita)
        });
        if (res.ok) {
            // Idealmente, se podría actualizar solo la fila en el DOM.
            // Por simplicidad y para asegurar consistencia, recargamos.
            alert('Cita guardada correctamente.');
            location.reload();
        } else {
            // Intenta parsear el error del servidor para un mensaje más claro.
            const errorData = await res.json().catch(() => ({ message: 'Error desconocido del servidor.' }));
            alert(`Error al guardar la cita: ${errorData.message}`);
        }
    } catch (err) {
        console.error(err);
        alert('Error de conexión al guardar la cita.');
    }
}
