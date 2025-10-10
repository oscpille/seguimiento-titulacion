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
            expedienteCard.className = 'p-4 border rounded-md hover:bg-gray-50 cursor-pointer';
            expedienteCard.dataset.idExpediente = expediente.id_expediente;
            expedienteCard.innerHTML = `
                <p class="font-bold">${expediente.nombre_completo}</p>
                <p class="text-sm text-gray-600">${expediente.id_alumno}</p>
                <p class="text-sm text-gray-600">${expediente.carrera}</p>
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