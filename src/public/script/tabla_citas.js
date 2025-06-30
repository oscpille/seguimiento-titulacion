let citas = []; // Aquí se cargará la respuesta de tu API
let paginaActual = 1;
let entradasPorPagina = 10;

const tablaCitasBody = document.getElementById('tablaCitasBody');
const selectEntradas = document.getElementById('entriesPerPage');
const paginacion = document.getElementById('paginacion');

async function cargarCitas() {
    const res = await fetch(('/api/citas'), {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    })
    dataCitas = await res.json();
    renderizarTabla();
    renderizarPaginacion();
}
const dateCitasOptions = {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
}
function renderizarTabla() {
    tablaCitasBody.innerHTML = '';
    const inicio = (paginaActual - 1) * entradasPorPagina;
    const fin = inicio + entradasPorPagina;
    const citasPagina = dataCitas.citas.slice(inicio, fin);

    citasPagina.forEach((cita, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
        <td class="border px-2 py-1">${new Date(Date.parse(cita.fecha)).toLocaleDateString('es-MX', dateCitasOptions)}</td>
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

function renderizarPaginacion() {
    paginacion.innerHTML = '';
    const totalPaginas = Math.ceil(dataCitas.total.count / entradasPorPagina);
    const maxBotonesVisibles = 10; // Número máximo de botones de página a mostrar
    let inicio = 1;
    let fin = totalPaginas;

    // Calcular el rango de páginas a mostrar
    if (totalPaginas > maxBotonesVisibles) {
        inicio = Math.max(1, paginaActual - Math.floor(maxBotonesVisibles / 2));
        fin = Math.min(totalPaginas, inicio + maxBotonesVisibles - 1);

        // Ajustar si estamos cerca del inicio o final
        if (fin - inicio + 1 < maxBotonesVisibles) {
            if (paginaActual < totalPaginas / 2) {
                fin = Math.min(totalPaginas, fin + (maxBotonesVisibles - (fin - inicio + 1)));
            } else {
                inicio = Math.max(1, inicio - (maxBotonesVisibles - (fin - inicio + 1)));
            }
        }
    }

    // Botón "Anterior"
    if (paginaActual > 1) {
        const btnAnterior = document.createElement('button');
        btnAnterior.textContent = '«';
        btnAnterior.className = 'px-3 py-1 border rounded bg-white text-black';
        btnAnterior.onclick = () => {
            paginaActual--;
            renderizarTabla();
            renderizarPaginacion();
        };
        paginacion.appendChild(btnAnterior);
    }

    // Botón "Primera página" (si es necesario)
    if (inicio > 1) {
        const btnPrimera = document.createElement('button');
        btnPrimera.textContent = '1';
        btnPrimera.className = 'px-3 py-1 border rounded bg-white text-black';
        btnPrimera.onclick = () => {
            paginaActual = 1;
            renderizarTabla();
            renderizarPaginacion();
        };
        paginacion.appendChild(btnPrimera);

        // Puntos suspensivos si hay un salto grande
        if (inicio > 2) {
            const puntos = document.createElement('span');
            puntos.textContent = '...';
            puntos.className = 'px-2';
            paginacion.appendChild(puntos);
        }
    }

    // Botones de páginas
    for (let i = inicio; i <= fin; i++) {
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.className = `px-3 py-1 border rounded ${i === paginaActual ? 'bg-blue-500 text-white' : 'bg-white text-black'}`;
        btn.onclick = () => {
            paginaActual = i;
            renderizarTabla();
            renderizarPaginacion();
        };
        paginacion.appendChild(btn);
    }

    // Botón "Última página" (si es necesario)
    if (fin < totalPaginas) {
        // Puntos suspensivos si hay un salto grande
        if (fin < totalPaginas - 1) {
            const puntos = document.createElement('span');
            puntos.textContent = '...';
            puntos.className = 'px-2';
            paginacion.appendChild(puntos);
        }

        const btnUltima = document.createElement('button');
        btnUltima.textContent = totalPaginas;
        btnUltima.className = 'px-3 py-1 border rounded bg-white text-black';
        btnUltima.onclick = () => {
            paginaActual = totalPaginas;
            renderizarTabla();
            renderizarPaginacion();
        };
        paginacion.appendChild(btnUltima);
    }

    // Botón "Siguiente"
    if (paginaActual < totalPaginas) {
        const btnSiguiente = document.createElement('button');
        btnSiguiente.textContent = '»';
        btnSiguiente.className = 'px-3 py-1 border rounded bg-white text-black';
        btnSiguiente.onclick = () => {
            paginaActual++;
            renderizarTabla();
            renderizarPaginacion();
        };
        paginacion.appendChild(btnSiguiente);
    }
}

selectEntradas.addEventListener('change', () => {
    entradasPorPagina = parseInt(selectEntradas.value);
    paginaActual = 1;
    renderizarTabla();
    renderizarPaginacion();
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
