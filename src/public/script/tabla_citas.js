let citas = []; // Aquí se cargará la respuesta de tu API
let paginaActual = 1;
let entradasPorPagina = 10;

const tablaCitasBody = document.getElementById('tablaCitasBody');
const selectEntradas = document.getElementById('entriesPerPage');
const paginacion = document.getElementById('paginacion');

async function cargarCitas() {
    try {
        const res = await fetch(`/api/citas?limit=${entradasPorPagina}&page=${paginaActual}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }
        dataCitas = await res.json();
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

    citasPagina.forEach((cita, index) => {
        const fecha = new Date(cita.fecha + 'T00:00:00'); // Asegurar que se interprete como fecha local
        const dateCitasOptions = {
            year: 'numeric',
            month: 'long',
            day: '2-digit',
        };
        const row = document.createElement('tr');
        row.innerHTML = `
        <td class="border px-2 py-1">${fecha.toLocaleDateString('es-MX', dateCitasOptions)}</td>
        <td class="border px-2 py-1">${cita.horario}</td>
        <td class="border px-2 py-1">${cita.numero_cuenta}</td>
        <td class="border px-2 py-1">${cita.nombre_alumno}</td>
        <td class="border px-2 py-1">${cita.carrera}</td>
        <td class="border px-2 py-1 text-center"><input type="checkbox" ${cita.asistio ? 'checked' : ''}></td>
        <td class="border px-2 py-1"><input type="text" value="${cita.atendido_por}"></td>
        <td class="border px-2 py-1 text-center"><input type="checkbox" ${cita.recibido ? 'checked' : ''}></td>
        <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full">${cita.observaciones}</textarea></td>
        <td class="border px-2 py-1 text-center">
          <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded" data_id=${cita.id} onclick="guardarCita(${inicio + index})">Guardar</button>
        </td>
      `;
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
        ...citas[indexReal],
        asistio,
        atentido_por,
        expediente_recibido,
        observaciones,
    };

    fetch(`/api/citas/${index}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(cita)
    })
        .then(res => res.ok ? alert('Guardado') : alert('Error al guardar'))
        .catch(err => console.error(err));
}

cargarCitas();
