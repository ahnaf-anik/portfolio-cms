(function () {
    const COUNTER_KEY = 'portfolio-visitor-counted';

    async function updateVisitorCount() {
        const el = document.getElementById('visitor-count');
        if (!el) return;

        try {
            if (!sessionStorage.getItem(COUNTER_KEY)) {
                const incRes = await fetch('/api/visitors/increment', { method: 'POST' });
                if (incRes.ok) {
                    sessionStorage.setItem(COUNTER_KEY, '1');
                }
            }

            const res = await fetch('/api/visitors');
            const data = await res.json();
            const count = typeof data.count === 'number' ? data.count : 0;
            el.textContent = `Visitors: ${count}`;
        } catch (err) {
            console.error('Visitor counter error', err);
            el.textContent = 'Visitors: --';
        }
    }

    document.addEventListener('DOMContentLoaded', updateVisitorCount);
})();
