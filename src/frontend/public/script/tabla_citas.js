console.log("tabla_citas.js loaded");

let currentPage = 1;
let entriesPerPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const tablaCitasBody = document.getElementById('tablaCitasBody');
    const selectEntradas = document.getElementById('entriesPerPage');
    const paginacion = document.getElementById('paginacion');
    
    async function cargarCitas(page = 1, limit = 10) {
        console.log(`cargarCitas called with page: ${page}, limit: ${limit}`);
        try {
            const res = await fetch(`/api/citas?page=${page}&limit=${limit}`);
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            const data = await res.json();
            console.log(data);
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
                <td class="border px-2 py-1">${cita.horario}</td>
                <td class="border px-2 py-1">${cita.numero_cuenta}</td>
                <td class="border px-2 py-1">${cita.nombre_alumno}</td>
                <td class="border px-2 py-1">${cita.carrera}</td>
                <td class="border px-2 py-1 text-center"><input type="checkbox" ${cita.asistencia ? 'checked' : ''}></td>
                <td class="border px-2 py-1"><input type="text" value="${cita.atendido_por || ''}"></td>
                <td class="border px-2 py-1 text-center"><input type="checkbox" ${cita.documentacion ? 'checked' : ''}></td>
                <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full observacion-input" readonly style="cursor: pointer; background-color: #f9f9f9;" data-id-expediente="${cita.id_expediente}" data-id-alumno="${cita.numero_cuenta}">${cita.observaciones || ''}</textarea></td>
                <td class="border px-2 py-1 text-center">
                  <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded guardar-cita-btn" data-id="${cita.id_cita}">Guardar</button>
                </td>
            `;
            tablaCitasBody.appendChild(row);
        });
    }

    function renderizarPaginacion(total, page, limit) {
        paginacion.innerHTML = '';
        const totalPaginas = Math.ceil(total / limit);

        const info = document.createElement('div');
        info.innerText = `Mostrando ${((page - 1) * limit) + 1} a ${Math.min(page * limit, total)} de ${total} entradas`;
        paginacion.appendChild(info);

        const buttons = document.createElement('div');
        buttons.className = 'flex';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Anterior';
        prevButton.className = 'px-3 py-1 border rounded mr-2';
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
            pageButton.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            pageButton.addEventListener('click', () => {
                currentPage = i;
                cargarCitas(currentPage, entriesPerPage);
            });
            buttons.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Siguiente';
        nextButton.className = 'px-3 py-1 border rounded';
        nextButton.disabled = page === totalPaginas;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPaginas) {
                currentPage++;
                cargarCitas(currentPage, entriesPerPage);
            }
        });
        buttons.appendChild(nextButton);
        
        paginacion.appendChild(buttons);
    }

    tablaCitasBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('guardar-cita-btn')) {
            guardarCita(e.target);
        }
        if (e.target.classList.contains('observacion-input')) {
            const idExpediente = e.target.getAttribute('data-id-expediente');
            const idAlumno = e.target.getAttribute('data-id-alumno');

            const onSave = async (comentario, idTipo) => {
                if (idExpediente && idExpediente !== 'null') {
                    // Si hay expediente, usamos la ruta normal
                    await guardarObservacion(idExpediente, idTipo, comentario);
                } else {
                    // Si no hay expediente, creamos uno nuevo y la observación
                    await guardarObservacionParaAlumno(idAlumno, idTipo, comentario);
                }
            };

            window.openObservacionModal({ idExpediente, idAlumno, onSave });
        }
    });

    selectEntradas.addEventListener('change', () => {
        entriesPerPage = parseInt(selectEntradas.value, 10);
        currentPage = 1;
        cargarCitas(currentPage, entriesPerPage);
    });

    cargarCitas(currentPage, entriesPerPage);
});

async function guardarObservacion(id_expediente, id_tipo_observacion, detalle) {
    if (!detalle.trim()) {
        alert('Por favor, escriba un comentario.');
        return;
    }

    try {
        const res = await fetch('/api/observaciones', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                id_expediente, 
                id_tipo_observacion, 
                detalle 
            })
        });

        if (res.ok) {
            alert('Observación guardada correctamente.');
            location.reload();
        } else {
            const error = await res.json();
            alert(`Error al guardar la observación: ${error.message}`);
        }
    } catch (error) {
        console.error('Error al guardar la observación:', error);
        alert('Error al conectar con el servidor.');
    }
}

async function guardarObservacionParaAlumno(id_alumno, id_tipo_observacion, detalle) {
    if (!detalle.trim()) {
        alert('Por favor, escriba un comentario.');
        return;
    }

    try {
        const res = await fetch('/api/observaciones/alumno', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                id_alumno, 
                id_tipo_observacion, 
                detalle 
            })
        });

        if (res.ok) {
            alert('Observación guardada correctamente.');
            location.reload();
        } else {
            const error = await res.json();
            alert(`Error al guardar la observación: ${error.message}`);
        }
    } catch (error) {
        console.error('Error al guardar la observación:', error);
        alert('Error al conectar con el servidor.');
    }
}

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
