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
            const res = await fetch(`/api/expedientes/search?${params.toString()}`);
            const expedientes = await res.json();
            renderSearchResults(expedientes);
        } catch (error) {
            console.error('Error al buscar expedientes:', error);
            searchResultsContainer.innerHTML = '<p class="text-red-500">Error al realizar la búsqueda.</p>';
        }
    });

    function renderSearchResults(expedientes) {
        searchResultsContainer.innerHTML = '';
        if (expedientes.length === 0) {
            searchResultsContainer.innerHTML = '<p>No se encontraron expedientes con los criterios de búsqueda.</p>';
            return;
        }

        expedientes.forEach(expediente => {
            const expedienteCard = document.createElement('div');
            expedienteCard.className = 'p-4 border rounded-md hover:bg-gray-50 cursor-pointer flex justify-between items-start';
            expedienteCard.dataset.idExpediente = expediente.id_expediente;

            let statusIndicator = '';
            // id_status: 10 = Finalizado, 11 = Cancelado. Cualquier otro es "En Proceso".
            if (expediente.id_status === 10) {
                statusIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">Finalizado</span>';
            } else if (expediente.id_status === 11) {
                statusIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-red-600 bg-red-200">Cancelado</span>';
            } else {
                statusIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-600 bg-gray-200">En Proceso</span>';
            }

            let examenIndicator = '';
            if (expediente.tiene_examen_pendiente) {
                // Azul UNAM para examen pendiente
                examenIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-800 bg-blue-200">Examen Pendiente</span>';
            } else {
                // Gris para "No hay examen pendiente"
                examenIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-800 bg-gray-300">No hay examen pendiente</span>';
            }

            let observacionIndicator = '';
            if (expediente.tiene_observaciones_pendientes) {
                // Dorado para observaciones pendientes
                observacionIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-yellow-800 bg-yellow-200">Observación Pendiente</span>';
            } else {
                // Blanco y negro para "Sin Observaciones"
                observacionIndicator = '<span class="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-800 bg-gray-300">Sin Observaciones</span>';
            }

            expedienteCard.innerHTML = `
                <div>
                    <p class="font-bold">${expediente.nombre_completo}</p>
                    <p class="text-sm text-gray-600 italic">${expediente.id_alumno}</p>
                    <p class="text-sm text-gray-600">${expediente.carrera}</p>
                </div>
                <div class="text-center">
                    <p class="text-sm text-gray-500">Encargado: <span class="font-semibold">${expediente.usuario_encargado || 'No asignado'}</span></p>
                    <p class="text-sm text-gray-500">Estatus: <span class="font-semibold">${expediente.estatus_actual || 'No definido'}</span></p>
                    <p class="text-sm text-gray-500">Modalidad: <span class="font-semibold">${expediente.modalidad || 'No definida'}</span></p>
                    <p class="text-sm text-gray-500">Opc de Tit.: <span class="font-semibold">${expediente.opcion_titulacion || 'No definida'}</span></p>
                </div>
                <div class="flex-shrink-0 ml-4 flex flex-col items-end space-y-2">
                    ${statusIndicator}
                    ${observacionIndicator}
                    ${examenIndicator}
                </div>
            `;
            expedienteCard.addEventListener('click', () => {
                showExpedienteDetail(expediente.id_expediente);
            });
            searchResultsContainer.appendChild(expedienteCard);
        });
    }

    async function showExpedienteDetail(idExpediente) {
        try {
            const res = await fetch(`/api/expediente/${idExpediente}`);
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
        // Aquí se renderizará la vista detallada del expediente
        expedienteDetailView.innerHTML = `
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Detalle del Expediente</h2>
            <button id="backToSearch" class="mb-4 text-indigo-600 hover:underline">Volver a la búsqueda</button>
            <pre class="bg-gray-100 p-4 rounded-md">${JSON.stringify(expediente, null, 2)}</pre>
        `;

        document.getElementById('backToSearch').addEventListener('click', () => {
            expedienteDetailView.classList.add('hidden');
            searchResults.classList.remove('hidden');
        });
    }
});