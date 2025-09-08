0,0 @@
let expedientes = []; // Aquí se cargará la respuesta de tu API
let paginaActual = 1;
let entradasPorPagina = 10;

const tablaExpedientesBody = document.getElementById('table-body');
const selectEntradas = document.getElementById('entriesPerPage');
const paginacion = document.getElementById('paginacion');

async function cargarExpedientes() {
    try {
        const res = await fetch(`/api/expedientes?limit=${entradasPorPagina}&page=${paginaActual}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }
        const data = await res.json();
        expedientes = data.expedientes; // Asumiendo que la API devuelve { expedientes: [...], total: ... }
        renderizarTabla();
        renderizarPaginacion(data.total.count);
    } catch (error) {
        console.error('Error al cargar expedientes:', error);
        tablaExpedientesBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar los expedientes.</td></tr>`;
    }
}

function renderizarTabla() {
    tablaExpedientesBody.innerHTML = '';
    const inicio = (paginaActual - 1) * entradasPorPagina;

    expedientes.forEach((exp, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="border px-2 py-1">${exp.turno_escolares || ''}</td>
            <td class="border px-2 py-1">${exp.numero_cuenta}</td>
            <td class="border px-2 py-1">${exp.nombre_alumno}</td>
            <td class="border px-2 py-1">${exp.carrera}</td>
            <td class="border px-2 py-1"><input type="text" value="${exp.opcion_titulacion || ''}" class="border rounded p-1 w-full"></td>
            <td class="border px-2 py-1"><input type="text" value="${exp.responsable || ''}" class="border rounded p-1 w-full"></td>
            <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full">${exp.historial || ''}</textarea></td>
            <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full">${exp.observaciones || ''}</textarea></td>
            <td class="border px-2 py-1">${exp.dias_transcurridos || '0'}</td>
            <td class="border px-2 py-1 text-center">
                <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded" data-id="${exp.id_expediente}" onclick="guardarExpediente(this, ${index})">Guardar</button>
            </td>
        `;
        tablaExpedientesBody.appendChild(row);
    });
}

function renderizarPaginacion(totalEntradas) {
    paginacion.innerHTML = '';
    const totalPaginas = Math.ceil(totalEntradas / entradasPorPagina);

    for (let i = 1; i <= totalPaginas; i++) {
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.className = `px-3 py-1 border rounded ${i === paginaActual ? 'bg-blue-500 text-white' : 'bg-white text-black'}`;
        btn.onclick = () => {
            paginaActual = i;
            cargarExpedientes();
        };
        paginacion.appendChild(btn);
    }
}

selectEntradas.addEventListener('change', () => {
    entradasPorPagina = parseInt(selectEntradas.value);
    paginaActual = 1;
    cargarExpedientes();
});

function guardarExpediente(button, index) {
    const row = button.closest('tr');
    const idExpediente = button.getAttribute('data-id');

    const expedienteActualizado = {
        opcion_titulacion: row.cells[4].querySelector('input').value,
        responsable: row.cells[5].querySelector('input').value,
        historial: row.cells[6].querySelector('textarea').value,
        observaciones: row.cells[7].querySelector('textarea').value,
    };

    fetch(`/api/expedientes/${idExpediente}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(expedienteActualizado)
    })
    .then(res => {
        if (res.ok) {
            alert('Expediente guardado correctamente');
        } else {
            alert('Error al guardar el expediente');
        }
        return res.json();
    })
    .then(data => {
        console.log('Respuesta del servidor:', data);
    })
    .catch(err => {
        console.error('Error en la petición de guardado:', err);
        alert('Ocurrió un error de red.');
    });
}


document.addEventListener('DOMContentLoaded', cargarExpedientes);