let currentPage = 1;
let totalPages = 1;
let currentSearch = '';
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

function excerpt(blog) {
    if (blog.summary) return blog.summary;
    const raw = (blog.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return raw.length > 140 ? raw.slice(0, 137) + '...' : raw;
}

async function loadBlogs({ append = false } = {}) {
    const listEl = document.getElementById('blogs-list');
    const emptyEl = document.getElementById('blogs-empty');
    const loadMoreBtn = document.getElementById('load-more-blogs');

    if (!append) listEl.innerHTML = '';

    try {
        const params = new URLSearchParams({ page: String(currentPage), limit: '6' });
        if (currentSearch) params.set('search', currentSearch);

        const res = await fetch('/api/blogs?' + params.toString() + '&t=' + Date.now());
        const raw = await res.json();
        const data = Array.isArray(raw) ? { items: raw, pages: 1 } : raw;
        const blogsAll = data.items || [];
        const blogs = blogsAll.filter(b => (b.status || 'published') === 'published');
        totalPages = data.pages || 1;

        if (blogs.length === 0 && currentPage === 1) {
            emptyEl.style.display = 'block';
            emptyEl.textContent = 'No blog posts found.';
            loadMoreBtn.style.display = 'none';
            return;
        }

        emptyEl.style.display = 'none';

        blogs.forEach(blog => {
            const card = document.createElement('article');
            card.className = 'blog-card';
            card.innerHTML = `
                <div class="blog-cover-wrap">
                    <img class="blog-cover" src="${blog.coverImage || '/assets/profile.jpg'}" alt="${blog.title}" loading="lazy"
                        onerror="this.onerror=null; this.src='/assets/profile.jpg';">
                </div>
                <div class="blog-card-content">
                    <p class="blog-meta">${formatDate(blog.updatedAt || blog.createdAt)}</p>
                    <h3>${blog.title}</h3>
                    <p>${excerpt(blog)}</p>
                    <a href="/blog.html?slug=${encodeURIComponent(blog.slug)}" class="btn btn-primary btn-sm read-blog" data-slug="${blog.slug}">Read More</a>
                </div>
            `;
            listEl.appendChild(card);
        });

        loadMoreBtn.style.display = currentPage < totalPages ? 'inline-flex' : 'none';

        document.querySelectorAll('.read-blog').forEach(btn => {
            btn.addEventListener('click', () => {
                analytics.track('blog_read_click', { slug: btn.dataset.slug });
            });
        });
    } catch (err) {
        console.error('Load blogs error', err);
        emptyEl.style.display = 'block';
        emptyEl.textContent = 'Unable to load blogs right now. Please try again.';
        loadMoreBtn.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('current-year').textContent = new Date().getFullYear();
    applyTheme();
    setupThemeToggle();
    setupNav();
    await initAnalytics();
    analytics.track('page_view', { page_title: 'Blogs' });

    const searchInput = document.getElementById('blog-search');
    const loadMoreBtn = document.getElementById('load-more-blogs');
    let timer;

    searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            currentSearch = searchInput.value.trim();
            currentPage = 1;
            loadBlogs();
        }, 250);
    });

    loadMoreBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage += 1;
            loadBlogs({ append: true });
        }
    });

    loadBlogs();
});
