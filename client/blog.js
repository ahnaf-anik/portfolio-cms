let analyticsEnabled = false;

const analytics = {
    track(eventName, params = {}) {
        if (typeof window.gtag === 'function' && analyticsEnabled) {
            window.gtag('event', eventName, params);
        }
    }
};

async function initAnalytics() {
    try {
        const res = await fetch('/api/config/public');
        const config = await res.json();
        const measurementId = (config && config.analyticsId) || '';
        if (!measurementId) return;

        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
        document.head.appendChild(script);

        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', measurementId, { page_path: location.pathname + location.search });
        analyticsEnabled = true;
    } catch (err) {
        console.error('Analytics init failed', err);
    }
}

function applyTheme() {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const useDark = savedTheme ? savedTheme === 'dark' : prefersDark;
    document.body.classList.toggle('dark-mode', useDark);
    document.body.classList.toggle('light-mode', !useDark);
}

function setupThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;
    toggleBtn.addEventListener('click', () => {
        const useDark = !document.body.classList.contains('dark-mode');
        document.body.classList.toggle('dark-mode', useDark);
        document.body.classList.toggle('light-mode', !useDark);
        localStorage.setItem('theme', useDark ? 'dark' : 'light');
    });
}

function setupNav() {
    const hamburger = document.getElementById('hamburger');
    const wrapper = document.querySelector('.nav-links-wrapper');
    const overlay = document.getElementById('mobile-menu');

    if (!hamburger || !wrapper || !overlay) return;

    const toggle = () => {
        hamburger.classList.toggle('active');
        wrapper.classList.toggle('mobile-active');
        overlay.classList.toggle('active');
    };

    hamburger.addEventListener('click', toggle);
    overlay.addEventListener('click', toggle);
}

function formatDate(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function updateMeta(blog) {
    document.title = `${blog.title} | Ahnaf Mujahid Anik`;
    const desc = blog.summary || (blog.content || '').replace(/<[^>]+>/g, ' ').slice(0, 160);

    const setMeta = (selector, content) => {
        const el = document.querySelector(selector);
        if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:title"]', blog.title);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[property="og:image"]', blog.coverImage || '/assets/profile.jpg');
    setMeta('meta[name="twitter:title"]', blog.title);
    setMeta('meta[name="twitter:description"]', desc);
    setMeta('meta[name="twitter:image"]', blog.coverImage || '/assets/profile.jpg');
}

async function loadBlog() {
    const loadingEl = document.getElementById('blog-loading');
    const notFoundEl = document.getElementById('blog-not-found');
    const detailEl = document.getElementById('blog-detail');

    const slug = new URLSearchParams(window.location.search).get('slug');
    if (!slug) {
        loadingEl.style.display = 'none';
        notFoundEl.style.display = 'block';
        return;
    }

    try {
        const res = await fetch('/api/blogs/slug/' + encodeURIComponent(slug));
        if (!res.ok) {
            loadingEl.style.display = 'none';
            notFoundEl.style.display = 'block';
            return;
        }

        const raw = await res.json();
        const blog = Array.isArray(raw) ? raw[0] : ((raw && raw.items) ? raw.items[0] : raw);

        if (!blog || !blog.title) {
            loadingEl.style.display = 'none';
            notFoundEl.style.display = 'block';
            return;
        }

        updateMeta(blog);

        detailEl.innerHTML = `
            <header class="blog-detail-header">
                <p class="blog-meta">Published ${formatDate(blog.updatedAt || blog.createdAt)}</p>
                <h1>${blog.title}</h1>
            </header>
            <div class="blog-detail-cover-wrap">
                <img src="${blog.coverImage || '/assets/profile.jpg'}" alt="${blog.title}" class="blog-detail-cover"
                    onerror="this.onerror=null; this.src='/assets/profile.jpg';">
            </div>
            <div class="blog-content">${blog.content || ''}</div>
        `;

        loadingEl.style.display = 'none';
        detailEl.style.display = 'block';
        analytics.track('page_view', { page_title: blog.title, page_path: location.pathname + location.search });
    } catch (err) {
        console.error('Load blog detail error', err);
        loadingEl.style.display = 'none';
        notFoundEl.style.display = 'block';
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('current-year').textContent = new Date().getFullYear();
    applyTheme();
    setupThemeToggle();
    setupNav();
    await initAnalytics();
    await loadBlog();
});
