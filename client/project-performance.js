(function () {
    const VIEW_PREFIX = 'project-view-tracked:';

    function safeText(value) {
        return String(value || '').trim();
    }

    function getProjectCardData(card) {
        if (!card) return null;

        const projectIdEl = card.querySelector('[data-project-id]');
        const projectId = safeText(projectIdEl && projectIdEl.getAttribute('data-project-id'));
        if (!projectId) return null;

        const titleEl = card.querySelector('.project-title');
        const projectTitle = safeText(titleEl && titleEl.textContent) || projectId;

        return { projectId, projectTitle };
    }

    function sendTrack(payload) {
        try {
            if (navigator.sendBeacon) {
                const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
                navigator.sendBeacon('/api/project-performance/track', blob);
                return;
            }

            fetch('/api/project-performance/track', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                keepalive: true
            }).catch(() => {});
        } catch (err) {
            // Silent by design.
        }
    }

    function trackVisibleProjectCards() {
        const cards = document.querySelectorAll('#projects-container .project-card');
        cards.forEach(card => {
            const data = getProjectCardData(card);
            if (!data) return;

            const key = VIEW_PREFIX + data.projectId;
            if (sessionStorage.getItem(key)) return;
            sessionStorage.setItem(key, '1');

            sendTrack({
                projectId: data.projectId,
                projectTitle: data.projectTitle,
                eventType: 'view',
                action: 'card_view',
                page: window.location.pathname + window.location.search
            });
        });
    }

    function setupProjectClickTracking() {
        const container = document.getElementById('projects-container');
        if (!container) return;

        container.addEventListener('click', (event) => {
            const target = event.target;
            if (!(target instanceof HTMLElement)) return;

            const clickable = target.closest('.project-repo-link, .project-demo-link, .project-video-demo-link, .project-results-btn');
            if (!clickable) return;

            const projectId = safeText(clickable.getAttribute('data-project-id'));
            if (!projectId) return;

            const projectTitle = safeText(clickable.getAttribute('data-analytics-label')) || projectId;

            let action = 'project_click';
            if (clickable.classList.contains('project-repo-link')) action = 'repo_click';
            if (clickable.classList.contains('project-demo-link')) action = 'live_demo_click';
            if (clickable.classList.contains('project-video-demo-link')) action = 'video_demo_click';
            if (clickable.classList.contains('project-results-btn')) action = 'see_results_click';

            sendTrack({
                projectId,
                projectTitle,
                eventType: 'click',
                action,
                page: window.location.pathname + window.location.search
            });
        });
    }

    function init() {
        setupProjectClickTracking();

        // project cards are rendered asynchronously by existing script.js
        const observer = new MutationObserver(() => trackVisibleProjectCards());
        const container = document.getElementById('projects-container');
        if (container) {
            observer.observe(container, { childList: true, subtree: true });
        }

        setTimeout(trackVisibleProjectCards, 1200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
