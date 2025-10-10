
document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('searchExpedienteForm');
    const searchResultsContainer = document.getElementById('searchResultsContainer');
    const expedienteDetailView = document.getElementById('expedienteDetailView');
    const searchResults = document.getElementById('searchResults');
    const carreraSelect = document.getElementById('search_carrera');

    // Cargar carreras en el select
    async function loadCarreras() {
        try {
            const res = await fetch('/api/carreras');
            const carreras = await res.json();
            carreras.forEach(carrera => {
                const option = document.createElement('option');
                option.value = carrera.id;
                option.textContent = carrera.nombre;
                carreraSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar carreras:', error);
        }
    }

    loadCarreras();

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(searchForm);
        const params = new URLSearchParams();
        for (const [key, value] of formData.entries()) {
            if (value) {
                params.append(key, value);
            }
        }

        try {
            const res = await fetch(`/api/alumnos/search?${params.toString()}`);
            const alumnos = await res.json();
            renderSearchResults(alumnos);
        } catch (error) {
            console.error('Error al buscar alumnos:', error);
            searchResultsContainer.innerHTML = '<p class="text-red-500">Error al realizar la búsqueda.</p>';
        }
    });

    function renderSearchResults(alumnos) {
        searchResultsContainer.innerHTML = '';
        if (alumnos.length === 0) {
            searchResultsContainer.innerHTML = '<p>No se encontraron alumnos con los criterios de búsqueda.</p>';
            return;
        }

        alumnos.forEach(alumno => {
            const alumnoCard = document.createElement('div');
            alumnoCard.className = 'p-4 border rounded-md hover:bg-gray-50 cursor-pointer';
            alumnoCard.dataset.idAlumno = alumno.id;
            alumnoCard.innerHTML = `
                <p class="font-bold">${alumno.nombre_completo}</p>
                <p class="text-sm text-gray-600">${alumno.id}</p>
                <p class="text-sm text-gray-600">${alumno.carrera_nombre}</p>
            `;
            alumnoCard.addEventListener('click', () => {
                showExpedienteDetail(alumno.id);
            });
            searchResultsContainer.appendChild(alumnoCard);
        });
    }

    async function showExpedienteDetail(idAlumno) {
        try {
            const res = await fetch(`/api/expedientes/${idAlumno}`);
            const expediente = await res.json();
            renderExpedienteDetail(expediente);
            searchResults.classList.add('hidden');
            expedienteDetailView.classList.remove('hidden');
        } catch (error) {
            console.error('Error al cargar el expediente:', error);
            expedienteDetailView.innerHTML = '<p class="text-red-500">Error al cargar el expediente.</p>';
        }
    }

    function renderExpedienteDetail(expediente) {
        if (!expediente) {
            expedienteDetailView.innerHTML = `
                <h2 class="text-2xl font-bold text-gray-800 mb-6">Detalle del Expediente</h2>
                <button id="backToSearch" class="mb-4 text-indigo-600 hover:underline">Volver a la búsqueda</button>
                <p>Este alumno aún no tiene un expediente creado.</p>
            `;
        } else {
            const revOfic = expediente.rev_ofic_estatus || 'Pendiente';
            const revJefe = expediente.rev_jefe_estatus || 'Pendiente';
            const revAcad = expediente.rev_acad_estatus || 'Pendiente';

            expedienteDetailView.innerHTML = `
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-gray-800">Detalle del Expediente</h2>
                    <button id="backToSearch" class="text-indigo-600 hover:underline">Volver a la búsqueda</button>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <!-- Datos del Alumno -->
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h3 class="font-bold text-lg mb-2">Datos del Alumno</h3>
                        <p><strong>No. Cuenta:</strong> ${expediente.id_alumno}</p>
                        <p><strong>Nombre:</strong> ${expediente.nombre_alumno} ${expediente.primer_apellido} ${expediente.segundo_apellido || ''}</p>
                        <p><strong>Carrera:</strong> ${expediente.nombre_carrera}</p>
                    </div>

                    <!-- Estado del Trámite -->
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h3 class="font-bold text-lg mb-2">Estado del Trámite</h3>
                        <p><strong>Estatus Actual:</strong> <span class="font-semibold text-blue-700">${expediente.estatus}</span></p>
                        <p><strong>Modalidad:</strong> ${expediente.nombre_modalidad || 'No asignada'}</p>
                        <p><strong>Responsable:</strong> ${expediente.nombre_responsable || 'No asignado'}</p>
                    </div>
                </div>

                <!-- Revisiones -->
                <div class="mt-6 bg-gray-50 p-4 rounded-lg">
                    <h3 class="font-bold text-lg mb-2">Revisiones</h3>
                    <div class="flex space-x-4">
                        <p><strong>Oficinista:</strong> <span class="px-2 py-1 rounded-full text-sm ${revOfic === 'Correcto' ? 'bg-green-200 text-green-800' : 'bg-gray-200'}">${revOfic}</span></p>
                        <p><strong>Jefe de Sección:</strong> <span class="px-2 py-1 rounded-full text-sm ${revJefe === 'Correcto' ? 'bg-green-200 text-green-800' : 'bg-gray-200'}">${revJefe}</span></p>
                        <p><strong>Académica:</strong> <span class="px-2 py-1 rounded-full text-sm ${revAcad === 'Correcto' ? 'bg-green-200 text-green-800' : 'bg-gray-200'}">${revAcad}</span></p>
                    </div>
                </div>

                <!-- Aquí puedes agregar más secciones como Historial y Observaciones -->
            `;
        }

        expedienteDetailView.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Detalle del Expediente</h2>
            <button id="backToSearch" class="mb-4 text-indigo-600 hover:underline">Volver a la búsqueda</button>
            <pre class="bg-gray-100 p-4 rounded-md overflow-x-auto">${JSON.stringify(expediente, null, 2)}</pre>
        `;

        document.getElementById('backToSearch').addEventListener('click', () => {
            expedienteDetailView.classList.add('hidden');
            searchResults.classList.remove('hidden');
        });
    }
});
