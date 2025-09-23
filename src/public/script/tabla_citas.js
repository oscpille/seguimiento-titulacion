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
                <td class="border px-2 py-1">${cita.Fecha}</td>
                <td class="border px-2 py-1">${cita.Horario}</td>
                <td class="border px-2 py-1">${cita["Número de cuenta"]}</td>
                <td class="border px-2 py-1">${cita["Nombre del alumno"]}</td>
                <td class="border px-2 py-1">${cita.Carrera}</td>
                <td class="border px-2 py-1 text-center"><input type="checkbox" ${cita["¿Vino?"] === 'Sí' ? 'checked' : ''}></td>
                <td class="border px-2 py-1"><input type="text" value="${cita["¿Quién le atendió?"]}"></td>
                <td class="border px-2 py-1 text-center"><input type="checkbox" ${cita["¿Se recibió?"] === 'Sí' ? 'checked' : ''}></td>
                <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full">${cita.Observaciones}</textarea></td>
                <td class="border px-2 py-1 text-center">
                  <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded" data-id="${cita.id}" onclick="guardarCita(this)">Guardar</button>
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

    selectEntradas.addEventListener('change', () => {
        entriesPerPage = parseInt(selectEntradas.value, 10);
        currentPage = 1;
        cargarCitas(currentPage, entriesPerPage);
    });

    cargarCitas(currentPage, entriesPerPage);
});

async function guardarCita(button) {
    const row = button.closest('tr');
    const asistio = row.children[5].querySelector('input').checked;
    const atentido_por = row.children[6].querySelector('input').value;
    const documentos_recibidos = row.children[7].querySelector('input').checked;
    const observaciones = row.children[8].querySelector('textarea').value;
    const idCita = button.getAttribute('data-id');
    const cita = {
        asistio: asistio,
        atentido_por: atentido_por,
        documentos_recibidos: documentos_recibidos,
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
            alert('Guardado');
            location.reload();
        } else {
            const errorData = await res.json();
            alert(`Error al guardar: ${errorData.message || 'Error desconocido'}`);
        }
    } catch (err) {
        console.error(err);
        alert('Error al guardar la cita.');
    }
}
