let expedientes = [];
let modalidadesData = {};
let paginaActual = 1;
let entradasPorPagina = 10;

const tablaExpedientesBody = document.getElementById('table-body');
const selectEntradas = document.getElementById('entriesPerPage');
const paginacion = document.getElementById('paginacion');

async function cargarModalidades() {
    try {
        const res = await fetch('/api/modalidades');
        const modalidades = await res.json();
        
        modalidades.forEach(m => {
            if (!modalidadesData[m.descripcion]) {
                modalidadesData[m.descripcion] = [];
            }
            modalidadesData[m.descripcion].push({ id: m.id_modalidad, nombre: m.nombre });
        });
    } catch (error) {
        console.error('Error al cargar modalidades:', error);
    }
}

async function cargarExpedientes() {
    try {
        const res = await fetch(`/api/expedientes?limit=${entradasPorPagina}&page=${paginaActual}`);
        if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
        const data = await res.json();
        expedientes = data.expedientes;
        renderizarTabla();
        renderizarPaginacion(data.total);
    } catch (error) {
        console.error('Error al cargar expedientes:', error);
        tablaExpedientesBody.innerHTML = `<tr><td colspan="11" class="text-center text-red-500">Error al cargar los expedientes.</td></tr>`;
    }
}

function renderizarTabla() {
    tablaExpedientesBody.innerHTML = '';
    expedientes.forEach((exp, index) => {
        const row = document.createElement('tr');
        
        const modalidadOptions = Object.keys(modalidadesData).map(desc => 
            `<option value="${desc}" ${exp.modalidad_descripcion === desc ? 'selected' : ''}>${desc}</option>`
        ).join('');

        const opcionesTitulacion = exp.modalidad_descripcion ? modalidadesData[exp.modalidad_descripcion] : [];
        const opcionTitulacionOptions = opcionesTitulacion.map(opt => 
            `<option value="${opt.id}" ${exp.opcion_titulacion_id === opt.id ? 'selected' : ''}>${opt.nombre}</option>`
        ).join('');

        row.innerHTML = `
            <td class="border px-2 py-1">${exp.turno_escolares || ''}</td>
            <td class="border px-2 py-1">${exp.numero_cuenta}</td>
            <td class="border px-2 py-1">${exp.nombre_alumno}</td>
            <td class="border px-2 py-1">${exp.carrera}</td>
            <td class="border px-2 py-1">
                <select class="border rounded p-1 w-full modalidad-select">${modalidadOptions}</select>
            </td>
            <td class="border px-2 py-1">
                <select class="border rounded p-1 w-full opcion-titulacion-select">${opcionTitulacionOptions}</select>
            </td>
            <td class="border px-2 py-1"><input type="text" value="${exp.responsable || ''}" class="border rounded p-1 w-full"></td>
            <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full">${exp.historial || ''}</textarea></td>
            <td class="border px-2 py-1"><textarea class="border rounded p-1 w-full">${exp.observaciones || ''}</textarea></td>
            <td class="border px-2 py-1">${exp.dias_transcurridos || '0'}</td>
            <td class="border px-2 py-1 text-center">
                <button class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded" data-id="${exp.id_expediente}" onclick="guardarExpediente(this)">Guardar</button>
            </td>
        `;
        tablaExpedientesBody.appendChild(row);
    });

    document.querySelectorAll('.modalidad-select').forEach(select => {
        select.addEventListener('change', (e) => {
            const tr = e.target.closest('tr');
            const opcionSelect = tr.querySelector('.opcion-titulacion-select');
            const selectedModalidad = e.target.value;
            const opciones = modalidadesData[selectedModalidad] || [];
            opcionSelect.innerHTML = opciones.map(opt => `<option value="${opt.id}">${opt.nombre}</option>`).join('');
        });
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

function guardarExpediente(button) {
    const row = button.closest('tr');
    const idExpediente = button.getAttribute('data-id');
    const idModalidad = row.querySelector('.opcion-titulacion-select').value;

    const expedienteActualizado = {
        id_modalidad: idModalidad,
        responsable: row.cells[6].querySelector('input').value,
        historial: row.cells[7].querySelector('textarea').value,
        observaciones: row.cells[8].querySelector('textarea').value,
    };

    fetch(`/api/expedientes/${idExpediente}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expedienteActualizado)
    })
    .then(res => res.ok ? alert('Expediente guardado') : alert('Error al guardar'))
    .catch(err => console.error('Error:', err));
}

document.addEventListener('DOMContentLoaded', async () => {
    await cargarModalidades();
    await cargarExpedientes();
});
