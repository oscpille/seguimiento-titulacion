async function checkNotifications() {
    try {
        const res = await fetch(`/api/notifications/counts?_=${new Date().getTime()}`);
        if (!res.ok) return;

        const serverCounts = await res.json();

        // Actualizar todos los badges
        for (const key in serverCounts) {
            const badge = document.getElementById(`nav-badge-${key}`);
            if (badge) {
                const count = serverCounts[key] || 0;

                if (count > 0) {
                    badge.textContent = count;
                    // Colores: fondo azul, texto dorado y borde dorado
                    badge.classList.add('bg-blue-800', 'text-yellow-300');
                    // Asegurarse de que no haya otros colores de fondo o texto
                    badge.classList.remove('bg-red-500', 'bg-yellow-300', 'text-blue-800');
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

document.addEventListener('DOMContentLoaded', () => {
    window.checkNotifications = checkNotifications;
    window.checkNotifications();
    setInterval(window.checkNotifications, 30000); // Verificar cada 30 segundos
});