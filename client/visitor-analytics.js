(function () {
    function getProjectIdFromContext() {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('projectId') || qp.get('project') || '';
        } catch (err) {
            return '';
        }
    }

    function trackVisit() {
        const payload = {
            page: window.location.pathname + window.location.search,
            projectId: getProjectIdFromContext()
        };

        try {
            if (navigator.sendBeacon) {
                const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
                navigator.sendBeacon('/api/visitors/track', blob);
                return;
            }

            fetch('/api/visitors/track', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                keepalive: true
            }).catch(() => {});
        } catch (err) {
            // Keep silent to avoid impacting UX.
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', trackVisit, { once: true });
    } else {
        trackVisit();
    }
})();
