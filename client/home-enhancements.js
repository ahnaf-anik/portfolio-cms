(function () {
    let analyticsEnabled = false;

    const analytics = {
        track(eventName, params = {}) {
            if (analyticsEnabled && typeof window.gtag === 'function') {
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
            analytics.track('page_view', { page_title: document.title });
        } catch (err) {
            console.error('Analytics init failed', err);
        }
    }

    function formatDate(value) {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    }

    function trackSeeResults() {
        if (typeof window.openProjectGallery !== 'function') return;

        const original = window.openProjectGallery;
        window.openProjectGallery = function (projectId) {
            const label = projectAnalyticsLabelById[projectId] || projectId || '';
            analytics.track('project_results_click', { project_id: projectId || '', project_label: label });
            analytics.track('see_results_click', { project_id: projectId || '' });
            return original(projectId);
        };
    }

    const isFeaturedProject = (value) => value === true || value === 1 || value === '1' || value === 'true';
    const projectAnalyticsLabelById = {};

    async function renderLatestBlogs() {
        const container = document.getElementById('latest-blogs-container');
        if (!container) return;

        container.innerHTML = '<p class="empty-state">Loading latest blogs...</p>';

        try {
            const res = await fetch('/api/blogs?page=1&limit=3&t=' + Date.now());
            const raw = await res.json();
            const blogsAll = Array.isArray(raw) ? raw : (raw.items || []);
            const blogs = blogsAll.filter(b => (b.status || 'published') === 'published');

            if (!blogs.length) {
                container.innerHTML = '<p class="empty-state">No blogs published yet.</p>';
                return;
            }

            container.innerHTML = '';
            blogs.forEach(blog => {
                const excerpt = (blog.summary || (blog.content || '').replace(/<[^>]+>/g, ' ').trim()).slice(0, 130);
                const card = document.createElement('article');
                card.className = 'blog-card';
                card.innerHTML = `
                    <div class="blog-cover-wrap">
                        <img class="blog-cover" src="${blog.coverImage || '/assets/profile.jpg'}" alt="${blog.title}" loading="lazy"
                             onerror="this.onerror=null;this.src='/assets/profile.jpg';">
                    </div>
                    <div class="blog-card-content">
                        <p class="blog-meta">${formatDate(blog.updatedAt || blog.createdAt)}</p>
                        <h3>${blog.title}</h3>
                        <p>${excerpt}${excerpt.length >= 130 ? '...' : ''}</p>
                        <a href="/blog.html?slug=${encodeURIComponent(blog.slug)}" class="btn btn-primary btn-sm latest-blog-link" data-slug="${blog.slug}">Read More</a>
                    </div>
                `;
                container.appendChild(card);
            });

            container.querySelectorAll('.latest-blog-link').forEach(link => {
                link.addEventListener('click', () => {
                    analytics.track('blog_read_click', { slug: link.dataset.slug || '' });
                });
            });
        } catch (err) {
            console.error('Load latest blogs error', err);
            container.innerHTML = '<p class="empty-state">Unable to load latest blogs.</p>';
        }
    }

    function renderTestimonials() {
        const section = document.getElementById('testimonials');
        const container = document.getElementById('testimonials-container');
        if (!section || !container) return;

        container.innerHTML = '<p class="empty-state">Loading testimonials...</p>';

        fetch('/api/testimonials?limit=9&t=' + Date.now())
            .then(res => res.json())
            .then(raw => {
                const all = Array.isArray(raw) ? raw : (raw.items || []);
                const items = all.filter(t => t && t.published !== false && t.published !== 'false' && t.published !== 0 && t.published !== '0');

                if (!items.length) {
                    section.style.display = 'none';
                    return;
                }

                container.innerHTML = '';
                items.forEach(item => {
                    const name = String(item.name || 'Anonymous').trim();
                    const initials = name
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map(part => part.charAt(0).toUpperCase())
                        .join('') || 'A';
                    const normalizeMetaValue = (value) => String(value || '')
                        .replace(/\uFFFD/g, '')
                        .replace(/\s*[•|]\s*/g, ' ')
                        .trim();
                    const role = normalizeMetaValue(item.role);
                    let company = normalizeMetaValue(item.company);
                    if (company === 'Research Collaboration') {
                        company = 'Research Collaborator';
                    }
                    const meta = [role, company].filter(Boolean).join(' | ');

                    const card = document.createElement('article');
                    card.className = 'testimonial-card';
                    const avatarHtml = item.avatar
                        ? `<img class="testimonial-avatar-img" src="${item.avatar}" alt="${name}" loading="lazy" onerror="this.parentElement.innerHTML='<span>${initials}</span>';">`
                        : `<span>${initials}</span>`;

                    card.innerHTML = `
                        <div class="testimonial-head">
                            <div class="testimonial-avatar">${avatarHtml}</div>
                            <div>
                                <h3 class="testimonial-name">${name}</h3>
                                ${meta ? `<p class="testimonial-meta">${meta}</p>` : ''}
                            </div>
                        </div>
                        <p class="testimonial-text">${String(item.text || '').trim()}</p>
                    `;

                    container.appendChild(card);
                });
            })
            .catch(err => {
                console.error('Load testimonials error', err);
                section.style.display = 'none';
            });
    }
    function enhanceProjectFilters() {
        const filtersWrap = document.getElementById('project-filters-container');
        const projectsContainer = document.getElementById('projects-container');
        if (!filtersWrap || !projectsContainer) return;

        if (!document.getElementById('project-search-input')) {
            const controls = document.createElement('div');
            controls.className = 'project-advanced-filters';
            controls.innerHTML = `
                <input id="project-search-input" type="search" placeholder="Search project title..." aria-label="Search projects">
                <input id="project-tech-input" type="search" placeholder="Filter tech keyword..." aria-label="Filter by tech keyword">
                <label class="featured-toggle-wrap"><input id="project-featured-only" type="checkbox"> Featured only</label>
            `;
            filtersWrap.appendChild(controls);
        }

        const searchInput = document.getElementById('project-search-input');
        const techInput = document.getElementById('project-tech-input');
        const featuredOnly = document.getElementById('project-featured-only');

        let activeCategory = 'all';
        const featuredByTitle = {};

        fetch('/api/projects?t=' + Date.now())
            .then(r => r.json())
            .then(raw => {
                const items = Array.isArray(raw) ? raw : (raw.items || []);
                items.forEach(p => {
                    featuredByTitle[(p.title || '').toLowerCase()] = isFeaturedProject(p.featured);
                    projectAnalyticsLabelById[p.id || ''] = (p.analyticsLabel || p.title || p.id || '').toString().trim();
                });
                applyFilters();
            })
            .catch(() => {});

        const applyFilters = () => {
            const cards = projectsContainer.querySelectorAll('.project-card');
            const titleQuery = (searchInput.value || '').trim().toLowerCase();
            const techQuery = (techInput.value || '').trim().toLowerCase();
            const featured = featuredOnly.checked;
            let visible = 0;

            cards.forEach(card => {
                const category = (card.getAttribute('data-category') || '').toLowerCase();
                const title = (card.querySelector('.project-title')?.textContent || '').toLowerCase();
                const tags = (card.querySelector('.project-tech')?.textContent || '').toLowerCase();
                const isFeatured = featuredByTitle[title] || card.getAttribute('data-featured') === '1';

                const categoryMatch = activeCategory === 'all' || category === activeCategory.toLowerCase();
                const titleMatch = !titleQuery || title.includes(titleQuery);
                const techMatch = !techQuery || tags.includes(techQuery);
                const featuredMatch = !featured || isFeatured;

                const show = categoryMatch && titleMatch && techMatch && featuredMatch;
                card.style.display = show ? 'flex' : 'none';
                if (show) visible += 1;
            });

            let empty = document.getElementById('project-filter-empty-state');
            if (!empty) {
                empty = document.createElement('p');
                empty.id = 'project-filter-empty-state';
                empty.className = 'empty-state';
                projectsContainer.insertAdjacentElement('afterend', empty);
            }
            empty.textContent = visible ? '' : 'No projects match the current filters.';
        };

        filtersWrap.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                activeCategory = btn.getAttribute('data-filter') || 'all';
                setTimeout(applyFilters, 0);
            });
        });

        searchInput.addEventListener('input', applyFilters);
        techInput.addEventListener('input', applyFilters);
        featuredOnly.addEventListener('change', applyFilters);

        setTimeout(applyFilters, 150);
    }


    function setupProjectClickTracking() {
        const projectsContainer = document.getElementById('projects-container');
        if (!projectsContainer) return;

        projectsContainer.addEventListener('click', (event) => {
            const repoLink = event.target.closest('.project-repo-link');
            if (repoLink) {
                analytics.track('project_repo_click', {
                    project_id: repoLink.dataset.projectId || '',
                    project_label: repoLink.dataset.analyticsLabel || ''
                });
                return;
            }

            const demoLink = event.target.closest('.project-demo-link');
            if (demoLink) {
                analytics.track('project_demo_click', {
                    project_id: demoLink.dataset.projectId || '',
                    project_label: demoLink.dataset.analyticsLabel || ''
                });
                return;
            }

            const videoDemoLink = event.target.closest('.project-video-demo-link');
            if (videoDemoLink) {
                analytics.track('project_video_demo_click', {
                    project_id: videoDemoLink.dataset.projectId || '',
                    project_label: videoDemoLink.dataset.analyticsLabel || ''
                });
            }
        });
    }
    function setupAnalyticsTracking() {
        document.querySelectorAll('#hero-github,#hero-linkedin,#hero-facebook').forEach(link => {
            link.addEventListener('click', () => {
                analytics.track('social_click', { href: link.href || '' });
            });
        });

        const contactStatus = document.getElementById('form-status');
        if (contactStatus) {
            const observer = new MutationObserver(() => {
                if (contactStatus.classList.contains('success')) {
                    analytics.track('contact_submit_success');
                }
            });
            observer.observe(contactStatus, { attributes: true, attributeFilter: ['class'] });
        }
    }

    document.addEventListener('DOMContentLoaded', async () => {
        await initAnalytics();
        trackSeeResults();
        setupAnalyticsTracking();
        setupProjectClickTracking();
        renderLatestBlogs();
        renderTestimonials();
        enhanceProjectFilters();
    });
})();





