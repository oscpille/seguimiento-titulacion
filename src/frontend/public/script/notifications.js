document.addEventListener('DOMContentLoaded', () => {
    const NOTIFICATION_STORAGE_KEY = 'notification_counts';

    // Mapeo de URL a clave de notificación
    const pageKeyMapping = {
        '/nuevas_solicitudes': 'nuevas_solicitudes',
        '/modalidad-uno': 'modalidades',
        '/examen-profesional': 'examen_profesional',
        '/integracion-carpeta': 'integracion_carpeta',
        '/envio-dgae': 'envio_dgae',
        '/finalizados': 'finalizados',
        '/cancelados': 'cancelados'
    };

    async function checkNotifications() {
        try {
            const res = await fetch('/api/notifications/counts');
            if (!res.ok) return;

            const serverCounts = await res.json();
            const localCounts = JSON.parse(localStorage.getItem(NOTIFICATION_STORAGE_KEY) || '{}');

            // Limpiar la notificación de la página actual
            const currentPageKey = pageKeyMapping[window.location.pathname];
            if (currentPageKey && serverCounts[currentPageKey] !== undefined) {
                localCounts[currentPageKey] = serverCounts[currentPageKey];
                localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(localCounts));
            }

            // Actualizar todos los badges
            for (const key in serverCounts) {
                const badge = document.getElementById(`nav-badge-${key}`);
                if (badge) {
                    const serverCount = serverCounts[key] || 0;
                    const localCount = localCounts[key] || 0;
                    const newItems = serverCount - localCount;

                    if (newItems > 0) {
                        badge.textContent = newItems;
                        badge.classList.remove('hidden');
                    } else {
                        badge.classList.add('hidden');
                    }
                }
            }
        } catch (error) {
            console.error('Error checking notifications:', error);
        }
    }

    checkNotifications();
    setInterval(checkNotifications, 30000); // Verificar cada 30 segundos
});