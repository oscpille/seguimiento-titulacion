console.log("tabla_citas.js loaded");
let citas = []; // Aquí se cargará la respuesta de tu API
let paginaActual = 1;
let entradasPorPagina = 10;

const tablaCitasBody = document.getElementById('tablaCitasBody');
const selectEntradas = document.getElementById('entriesPerPage');
const paginacion = document.getElementById('paginacion');

async function cargarCitas() {
    console.log("cargarCitas called");
    try {
        const res = await fetch(`/api/citas`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }
        dataCitas = await res.json();
        console.log(dataCitas);
        renderizarTabla();
        renderizarPaginacion(dataCitas.total.count);
    } catch (error) {
        console.error('Error al cargar citas:', error);
        tablaCitasBody.innerHTML = `<tr><td colspan="10" class="text-center text-red-500">Error al cargar las citas.</td></tr>`;
    }
}

function renderizarTabla() {
    tablaCitasBody.innerHTML = '';
    const inicio = (paginaActual - 1) * entradasPorPagina;
    const fin = inicio + entradasPorPagina;
    const citasPagina = dataCitas.citas.slice(inicio, fin);

    console.log("citasPagina:", citasPagina);
    citasPagina.forEach((cita, index) => {
        const fecha = new Date(cita.fecha + 'T00:00:00'); // Asegurar que se interprete como fecha local
        const dateCitasOptions = {
            year: 'numeric',
            month: 'long',
            day: '2-digit',
        };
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
          <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded" data_id=${cita.id} onclick="guardarCita(${inicio + index})">Guardar</button>
        </td>
      `;
        console.log("row.innerHTML:", row.innerHTML);
        tablaCitasBody.appendChild(row);
    });
}

function renderizarPaginacion(totalEntradas) {
    paginacion.innerHTML = '';
    const totalPaginas = Math.ceil(totalEntradas / entradasPorPagina);

    // Botones de páginas
    for (let i = 1; i <= totalPaginas; i++) {
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.className = `px-3 py-1 border rounded ${i === paginaActual ? 'bg-blue-500 text-white' : 'bg-white text-black'}`;
        btn.onclick = () => {
            paginaActual = i;
            cargarCitas();
        };
        paginacion.appendChild(btn);
    }
}

selectEntradas.addEventListener('change', () => {
    entradasPorPagina = parseInt(selectEntradas.value);
    paginaActual = 1;
    cargarCitas();
});

function guardarCita(indexReal) {
    const row = tablaCitasBody.children[indexReal % entradasPorPagina];
    const asistio = row.children[5].querySelector('input').checked;
    const atentido_por = row.children[6].querySelector('input').value;
    const expediente_recibido = row.children[7].querySelector('input').checked;
    const observaciones = row.children[8].querySelector('textarea').value;
    const index = row.children[9].querySelector('button').getAttribute('data_id');
    const cita = {
        asistio: asistio,
        atentido_por: atentido_por,
        expediente_recibido: expediente_recibido,
        observaciones: observaciones,
        id: index,
    };

    fetch(`/api/citas/${index}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(cita)
    })
        .then(res => {
            if (res.ok) {
                alert('Guardado');
                location.reload();
            } else {
                alert('Error al guardar');
            }
        })
        .catch(err => console.error(err));
}

document.addEventListener('DOMContentLoaded', () => {
    cargarCitas();
});
