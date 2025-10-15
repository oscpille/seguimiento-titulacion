document.addEventListener('DOMContentLoaded', () => {
    // Gráfico de Estatus de Expedientes
    const estatusCtx = document.getElementById('estatusChart').getContext('2d');

    // Definir colores UNAM
    const unamBlue = 'rgba(30, 64, 175, 0.8)'; // Equivalente a blue-800
    const unamGold = 'rgba(253, 224, 71, 0.8)'; // Equivalente a yellow-300

    // Crear un array de colores alternados
    const barColors = dashboardData.estatus_expedientes.labels.map((_, index) => 
        index % 2 === 0 ? unamGold : unamBlue
    );

    new Chart(estatusCtx, {
        type: 'bar',
        data: {
            labels: dashboardData.estatus_expedientes.labels,
            datasets: [{
                label: 'No. de Expedientes',
                data: dashboardData.estatus_expedientes.data,
                backgroundColor: barColors,
                borderColor: 'black',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    // Gráfico de Modalidades Populares
    const modalidadesCtx = document.getElementById('modalidadesChart').getContext('2d');
    new Chart(modalidadesCtx, {
        type: 'doughnut',
        data: {
            labels: dashboardData.modalidades_populares.labels,
            datasets: [{
                label: 'Modalidades',
                data: dashboardData.modalidades_populares.data,
                backgroundColor: [
                    'rgba(139, 92, 246, 0.8)',  // Morado (se mantiene)
                    'rgba(249, 115, 22, 0.8)',  // Naranja
                    'rgba(20, 184, 166, 0.8)',  // Turquesa
                    'rgba(219, 39, 119, 0.8)',  // Rosa
                    'rgba(234, 179, 8, 0.8)',   // Dorado (se mantiene)

                ],
                hoverOffset: 4,
                borderColor: 'black',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
        }
    });

    // Lógica para la nueva tabla de expedientes atascados
    const atascadosBody = document.getElementById('atascados-body');
    const atascadosPagination = document.getElementById('atascados-pagination');
    let atascadosCurrentPage = 1;
    const atascadosEntriesPerPage = 5;

    async function cargarExpedientesAtascados(page = 1) {
        try {
            const res = await fetch(`/api/dashboard/expedientes-atascados?page=${page}&limit=${atascadosEntriesPerPage}`);
            const data = await res.json();
            renderizarTablaAtascados(data.expedientes);
            renderizarPaginacionAtascados(data.total, page);
        } catch (error) {
            console.error('Error al cargar expedientes atascados:', error);
        }
    }

    function renderizarTablaAtascados(expedientes) {
        atascadosBody.innerHTML = '';
        expedientes.forEach(exp => {
            const row = document.createElement('tr');
            row.className = 'cursor-pointer hover:bg-gray-100';
            row.dataset.idStatus = exp.id_status;
            row.dataset.cuenta = exp.cuenta;

            row.innerHTML = `
                <td class="py-2 px-4 border-b">${exp.cuenta}</td>
                <td class="py-2 px-4 border-b">${exp.nombre_completo}</td>
                <td class="py-2 px-4 border-b">${exp.estatus_actual}</td>
                <td class="py-2 px-4 border-b text-red-500 font-bold">${exp.dias_en_etapa} días</td>
            `;

            row.addEventListener('click', () => {
                const statusUrlMap = {
                    2: '/nuevas_solicitudes',
                    3: '/modalidad-uno',
                    4: '/modalidad-dos',
                    5: '/modalidad-tres',
                    6: '/liberados',
                    7: '/examen-profesional',
                    8: '/impresion-acta',
                    9: '/envio-dgae',
                    10: '/finalizados',
                    11: '/cancelados'
                };

                const targetUrl = statusUrlMap[exp.id_status];
                if (targetUrl) {
                    window.location.href = `${targetUrl}?cuenta=${exp.cuenta}`;
                } else {
                    alert(`No se pudo determinar la página para el estatus: ${exp.estatus_actual}`);
                }
            });

            atascadosBody.appendChild(row);
        });
    }

    function renderizarPaginacionAtascados(total, page) {
        const totalPages = Math.ceil(total / atascadosEntriesPerPage);
        atascadosPagination.innerHTML = '';

        for (let i = 1; i <= totalPages; i++) {
            const button = document.createElement('button');
            button.textContent = i;
            button.className = `px-3 py-1 border rounded mr-2 ${i === page ? 'bg-gray-800 text-white' : ''}`;
            button.addEventListener('click', () => {
                atascadosCurrentPage = i;
                cargarExpedientesAtascados(i);
            });
            atascadosPagination.appendChild(button);
        }
    }

    cargarExpedientesAtascados(atascadosCurrentPage);
});