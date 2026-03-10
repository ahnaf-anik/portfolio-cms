// Shared helpers
const apiRequest = async (url, options = {}) => {
    const token = localStorage.getItem('adminToken');
    const headers = options.headers || {};
    headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
        localStorage.removeItem('adminToken');
        window.location.href = 'login.html';
        throw new Error('Unauthorized');
    }
    return res;
};

const getUploadAuthHeaders = () => {
    const token = localStorage.getItem('adminToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const parseApiResponse = async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
};

const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

let overviewChartInstances = [];

function destroyOverviewCharts() {
    if (!Array.isArray(overviewChartInstances)) return;
    overviewChartInstances.forEach(chart => {
        if (chart && typeof chart.destroy === 'function') chart.destroy();
    });
    overviewChartInstances = [];
}

function renderOverviewCharts(chartData) {
    destroyOverviewCharts();
    if (typeof Chart === 'undefined') return;

    const projectsCtx = document.getElementById('projects-status-chart');
    const blogsCtx = document.getElementById('blogs-status-chart');
    const testimonialsCtx = document.getElementById('testimonials-status-chart');
    const messagesCtx = document.getElementById('monthly-messages-chart');
    if (!projectsCtx || !blogsCtx || !testimonialsCtx || !messagesCtx) return;

    const commonOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            
            legend: {
            
                labels: { color: '#64748b', boxWidth: 12 }
            
            }
        }
    };

    const statusLabels = ['Published', 'Draft'];
    const statusColors = ['#10b981', '#f59e0b'];

    const projectsChart = new Chart(projectsCtx, {
        type: 'doughnut',
        data: { labels: statusLabels, datasets: [{ data: chartData.projects, backgroundColor: statusColors, borderWidth: 0 }] },
        options: { ...commonOptions, cutout: '62%' }
    });

    const blogsChart = new Chart(blogsCtx, {
        type: 'doughnut',
        data: { labels: statusLabels, datasets: [{ data: chartData.blogs, backgroundColor: statusColors, borderWidth: 0 }] },
        options: { ...commonOptions, cutout: '62%' }
    });

    const testimonialsChart = new Chart(testimonialsCtx, {
        type: 'doughnut',
        data: { labels: statusLabels, datasets: [{ data: chartData.testimonials, backgroundColor: statusColors, borderWidth: 0 }] },
        options: { ...commonOptions, cutout: '62%' }
    });

    const messagesChart = new Chart(messagesCtx, {
        type: 'bar',
        data: {
            
            labels: chartData.monthlyMessages.labels,
            
            datasets: [{
            
                label: 'Messages',
            
                data: chartData.monthlyMessages.values,
            
                backgroundColor: 'rgba(79, 70, 229, 0.75)',
            
                borderRadius: 6,
            
                borderSkipped: false
            
            }]
        },
        options: {
            
            ...commonOptions,
            
            scales: {
            
                x: {
            
                    ticks: { color: '#64748b' },
            
                    grid: { display: false }
            
                },
            
                y: {
            
                    ticks: { color: '#64748b', precision: 0 },
            
                    grid: { color: 'rgba(148, 163, 184, 0.2)' }
            
                }
            
            }
        }
    });

    overviewChartInstances.push(projectsChart, blogsChart, testimonialsChart, messagesChart);
}

function initTheme() {
    const theme = localStorage.getItem('admin-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (document.body) document.body.setAttribute('data-theme', theme);
}

initTheme();

if (document.getElementById('login-form')) {
    const form = document.getElementById('login-form');
    const statusEl = document.getElementById('login-status');
    const loginThemeToggle = document.getElementById('login-theme-toggle');

    if (loginThemeToggle) {
        const syncLoginThemeToggle = () => {
            const currentTheme = document.body.getAttribute('data-theme') || 'dark';
            const iconLabel = loginThemeToggle.querySelector('.theme-toggle-icon');
            loginThemeToggle.dataset.theme = currentTheme;
            if (iconLabel) iconLabel.textContent = currentTheme === 'light' ? 'Light' : 'Dark';
        };

        syncLoginThemeToggle();
        loginThemeToggle.addEventListener('click', () => {
            const newTheme = (document.body.getAttribute('data-theme') || 'dark') === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            document.body.setAttribute('data-theme', newTheme);
            localStorage.setItem('admin-theme', newTheme);
            syncLoginThemeToggle();
        });
    }
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const email = form.email.value.trim();
        const password = form.password.value.trim();
        try {
            
            const res = await fetch('/api/auth/login', {
            
                method: 'POST',
            
                headers: { 'Content-Type': 'application/json' },
            
                body: JSON.stringify({ email, password })
            
            });
            
            const data = await parseApiResponse(res);
            
            localStorage.setItem('adminToken', data.token);
            
            window.location.href = 'dashboard.html';
        } catch (err) {
            
            statusEl.textContent = err.message;
            
            statusEl.className = 'form-status error';
        }
    });
}

if (document.body.classList.contains('admin-dashboard')) {
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('adminToken');
        window.location.href = 'login.html';
    });

    setupBackupButton();

    const themeToggle = document.getElementById('theme-toggle');
    const updateThemeIcon = () => {
        const currentTheme = document.body.getAttribute('data-theme');
        themeToggle.textContent = currentTheme === 'light' ? 'Moon' : 'Sun';
    };
    updateThemeIcon();

    themeToggle.addEventListener('click', () => {
        const newTheme = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        document.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('admin-theme', newTheme);
        updateThemeIcon();
    });

    (async () => {
        try {
            
            await apiRequest('/api/profile');
        } catch (err) {
            
            return;
        }
        buildDashboard();
        initNotificationsPopover();
        updateHeaderNotificationBadge();
        setInterval(updateHeaderNotificationBadge, 30000);
    })();
}


function setupBackupButton() {
    const backupBtn = document.getElementById('download-backup-btn');
    if (!backupBtn || backupBtn.dataset.bound === '1') return;
    backupBtn.dataset.bound = '1';

    backupBtn.addEventListener('click', async () => {
        const originalLabel = backupBtn.textContent;
        backupBtn.disabled = true;
        backupBtn.textContent = 'Preparing...';

        try {
            const res = await apiRequest('/api/backup/export');
            const data = await parseApiResponse(res);

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const fileStamp = new Date().toISOString().replace(/[:.]/g, '-');
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `portfolio-backup-${fileStamp}.json`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Backup download error', err);
            alert(err.message || 'Backup download failed');
        } finally {
            backupBtn.disabled = false;
            backupBtn.textContent = originalLabel;
        }
    });
}
async function updateUnreadBadge() {
    try {
        const res = await apiRequest('/api/messages?filter=unread&limit=1');
        const data = await res.json();
        const count = data.total || 0;
        const tab = document.getElementById('messages-tab');
        if (tab) {
            
            let badge = tab.querySelector('.unread-badge');
            
            if (!badge) {
            
                badge = document.createElement('span');
            
                badge.className = 'unread-badge';
            
                tab.appendChild(badge);
            
            }
            
            badge.textContent = count > 0 ? count : '';
            
            badge.style.display = count > 0 ? 'inline' : 'none';
        }
    } catch (err) {
        console.error('Update unread badge error', err);
    }
}


function setHeaderNotificationBadge(count) {
    const badge = document.getElementById('header-notification-badge');
    if (!badge) return;
    const value = Number(count || 0);
    badge.textContent = value > 99 ? '99+' : String(value);
    badge.style.display = value > 0 ? 'inline-flex' : 'none';
}

async function updateHeaderNotificationBadge() {
    try {
        const res = await apiRequest('/api/notifications?limit=1');
        const data = await res.json();
        setHeaderNotificationBadge(data.unread || 0);
    } catch (err) {
        try {
            const fallbackRes = await apiRequest('/api/messages?filter=unread&limit=1');
            const fallbackData = await fallbackRes.json();
            setHeaderNotificationBadge(fallbackData.total || 0);
        } catch (fallbackErr) {
            console.error('Update notification badge error', fallbackErr);
        }
    }
}

let notificationsPopoverInitialized = false;

function closeNotificationsPopover() {
    const popover = document.getElementById('notifications-popover');
    const trigger = document.getElementById('notifications-btn');
    if (!popover) return;
    popover.classList.remove('open');
    popover.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

async function getNotificationsPopoverData() {
    try {
        const res = await apiRequest('/api/notifications?limit=8');
        const data = await parseApiResponse(res);
        return {
            unread: Number(data.unread || 0),
            items: Array.isArray(data.items) ? data.items.map(item => ({
                id: item._id || item.id || '',
                title: item.title || item.actionType || 'Notification',
                text: item.message || 'Recent admin update',
                time: item.createdAt || item.updatedAt || new Date().toISOString(),
                kind: item.type || item.entityType || 'update',
                dismissible: Boolean(item._id || item.id),
                source: 'notifications'
            })) : []
        };
    } catch (err) {
        const [messagesRes, activityRes] = await Promise.all([
            apiRequest('/api/messages?filter=unread&limit=5'),
            apiRequest('/api/activity-logs?limit=5')
        ]);
        const [messagesData, activityData] = await Promise.all([
            parseApiResponse(messagesRes),
            parseApiResponse(activityRes)
        ]);

        const messageItems = (messagesData.messages || []).map(message => ({
            id: message._id || '',
            title: message.subject || `New message from ${message.name || 'visitor'}`,
            text: message.email || message.message || 'Unread contact message',
            time: message.createdAt || new Date().toISOString(),
            kind: 'message',
            dismissible: false,
            source: 'messages'
        }));

        const activityItems = (activityData.items || []).map(item => ({
            id: item._id || '',
            title: item.actionType ? item.actionType.replace(/_/g, ' ') : 'Recent activity',
            text: item.message || `${item.entityType || 'System'} updated`,
            time: item.createdAt || new Date().toISOString(),
            kind: item.entityType || 'activity',
            dismissible: false,
            source: 'activity'
        }));

        return {
            unread: Number(messagesData.total || messageItems.length || 0),
            items: [...messageItems, ...activityItems]
                .sort((a, b) => new Date(b.time) - new Date(a.time))
                .slice(0, 8)
        };
    }
}

function renderNotificationsPopoverItems(items) {
    const list = document.getElementById('notifications-popover-list');
    if (!list) return;

    if (!Array.isArray(items) || !items.length) {
        list.innerHTML = '<div class="notifications-popover-empty">No recent notifications right now.</div>';
        return;
    }

    list.innerHTML = items.map(item => `
        <article class="notifications-popover-item" data-source="${escapeHtml(item.source || 'notifications')}" data-id="${escapeHtml(item.id || '')}">
            <div class="notifications-popover-item-main">
                <div class="notifications-popover-item-title-row">
                    <h4 class="notifications-popover-item-title">${escapeHtml(item.title || 'Notification')}</h4>
                    <span class="notifications-popover-item-kind">${escapeHtml(item.kind || 'update')}</span>
                </div>
                <p class="notifications-popover-item-text">${escapeHtml(item.text || '')}</p>
                <span class="notifications-popover-item-time">${new Date(item.time).toLocaleString()}</span>
            </div>
            ${item.dismissible ? '<button type="button" class="btn btn-secondary btn-xs dismiss-notification-btn">Dismiss</button>' : ''}
        </article>
    `).join('');
}

async function openNotificationsPopover() {
    const popover = document.getElementById('notifications-popover');
    const trigger = document.getElementById('notifications-btn');
    if (!popover || !trigger) return;

    popover.hidden = false;
    popover.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');

    const list = document.getElementById('notifications-popover-list');
    if (list) list.innerHTML = '<div class="notifications-popover-empty">Loading notifications...</div>';

    try {
        const data = await getNotificationsPopoverData();
        setHeaderNotificationBadge(data.unread || 0);
        renderNotificationsPopoverItems(data.items || []);
    } catch (err) {
        if (list) list.innerHTML = '<div class="notifications-popover-empty">Unable to load notifications.</div>';
        console.error('Notifications popover error', err);
    }
}

function initNotificationsPopover() {
    if (notificationsPopoverInitialized) return;

    const trigger = document.getElementById('notifications-btn');
    const popover = document.getElementById('notifications-popover');
    const closeBtn = document.getElementById('notifications-close-btn');
    if (!trigger || !popover) return;

    notificationsPopoverInitialized = true;
    trigger.setAttribute('aria-expanded', 'false');

    trigger.addEventListener('click', async (event) => {
        event.stopPropagation();
        if (popover.classList.contains('open')) {
            closeNotificationsPopover();
            return;
        }
        await openNotificationsPopover();
    });

    if (closeBtn) closeBtn.addEventListener('click', closeNotificationsPopover);

    document.addEventListener('click', (event) => {
        if (popover.hidden) return;
        if (popover.contains(event.target) || trigger.contains(event.target)) return;
        closeNotificationsPopover();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && popover.classList.contains('open')) {
            closeNotificationsPopover();
        }
    });

    popover.addEventListener('click', async (event) => {
        const dismissButton = event.target.closest('.dismiss-notification-btn');
        if (!dismissButton) return;
        const item = dismissButton.closest('.notifications-popover-item');
        if (!item || item.dataset.source !== 'notifications' || !item.dataset.id) return;

        dismissButton.disabled = true;
        try {
            const res = await apiRequest(`/api/notifications/${item.dataset.id}/dismiss`, { method: 'PUT' });
            await parseApiResponse(res);
            item.remove();
            updateHeaderNotificationBadge();
            if (!popover.querySelector('.notifications-popover-item')) {
                renderNotificationsPopoverItems([]);
            }
        } catch (err) {
            dismissButton.disabled = false;
            console.error('Dismiss notification error', err);
        }
    });
}
async function buildDashboard() {
    const root = document.getElementById('dashboard-content');
    root.innerHTML = '';

    const icons = {
        Overview: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        Profile: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-7 8a7 7 0 0 1 14 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        Skills: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="m12 3 1.9 3.9 4.3.6-3.1 3 .7 4.3L12 12.8 8.2 14.8l.7-4.3-3.1-3 4.3-.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        Projects: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 20h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
        Blogs: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="M6 5.5A2.5 2.5 0 0 1 8.5 3H20v15.5a2.5 2.5 0 0 0-2.5-2.5H6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 3A2.5 2.5 0 0 0 6 5.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
        Testimonials: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="M8 11H5a2 2 0 0 0-2 2v4h5v-6Zm13 0h-3a2 2 0 0 0-2 2v4h5v-6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
        Education: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="m3 8.5 9-4 9 4-9 4-9-4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 10.5v4c0 1.7 2.2 3 5 3s5-1.3 5-3v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
        Experience: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
        Messages: '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        'Activity Logs': '<svg viewBox="0 0 24 24" class="sidebar-icon-svg" aria-hidden="true"><path d="M12 7v5l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
    };

    const sidebar = document.createElement('aside');
    sidebar.id = 'admin-sidebar';
    const tabs = document.createElement('div');
    tabs.className = 'btn-group sidebar-tabs';
    ['Overview', 'Profile', 'Skills', 'Projects', 'Blogs', 'Testimonials', 'Education', 'Experience', 'Messages', 'Activity Logs'].forEach(name => {
        const btn = document.createElement('button');
        btn.innerHTML = `<span class="sidebar-tab-icon">${icons[name]}</span><span class="sidebar-tab-label">${name}</span>`;
        btn.className = 'btn btn-sm';
        if (name === 'Messages') btn.id = 'messages-tab';
        const sectionName = name.toLowerCase().replace(/\s+/g, '-');
        btn.dataset.section = sectionName;
        btn.addEventListener('click', () => showSection(sectionName));
        tabs.appendChild(btn);
    });
    sidebar.appendChild(tabs);

    const main = document.createElement('section');
    main.id = 'admin-main';
    const heading = document.createElement('h1');
    heading.className = 'section-title';
    heading.textContent = 'Dashboard';
    main.appendChild(heading);

    const sectionWrapper = document.createElement('div');
    sectionWrapper.id = 'sections';
    main.appendChild(sectionWrapper);

    root.appendChild(sidebar);
    root.appendChild(main);

    ['Overview', 'Profile', 'Skills', 'Projects', 'Blogs', 'Testimonials', 'Education', 'Experience', 'Messages', 'Activity Logs'].forEach(label => {
        const div = document.createElement('div');
        div.id = label.toLowerCase().replace(/\s+/g, '-') + '-section';
        div.style.display = 'none';
        sectionWrapper.appendChild(div);
    });

    await renderOverview();
    await renderProfile();
    await renderSkills();
    await renderProjects();
    await renderBlogs();
    await renderTestimonials();
    await renderEducation();
    await renderExperience();
    await renderMessages();
    await renderActivityLogs();

    showSection('overview');
    updateUnreadBadge();
    updateHeaderNotificationBadge();
}

function showSection(name) {
    document.querySelectorAll('#sections > div').forEach(s => {
        s.style.display = s.id === name + '-section' ? 'block' : 'none';
    });

    const heading = document.querySelector('#admin-main > .section-title');
    if (heading) heading.textContent = name.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

    document.querySelectorAll('.btn-group button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.section === name);
    });
}

async function renderOverview() {
    const div = document.getElementById('overview-section');
    if (!div) return;

    div.innerHTML = `
        <div class="overview-header">
            
            <h2>Dashboard Overview</h2>
            
            <p class="overview-subtitle">Operational snapshot across your portfolio CMS.</p>
        </div>
        <p class="stat-label">Loading overview...</p>
    `;

    try {
        const [
            
            skillsRes,
            
            projectsRes,
            
            blogsRes,
            
            testimonialsRes,
            
            educationRes,
            
            experienceRes,
            
            messagesRes,
            
            unreadMessagesRes,
            
            activityRes,
            
            analyticsRes,
            
            messagesChartRes,
            
            notificationsRes,
            
            performanceRes
        ] = await Promise.all([
            
            apiRequest('/api/skills'),
            
            apiRequest('/api/projects'),
            
            apiRequest('/api/blogs?limit=100&page=1'),
            
            apiRequest('/api/testimonials?limit=100&page=1'),
            
            apiRequest('/api/education'),
            
            apiRequest('/api/experience'),
            
            apiRequest('/api/messages?filter=all&limit=1'),
            
            apiRequest('/api/messages?filter=unread&limit=1'),
            
            apiRequest('/api/activity-logs?limit=10'),
            
            apiRequest('/api/visitors/analytics'),
            
            apiRequest('/api/messages?filter=all&limit=1000&page=1'),
            
            apiRequest('/api/notifications?limit=8'),
            
            apiRequest('/api/project-performance/summary')
        ]);

        const [skillsData, projectsData, blogsData, testimonialsData, educationData, experienceData, messagesData, unreadMessagesData, activityData, analyticsData, messagesChartData, notificationsData, performanceData] = await Promise.all([
            
            skillsRes.json(),
            
            projectsRes.json(),
            
            blogsRes.json(),
            
            testimonialsRes.json(),
            
            educationRes.json(),
            
            experienceRes.json(),
            
            messagesRes.json(),
            
            unreadMessagesRes.json(),
            
            activityRes.json(),
            
            analyticsRes.json(),
            
            messagesChartRes.json(),
            
            notificationsRes.json(),
            
            performanceRes.json()
        ]);

        const skills = Array.isArray(skillsData) ? skillsData : [];
        const projects = Array.isArray(projectsData) ? projectsData : [];
        const blogs = Array.isArray(blogsData?.items) ? blogsData.items : (Array.isArray(blogsData) ? blogsData : []);
        const testimonials = Array.isArray(testimonialsData?.items) ? testimonialsData.items : (Array.isArray(testimonialsData) ? testimonialsData : []);
        const education = Array.isArray(educationData) ? educationData : [];
        const experience = Array.isArray(experienceData) ? experienceData : [];
        const logs = Array.isArray(activityData?.items) ? activityData.items : [];
        const latestMessage = Array.isArray(messagesData?.messages) ? (messagesData.messages[0] || null) : null;

        const publishedProjects = projects.filter(project => (project.status || 'published') === 'published').length;
        const draftProjects = projects.filter(project => (project.status || 'published') === 'draft').length;
        const publishedBlogs = blogs.filter(blog => (blog.status || 'published') === 'published').length;
        const draftBlogs = blogs.length - publishedBlogs;
        const publishedTestimonials = testimonials.filter(testimonial => {
            
            if (typeof testimonial.published === 'boolean') return testimonial.published;
            
            return true;
        }).length;
        const draftTestimonials = testimonials.length - publishedTestimonials;

        const totalMessages = Number(messagesData?.total || 0);
        const unreadMessages = Number(unreadMessagesData?.total || 0);

        const latestBlog = [...blogs].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0] || null;
        const latestProject = [...projects].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))[0] || null;
        const latestTestimonial = [...testimonials].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0] || null;

        const allMessages = Array.isArray(messagesChartData?.messages) ? messagesChartData.messages : [];
        const monthlyMap = {};
        allMessages.forEach(message => {
            
            const created = new Date(message.createdAt || Date.now());
            
            if (Number.isNaN(created.getTime())) return;
            
            const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
            
            monthlyMap[key] = (monthlyMap[key] || 0) + 1;
        });
        const sortedMonths = Object.keys(monthlyMap).sort();
        const recentMonths = sortedMonths.slice(-6);
        const monthlyLabels = recentMonths.map(monthKey => {
            
            const [year, month] = monthKey.split('-');
            
            return new Date(Number(year), Number(month) - 1, 1).toLocaleString(undefined, { month: 'short', year: 'numeric' });
        });
        const monthlyValues = recentMonths.map(monthKey => monthlyMap[monthKey]);

        const statIcons = {
            skills: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 3.9 4.3.6-3.1 3 .7 4.3L12 12.8 8.2 14.8l.7-4.3-3.1-3 4.3-.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            projects: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h3l1.3 1.5H17.5A2.5 2.5 0 0 1 20 9v7.5A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
            publishedProjects: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 12 3 3 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
            draftProjects: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
            blogs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 9h6M9 13h6M9 17h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
            publishedBlogs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7.5 12.5 2.5 2.5 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
            testimonials: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11H5a2 2 0 0 0-2 2v4h5v-6Zm13 0h-3a2 2 0 0 0-2 2v4h5v-6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
            publishedTestimonials: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.3 4.7 5.2.8-3.8 3.7.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.7 5.2-.8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
            education: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 8.5 9-4 9 4-9 4-9-4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 10.5v4c0 1.7 2.2 3 5 3s5-1.3 5-3v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
            experience: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
            messages: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            unreadMessages: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.3-1.5H9.7A2.5 2.5 0 0 0 12 22Z" fill="currentColor" stroke="none"/><path d="M18 16.5V11a6 6 0 1 0-12 0v5.5L4.5 18h15Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18" cy="6" r="2.5" fill="currentColor" stroke="none"/></svg>'
        };

        const stats = [
            { label: 'Total Skills', value: skills.length, icon: statIcons.skills, tone: 'neutral' },
            { label: 'Total Projects', value: projects.length, icon: statIcons.projects, tone: 'neutral' },
            { label: 'Published Projects', value: publishedProjects, icon: statIcons.publishedProjects, tone: 'success' },
            { label: 'Draft Projects', value: draftProjects, icon: statIcons.draftProjects, tone: 'warning' },
            { label: 'Total Blogs', value: blogs.length, icon: statIcons.blogs, tone: 'neutral' },
            { label: 'Published Blogs', value: publishedBlogs, icon: statIcons.publishedBlogs, tone: 'success' },
            { label: 'Total Testimonials', value: testimonials.length, icon: statIcons.testimonials, tone: 'neutral' },
            { label: 'Published Testimonials', value: publishedTestimonials, icon: statIcons.publishedTestimonials, tone: 'success' },
            { label: 'Total Education Entries', value: education.length, icon: statIcons.education, tone: 'neutral' },
            { label: 'Total Experience Entries', value: experience.length, icon: statIcons.experience, tone: 'neutral' },
            { label: 'Total Messages', value: totalMessages, icon: statIcons.messages, tone: 'neutral' },
            { label: 'Unread Messages', value: unreadMessages, icon: statIcons.unreadMessages, tone: 'attention' }
        ];

        const statsMarkup = stats.map(stat => `
            <article class="stat-card stat-card-premium stat-tone-${stat.tone}">
                <div class="stat-icon" aria-hidden="true">${stat.icon}</div>
                <div class="stat-content">
                    <div class="stat-label">${escapeHtml(stat.label)}</div>
                    <div class="stat-value">${escapeHtml(stat.value)}</div>
                </div>
            </article>
        `).join('');

        const insights = [
            
            {
            
                label: 'Latest Message',
            
                value: latestMessage ? `${latestMessage.subject || 'No subject'} (${latestMessage.name || latestMessage.email || 'Unknown'})` : 'No messages yet'
            
            },
            
            {
            
                label: 'Latest Blog',
            
                value: latestBlog ? (latestBlog.title || latestBlog.slug || 'Untitled') : 'No blogs yet'
            
            },
            
            {
            
                label: 'Latest Project Update',
            
                value: latestProject ? (latestProject.title || latestProject.id || 'Untitled') : 'No projects yet'
            
            },
            
            {
            
                label: 'Latest Testimonial',
            
                value: latestTestimonial ? (latestTestimonial.name || 'Untitled') : 'No testimonials yet'
            
            }
        ];

        const insightsMarkup = insights.map(item => `
            
            <div class="overview-insight-item">
            
                <span class="overview-insight-label">${escapeHtml(item.label)}</span>
            
                <span class="overview-insight-value">${escapeHtml(item.value)}</span>
            
            </div>
        `).join('');

        const getActivityTone = (actionType) => {
            
            const action = String(actionType || '').toLowerCase();
            
            if (action.includes('deleted')) return { icon: 'DL', tone: 'danger' };
            
            if (action.includes('created')) return { icon: 'CR', tone: 'success' };
            
            if (action.includes('updated') || action.includes('marked')) return { icon: 'UP', tone: 'info' };
            
            return { icon: 'AC', tone: 'neutral' };
        };

        const activityMarkup = logs.length
            
            ? logs.map(log => {
            
                const tag = getActivityTone(log.actionType);
            
                return `
            
                    <li class="overview-activity-item">
            
                        
            <span class="overview-activity-badge badge-${tag.tone}">${escapeHtml(tag.icon)}</span>
            
                        
            <div class="overview-activity-body">
            
                        
                <div class="overview-activity-message">${escapeHtml(log.message || `${log.actionType || 'activity'} ${log.entityType || ''}`.trim())}</div>
            
                        
                <div class="overview-activity-meta">${escapeHtml(new Date(log.createdAt).toLocaleString())}</div>
            
                        
            </div>
            
                    </li>
            
                `;
            
            }).join('')
            
            : '<p class="empty-state">No activity yet.</p>';

        const notifications = Array.isArray(notificationsData?.items) ? notificationsData.items : [];
        const unreadNotifications = Number(notificationsData?.unread || 0);
        setHeaderNotificationBadge(unreadNotifications);

        const notificationsMarkup = notifications.length
            
            ? notifications.map(item => `
            
                <li class="overview-notification-item" data-id="${escapeHtml(item._id)}">
            
                    <div class="overview-notification-body">
            
                        
            <div class="overview-notification-title">${escapeHtml(item.title || 'Notification')}</div>
            
                        
            <div class="overview-notification-text">${escapeHtml(item.message || '')}</div>
            
                        
            <div class="overview-notification-time">${escapeHtml(new Date(item.createdAt).toLocaleString())}</div>
            
                    </div>
            
                    <button type="button" class="btn btn-secondary btn-xs dismiss-notification-btn" data-id="${escapeHtml(item._id)}">Dismiss</button>
            
                </li>
            
            `).join('')
            
            : '<p class="empty-state">No notifications.</p>';

        const perfTopViewed = Array.isArray(performanceData?.topViewedProjects) ? performanceData.topViewedProjects.slice(0, 5) : [];
        const perfTopClicked = Array.isArray(performanceData?.topClickedProjects) ? performanceData.topClickedProjects.slice(0, 5) : [];
        const perfTrending = Array.isArray(performanceData?.trendingProjects) ? performanceData.trendingProjects.slice(0, 5) : [];
        const perfRecent = Array.isArray(performanceData?.recentProjectActivity) ? performanceData.recentProjectActivity.slice(0, 8) : [];

        const renderProjectPerfRows = (rows, valueKey) => {
            
            if (!rows.length) return '<p class="empty-state">No data yet.</p>';
            
            return rows.map(row => `
            
                <div class="project-perf-row">
            
                    <span class="project-perf-name">${escapeHtml(row.projectTitle || row.projectId || 'Unknown')}</span>
            
                    <span class="project-perf-value">${escapeHtml(row[valueKey] ?? row.total ?? 0)}</span>
            
                </div>
            
            `).join('');
        };

        const recentProjectActivityMarkup = perfRecent.length
            
            ? perfRecent.map(item => `
            
                <li class="overview-activity-item">
            
                    <span class="overview-activity-badge badge-info">${escapeHtml((item.eventType || 'evt').slice(0, 2).toUpperCase())}</span>
            
                    <div class="overview-activity-body">
            
                        
            <div class="overview-activity-message">${escapeHtml(item.projectTitle || item.projectId || 'Project')} (${escapeHtml(item.action || item.eventType || 'activity')})</div>
            
                        
            <div class="overview-activity-meta">${escapeHtml(new Date(item.timestamp || item.createdAt || Date.now()).toLocaleString())}</div>
            
                    </div>
            
                </li>
            
            `).join('')
            
            : '<p class="empty-state">No recent project activity.</p>';

        const projectPerformanceMarkup = `
            
            <section class="overview-panel project-performance-panel">
            
                <h3>Project Performance</h3>
            
                <div class="project-perf-grid">
            
                    <div class="project-perf-card">
            
                        
            <h4>Top 5 Most Viewed</h4>
            
                        
            ${renderProjectPerfRows(perfTopViewed, 'views')}
            
                    </div>
            
                    <div class="project-perf-card">
            
                        
            <h4>Top Clicked</h4>
            
                        
            ${renderProjectPerfRows(perfTopClicked, 'clicks')}
            
                    </div>
            
                    <div class="project-perf-card">
            
                        
            <h4>Trending Projects</h4>
            
                        
            ${renderProjectPerfRows(perfTrending, 'delta')}
            
                    </div>
            
                    <div class="project-perf-card project-perf-activity">
            
                        
            <h4>Recent Project Activity</h4>
            
                        
            ${perfRecent.length ? `<ul class="overview-activity-list">${recentProjectActivityMarkup}</ul>` : recentProjectActivityMarkup}
            
                    </div>
            
                </div>
            
            </section>
        `;

        const totalAnalyticsVisits = Number(analyticsData?.totalVisits || 0);
        const uniqueAnalyticsVisitors = Number(analyticsData?.uniqueVisitors || 0);
        const totalPageViews = Number(analyticsData?.pageViews || 0);
        const topViewedProjects = Array.isArray(analyticsData?.topViewedProjects) ? analyticsData.topViewedProjects.slice(0, 5) : [];
        const trafficByCountry = Array.isArray(analyticsData?.trafficByCountry) ? analyticsData.trafficByCountry.slice(0, 5) : [];
        const pageViewBreakdown = Array.isArray(analyticsData?.pageViewBreakdown) ? analyticsData.pageViewBreakdown.slice(0, 5) : [];

        const getMaxViews = (rows) => rows.reduce((max, row) => Math.max(max, Number(row?.views || 0)), 0) || 1;
        const renderMiniBars = (rows, key) => {
            
            if (!rows.length) return '<p class="empty-state">No data yet.</p>';
            
            const max = getMaxViews(rows);
            
            return rows.map(row => {
            
                const label = String(row?.[key] || 'Unknown');
            
                const views = Number(row?.views || 0);
            
                const width = Math.max(8, Math.round((views / max) * 100));
            
                return `
            
                    <div class="analytics-bar-row">
            
                        
            <div class="analytics-bar-label">${escapeHtml(label)}</div>
            
                        
            <div class="analytics-bar-track"><span class="analytics-bar-fill" style="width:${width}%"></span></div>
            
                        
            <div class="analytics-bar-value">${escapeHtml(views)}</div>
            
                    </div>
            
                `;
            
            }).join('');
        };

        const chartsMarkup = `
            
            <section class="overview-panel charts-panel">
            
                <h3>Overview Charts</h3>
            
                <div class="overview-charts-grid">
            
                    <article class="overview-chart-card">
            
                        
            <h4>Projects: Published vs Draft</h4>
            
                        
            <div class="overview-chart-canvas-wrap"><canvas id="projects-status-chart"></canvas></div>
            
                    </article>
            
                    <article class="overview-chart-card">
            
                        
            <h4>Blogs: Published vs Draft</h4>
            
                        
            <div class="overview-chart-canvas-wrap"><canvas id="blogs-status-chart"></canvas></div>
            
                    </article>
            
                    <article class="overview-chart-card">
            
                        
            <h4>Testimonials: Published vs Draft</h4>
            
                        
            <div class="overview-chart-canvas-wrap"><canvas id="testimonials-status-chart"></canvas></div>
            
                    </article>
            
                    <article class="overview-chart-card overview-chart-wide">
            
                        
            <h4>Monthly Messages</h4>
            
                        
            <div class="overview-chart-canvas-wrap"><canvas id="monthly-messages-chart"></canvas></div>
            
                    </article>
            
                </div>
            
            </section>
        `;

        const analyticsCards = `
            
            <div class="analytics-kpis">
            
                <article class="analytics-kpi-card">
            
                    <div class="analytics-kpi-label">Total Visits</div>
            
                    <div class="analytics-kpi-value">${escapeHtml(totalAnalyticsVisits)}</div>
            
                </article>
            
                <article class="analytics-kpi-card">
            
                    <div class="analytics-kpi-label">Unique Visitors</div>
            
                    <div class="analytics-kpi-value">${escapeHtml(uniqueAnalyticsVisitors)}</div>
            
                </article>
            
                <article class="analytics-kpi-card">
            
                    <div class="analytics-kpi-label">Page Views</div>
            
                    <div class="analytics-kpi-value">${escapeHtml(totalPageViews)}</div>
            
                </article>
            
            </div>
        `;

        const analyticsMarkup = `
            
            <section class="overview-panel analytics-panel">
            
                <h3>Visitor Analytics</h3>
            
                ${analyticsCards}
            
                <div class="analytics-grid">
            
                    <div class="analytics-chart-card">
            
                        
            <h4>Top Viewed Projects</h4>
            
                        
            ${renderMiniBars(topViewedProjects, 'projectId')}
            
                    </div>
            
                    <div class="analytics-chart-card">
            
                        
            <h4>Traffic by Country</h4>
            
                        
            ${renderMiniBars(trafficByCountry, 'country')}
            
                    </div>
            
                    <div class="analytics-chart-card analytics-chart-full">
            
                        
            <h4>Top Page Views</h4>
            
                        
            ${renderMiniBars(pageViewBreakdown, 'page')}
            
                    </div>
            
                </div>
            
            </section>
        `;

        div.innerHTML = `
            
            <div class="overview-header">
            
                <h2>Dashboard Overview</h2>
            
                <p class="overview-subtitle">Operational snapshot across your portfolio CMS.</p>
            
            </div>
            
            <div class="messages-analytics overview-stats-grid">${statsMarkup}</div>
            
            ${chartsMarkup}
            
            <div class="overview-panels">
            
                <section class="overview-panel">
            
                    <h3>Recent Activity</h3>
            
                    ${logs.length ? `<ul class="overview-activity-list">${activityMarkup}</ul>` : activityMarkup}
            
                </section>
            
                <section class="overview-panel">
            
                    <h3>Quick Insights</h3>
            
                    <div class="overview-insights">${insightsMarkup}</div>
            
                </section>
            
                <section class="overview-panel">
            
                    <h3>Recent Notifications</h3>
            
                    <ul id="overview-notifications-list" class="overview-notifications-list">
            
                        
            ${notificationsMarkup}
            
                    </ul>
            
                </section>
            
            </div>
            
            ${projectPerformanceMarkup}
            ${analyticsMarkup}
        `;

        const notificationsList = div.querySelector('#overview-notifications-list');
        if (notificationsList) {
            
            notificationsList.addEventListener('click', async (event) => {
            
                const target = event.target;
            
                if (!(target instanceof HTMLElement) || !target.classList.contains('dismiss-notification-btn')) return;
            
                const id = target.dataset.id;
            
                if (!id) return;

            
                try {
            
                    target.disabled = true;
            
                    const dismissRes = await apiRequest(`/api/notifications/${id}/dismiss`, { method: 'PUT' });
            
                    const dismissData = await dismissRes.json();
            
                    const item = notificationsList.querySelector(`[data-id="${id}"]`);
            
                    if (item) item.remove();
            
                    if (!notificationsList.querySelector('.overview-notification-item')) {
            
                        
            notificationsList.innerHTML = '<p class="empty-state">No notifications.</p>';
            
                    }
            
                    setHeaderNotificationBadge(dismissData.unread || 0);
            
                } catch (err) {
            
                    console.error('Dismiss notification error', err);
            
                    target.disabled = false;
            
                }
            
            });
        }

        renderOverviewCharts({
            
            projects: [publishedProjects, draftProjects],
            
            blogs: [publishedBlogs, draftBlogs],
            
            testimonials: [publishedTestimonials, draftTestimonials],
            
            monthlyMessages: {
            
                labels: monthlyLabels.length ? monthlyLabels : ['No Data'],
            
                values: monthlyValues.length ? monthlyValues : [0]
            
            }
        });
    } catch (err) {
        destroyOverviewCharts();
        div.innerHTML = `
            
            <div class="overview-header">
            
                <h2>Dashboard Overview</h2>
            
                <p class="overview-subtitle">Operational snapshot across your portfolio CMS.</p>
            
            </div>
            
            <p class="form-status error">${escapeHtml(err.message || 'Failed to load dashboard overview.')}</p>
        `;
    }
}
async function renderProfile() {
    const div = document.getElementById('profile-section');
    div.innerHTML = '<h2>Profile</h2>';
    const res = await apiRequest('/api/profile');
    const data = await res.json();

    const form = document.createElement('form');
    form.enctype = 'multipart/form-data';
    form.innerHTML = `
        <div class="form-group"><label>Name</label><input name="name" value="${data.name || ''}"></div>
        <div class="form-group"><label>Headline</label><input name="headline" value="${data.headline || ''}"></div>
        <div class="form-group"><label>Tagline</label><input name="tagline" value="${data.tagline || ''}"></div>
        <div class="form-group"><label>Bio</label><textarea name="bio">${data.bio || ''}</textarea></div>
        <div class="form-group"><label>Location</label><input name="location" value="${data.location || ''}"></div>
        <div class="form-group"><label>Email</label><input name="email" value="${data.email || ''}"></div>
        <div class="form-group"><label>Phone</label><input name="phone" value="${data.phone || ''}"></div>
        <div class="form-group"><label>GitHub</label><input name="github" value="${data.github || ''}"></div>
        <div class="form-group"><label>LinkedIn</label><input name="linkedin" value="${data.linkedin || ''}"></div>
        <div class="form-group"><label>Facebook</label><input name="facebook" value="${data.facebook || ''}"></div>
        <div class="form-group"><label>CV URL</label><input name="cvUrl" value="${data.cvUrl || ''}"></div>
        <div class="form-group"><label>Upload CV File</label><input type="file" name="cvFile" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></div>
        <div class="form-group"><label>Profile Image Path</label><input name="profileImage" readonly value="${data.profileImage || ''}"></div>
        <div class="form-group"><label>Upload Profile Image</label><input type="file" name="profileFile" accept="image/*"></div>
        <button type="submit" class="btn btn-primary btn-sm">Save</button>
        <p class="form-status" id="profile-status"></p>
    `;

    form.profileFile.addEventListener('change', async () => {
        if (form.profileFile.files.length === 0) return;
        const fd = new FormData();
        fd.append('file', form.profileFile.files[0]);
        try {
            
            const r = await fetch('/api/upload', { method: 'POST', headers: getUploadAuthHeaders(), body: fd });
            
            const d = await r.json();
            
            if (!r.ok) throw new Error(d.message || 'Profile upload failed');
            
            form.profileImage.value = d.path;
        } catch (err) {
            
            alert(err.message || 'Upload error');
        }
    });

    form.cvFile.addEventListener('change', async () => {
        if (form.cvFile.files.length === 0) return;
        const fd = new FormData();
        fd.append('file', form.cvFile.files[0]);
        try {
            
            const r = await fetch('/api/upload/cv', { method: 'POST', headers: getUploadAuthHeaders(), body: fd });
            
            const d = await r.json();
            
            if (!r.ok) throw new Error(d.message || 'CV upload failed');
            
            form.cvUrl.value = d.path;
        } catch (err) {
            
            alert(err.message || 'Upload error');
        }
    });

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const status = document.getElementById('profile-status');
        try {
            
            const body = {};
            
            new FormData(form).forEach((v, k) => (body[k] = v));
            
            const r = await apiRequest('/api/profile', { method: 'PUT', body: JSON.stringify(body) });
            
            await parseApiResponse(r);
            
            status.textContent = 'Saved';
            
            status.className = 'form-status success';
        } catch (err) {
            
            status.textContent = err.message || 'Error';
            
            status.className = 'form-status error';
        }
    });

    div.appendChild(form);
}

async function renderSkills() {
    const div = document.getElementById('skills-section');
    div.innerHTML = '<h2>Skills</h2>';
    const res = await apiRequest('/api/skills');
    const skills = await res.json();

    const table = document.createElement('table');
    table.innerHTML = '<tr><th>Category</th><th>Tags</th><th>Actions</th></tr>';
    skills.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${s.category}</td><td>${(s.tags || []).join(', ')}</td><td><button data-id="${s._id}" class="btn btn-secondary btn-sm edit-skill">Edit</button><button data-id="${s._id}" class="btn btn-secondary btn-sm delete-skill">Del</button></td>`;
        table.appendChild(tr);
    });
    div.appendChild(table);

    const addBtn = document.createElement('button');
    addBtn.textContent = 'Add Skill';
    addBtn.className = 'btn btn-primary btn-sm';
    addBtn.addEventListener('click', () => openSkillForm());
    div.appendChild(addBtn);

    div.addEventListener('click', async e => {
        if (e.target.classList.contains('delete-skill')) {
            
            const r = await apiRequest(`/api/skills/${e.target.dataset.id}`, { method: 'DELETE' });
            
            if (r.ok) renderSkills();
        }
        if (e.target.classList.contains('edit-skill')) openSkillForm(e.target.dataset.id);
    });
}

function openSkillForm(id) {
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.innerHTML = `<div class="admin-card"><form id="skill-form"><div class="form-group"><label>Category</label><input name="category"></div><div class="form-group"><label>Icon (svg)</label><textarea name="icon"></textarea></div><div class="form-group"><label>Tags (comma separated)</label><input name="tags"></div><button type="submit" class="btn btn-primary btn-sm">Save</button><button type="button" id="cancel-skill" class="btn btn-secondary btn-sm">Cancel</button><p id="skill-status" class="form-status"></p></form></div>`;
    document.body.appendChild(modal);

    const form = modal.querySelector('#skill-form');
    if (id) {
        apiRequest('/api/skills').then(r => r.json()).then(list => {
            
            const s = list.find(x => x._id === id);
            
            if (!s) return;
            
            form.category.value = s.category || '';
            
            form.icon.value = s.icon || '';
            
            form.tags.value = (s.tags || []).join(',');
        });
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const status = document.getElementById('skill-status');
        const body = {
            
            category: form.category.value,
            
            icon: form.icon.value,
            
            tags: form.tags.value.split(',').map(t => t.trim()).filter(Boolean)
        };
        try {
            
            const r = id
            
                ? await apiRequest(`/api/skills/${id}`, { method: 'PUT', body: JSON.stringify(body) })
            
                : await apiRequest('/api/skills', { method: 'POST', body: JSON.stringify(body) });
            
            await parseApiResponse(r);
            
            status.textContent = 'Saved';
            
            status.className = 'form-status success';
            
            setTimeout(() => {
            
                modal.remove();
            
                renderSkills();
            
            }, 500);
        } catch (err) {
            
            status.textContent = err.message || 'Error';
            
            status.className = 'form-status error';
        }
    });

    modal.querySelector('#cancel-skill').addEventListener('click', () => modal.remove());
}

async function renderProjects() {
    const div = document.getElementById('projects-section');
    div.innerHTML = '<h2>Projects</h2>';
    const res = await apiRequest('/api/projects');
    const items = await res.json();

    const table = document.createElement('table');
    table.innerHTML = '<tr><th>Title</th><th>Category</th><th>Status</th><th>Featured</th><th>Actions</th></tr>';
    items.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${p.title || ''}</td><td>${p.category || ''}</td><td>${p.status || 'published'}</td><td>${p.featured ? 'Yes' : 'No'}</td><td><button data-id="${p._id}" class="btn btn-secondary btn-sm edit-proj">Edit</button><button data-id="${p._id}" class="btn btn-secondary btn-sm del-proj">Del</button></td>`;
        table.appendChild(tr);
    });
    div.appendChild(table);

    const add = document.createElement('button');
    add.textContent = 'Add Project';
    add.className = 'btn btn-primary btn-sm';
    add.addEventListener('click', () => openProjectForm());
    div.appendChild(add);

    div.addEventListener('click', async e => {
        if (e.target.classList.contains('del-proj')) {
            
            const r = await apiRequest(`/api/projects/${e.target.dataset.id}`, { method: 'DELETE' });
            
            if (r.ok) renderProjects();
            
            else {
            
                const d = await r.json().catch(() => ({}));
            
                alert(d.message || 'Delete failed');
            
            }
        }
        if (e.target.classList.contains('edit-proj')) openProjectForm(e.target.dataset.id);
    });
}

function openProjectForm(id) {
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.innerHTML = `<div class="admin-card"><form id="proj-form" enctype="multipart/form-data"><div class="form-group"><label>Project ID</label><input name="id" placeholder="e.g. my-project-id"></div><div class="form-group"><label>Title</label><input name="title"></div><div class="form-group"><label>Subtitle</label><input name="subtitle"></div><div class="form-group"><label>Tags comma</label><input name="tags"></div><div class="form-group"><label>Cover Image Path</label><input name="coverImage" readonly></div><div class="form-group"><label>Upload Cover Image</label><input type="file" name="coverFile" accept="image/*"></div><div class="form-group"><label>Category</label><input name="category"></div><div class="form-group"><label>Repo URL</label><input type="url" name="repoUrl" placeholder="https://..."></div><div class="form-group"><label>Live Demo URL</label><input type="url" name="demoUrl" placeholder="https://..."></div><div class="form-group"><label>Video Demo URL</label><input type="url" name="videoDemoUrl" placeholder="https://..."></div><div class="form-group"><label>Analytics Label (optional)</label><input name="analyticsLabel" placeholder="Fallback: project title"></div><div class="form-group"><label>Status</label><select name="status"><option value="published">published</option><option value="draft">draft</option></select></div><div class="form-group"><label>Featured</label><input type="checkbox" name="featured"></div><div class="form-group"><label>Results Enabled</label><input type="checkbox" name="resultsEnabled"></div><div class="form-group"><label>Results Title</label><input name="resultsTitle"></div><div class="form-group"><label>Results Directory</label><input name="resultsDirectory"></div><button type="submit" class="btn btn-primary btn-sm">Save</button><button type="button" id="cancel-proj" class="btn btn-secondary btn-sm">Cancel</button><p id="proj-status" class="form-status"></p></form></div>`;
    document.body.appendChild(modal);

    const form = modal.querySelector('#proj-form');

    const slugifyProjectId = (value) => (value || '')
        .toString()
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    form.title.addEventListener('input', () => {
        if (!form.id.dataset.manual) form.id.value = slugifyProjectId(form.title.value);
    });
    form.id.addEventListener('input', () => {
        form.id.dataset.manual = form.id.value ? '1' : '';
    });

    form.coverFile.addEventListener('change', async () => {
        if (form.coverFile.files.length === 0) return;
        const fd = new FormData();
        fd.append('file', form.coverFile.files[0]);
        try {
            
            const r = await fetch('/api/upload', { method: 'POST', headers: getUploadAuthHeaders(), body: fd });
            
            const d = await r.json();
            
            if (!r.ok) throw new Error(d.message || 'File upload failed');
            
            form.coverImage.value = d.path;
        } catch (err) {
            
            alert(err.message || 'Upload error');
        }
    });

    if (id) {
        apiRequest('/api/projects').then(r => r.json()).then(list => {
            
            const p = list.find(x => x._id === id);
            
            if (!p) return;
            
            form.id.value = p.id || '';
            
            form.id.dataset.manual = form.id.value ? '1' : '';
            
            form.title.value = p.title || '';
            
            form.subtitle.value = p.subtitle || '';
            
            form.tags.value = (p.tags || []).join(',');
            
            form.coverImage.value = p.coverImage || '';
            
            form.category.value = p.category || '';
            
            form.repoUrl.value = p.repoUrl || '';
            
            form.demoUrl.value = p.demoUrl || '';
            
            form.videoDemoUrl.value = p.videoDemoUrl || '';
            
            form.analyticsLabel.value = p.analyticsLabel || '';
            
            form.status.value = p.status || 'published';
            
            form.featured.checked = !!p.featured;
            
            form.resultsEnabled.checked = !!(p.results && p.results.enabled);
            
            form.resultsTitle.value = p.results?.title || '';
            
            form.resultsDirectory.value = p.results?.directory || '';
        });
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const status = document.getElementById('proj-status');
        const body = {
            
            id: form.id.value,
            
            title: form.title.value,
            
            subtitle: form.subtitle.value,
            
            tags: form.tags.value.split(',').map(t => t.trim()).filter(Boolean),
            
            coverImage: form.coverImage.value,
            
            category: form.category.value,
            
            repoUrl: form.repoUrl.value,
            
            demoUrl: form.demoUrl.value,
            
            videoDemoUrl: form.videoDemoUrl.value,
            
            analyticsLabel: form.analyticsLabel.value,
            
            status: form.status.value,
            
            featured: form.featured.checked,
            
            results: {
            
                enabled: form.resultsEnabled.checked,
            
                title: form.resultsTitle.value,
            
                directory: form.resultsDirectory.value
            
            }
        };
        try {
            
            const r = id
            
                ? await apiRequest(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(body) })
            
                : await apiRequest('/api/projects', { method: 'POST', body: JSON.stringify(body) });
            
            await parseApiResponse(r);
            
            status.textContent = 'Saved';
            
            status.className = 'form-status success';
            
            setTimeout(() => {
            
                modal.remove();
            
                renderProjects();
            
            }, 500);
        } catch (err) {
            
            status.textContent = err.message || 'Error';
            
            status.className = 'form-status error';
        }
    });

    modal.querySelector('#cancel-proj').addEventListener('click', () => modal.remove());
}

async function renderBlogs() {
    const div = document.getElementById('blogs-section');
    div.innerHTML = '<h2>Blogs</h2>';

    const res = await apiRequest('/api/blogs?limit=100&page=1');
    const data = await res.json();
    const items = data.items || [];

    const table = document.createElement('table');
    table.innerHTML = '<tr><th>Title</th><th>Slug</th><th>Status</th><th>Updated</th><th>Actions</th></tr>';

    items.forEach(b => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${b.title || ''}</td><td>${b.slug || ''}</td><td>${b.status || 'published'}</td><td>${b.updatedAt ? new Date(b.updatedAt).toLocaleString() : ''}</td><td><button data-id="${b._id}" class="btn btn-secondary btn-sm edit-blog">Edit</button><button data-id="${b._id}" class="btn btn-secondary btn-sm del-blog">Del</button></td>`;
        table.appendChild(tr);
    });

    div.appendChild(table);

    const add = document.createElement('button');
    add.textContent = 'Add Blog';
    add.className = 'btn btn-primary btn-sm';
    div.appendChild(add);

    div.addEventListener('click', async e => {
        if (e.target.classList.contains('del-blog')) {
            
            const r = await apiRequest(`/api/blogs/${e.target.dataset.id}`, { method: 'DELETE' });
            
            if (r.ok) renderBlogs();
            
            else {
            
                const d = await r.json().catch(() => ({}));
            
                alert(d.message || 'Delete failed');
            
            }
        }
        if (e.target.classList.contains('edit-blog')) openBlogForm(e.target.dataset.id);
    });

    add.addEventListener('click', () => openBlogForm());
}

function openBlogForm(id) {
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.innerHTML = `<div class="admin-card"><form id="blog-form" enctype="multipart/form-data"><div class="form-group"><label>Title</label><input name="title"></div><div class="form-group"><label>Slug</label><input name="slug"></div><div class="form-group"><label>Summary</label><textarea name="summary"></textarea></div><div class="form-group"><label>Content</label><textarea name="content" rows="10"></textarea></div><div class="form-group"><label>Status</label><select name="status"><option value="published">published</option><option value="draft">draft</option></select></div><div class="form-group"><label>Cover Image Path</label><input name="coverImage" readonly></div><div class="form-group"><label>Cover Preview</label><img id="blog-cover-preview" src="" alt="Blog cover preview" style="max-width:100%;border-radius:8px;border:1px solid #ccc;display:none;"></div><div class="form-group"><label>Upload Cover Image</label><input type="file" name="coverFile" accept="image/*"></div><p id="blog-meta-info" class="form-status"></p><button type="submit" class="btn btn-primary btn-sm">Save</button><button type="button" id="cancel-blog" class="btn btn-secondary btn-sm">Cancel</button><p id="blog-status" class="form-status"></p></form></div>`;
    document.body.appendChild(modal);

    const form = modal.querySelector('#blog-form');
    const coverPreview = modal.querySelector('#blog-cover-preview');
    const blogMetaInfo = modal.querySelector('#blog-meta-info');

    const slugify = (value) => (value || '')
        .toString()
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    form.title.addEventListener('input', () => {
        if (!form.slug.dataset.manual) form.slug.value = slugify(form.title.value);
    });
    form.slug.addEventListener('input', () => {
        form.slug.dataset.manual = form.slug.value ? '1' : '';
    });

    form.coverFile.addEventListener('change', async () => {
        if (form.coverFile.files.length === 0) return;
        const fd = new FormData();
        fd.append('file', form.coverFile.files[0]);
        try {
            
            const r = await fetch('/api/upload', { method: 'POST', headers: getUploadAuthHeaders(), body: fd });
            
            const d = await r.json();
            
            if (!r.ok) throw new Error(d.message || 'File upload failed');
            
            form.coverImage.value = d.path;
            
            coverPreview.src = d.path;
            
            coverPreview.style.display = 'block';
        } catch (err) {
            
            alert(err.message || 'Upload error');
        }
    });

    if (id) {
        apiRequest('/api/blogs?limit=100&page=1').then(r => r.json()).then(data => {
            
            const b = (data.items || []).find(x => x._id === id);
            
            if (!b) return;
            
            form.title.value = b.title || '';
            
            form.slug.value = b.slug || '';
            
            form.slug.dataset.manual = form.slug.value ? '1' : '';
            
            form.summary.value = b.summary || '';
            
            form.content.value = b.content || '';
            
            form.status.value = b.status || 'published';
            
            form.coverImage.value = b.coverImage || '';
            
            if (b.coverImage) {
            
                coverPreview.src = b.coverImage;
            
                coverPreview.style.display = 'block';
            
            }
            
            blogMetaInfo.textContent = `Created: ${b.createdAt ? new Date(b.createdAt).toLocaleString() : 'N/A'} | Updated: ${b.updatedAt ? new Date(b.updatedAt).toLocaleString() : 'N/A'}`;
        });
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const status = document.getElementById('blog-status');
        const body = {
            
            title: form.title.value,
            
            slug: form.slug.value,
            
            summary: form.summary.value,
            
            content: form.content.value,
            
            status: form.status.value,
            
            coverImage: form.coverImage.value
        };

        try {
            
            const r = id
            
                ? await apiRequest(`/api/blogs/${id}`, { method: 'PUT', body: JSON.stringify(body) })
            
                : await apiRequest('/api/blogs', { method: 'POST', body: JSON.stringify(body) });
            
            await parseApiResponse(r);
            
            status.textContent = 'Saved';
            
            status.className = 'form-status success';
            
            setTimeout(() => {
            
                modal.remove();
            
                renderBlogs();
            
            }, 500);
        } catch (err) {
            
            status.textContent = err.message || 'Error';
            
            status.className = 'form-status error';
        }
    });

    modal.querySelector('#cancel-blog').addEventListener('click', () => modal.remove());
}


async function renderTestimonials() {
    const div = document.getElementById('testimonials-section');
    div.innerHTML = '<h2>Testimonials</h2>';

    const res = await apiRequest('/api/testimonials?limit=100&page=1');
    const data = await res.json();
    const items = data.items || [];

    const table = document.createElement('table');
    table.innerHTML = '<tr><th>Name</th><th>Role</th><th>Company</th><th>Published</th><th>Updated</th><th>Actions</th></tr>';

    items.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${t.name || ''}</td><td>${t.role || ''}</td><td>${t.company || ''}</td><td>${t.published ? 'Yes' : 'No'}</td><td>${t.updatedAt ? new Date(t.updatedAt).toLocaleString() : ''}</td><td><button data-id="${t._id}" class="btn btn-secondary btn-sm edit-testimonial">Edit</button><button data-id="${t._id}" class="btn btn-secondary btn-sm del-testimonial">Del</button></td>`;
        table.appendChild(tr);
    });

    div.appendChild(table);

    const add = document.createElement('button');
    add.textContent = 'Add Testimonial';
    add.className = 'btn btn-primary btn-sm';
    div.appendChild(add);

    div.addEventListener('click', async e => {
        if (e.target.classList.contains('del-testimonial')) {
            
            const r = await apiRequest(`/api/testimonials/${e.target.dataset.id}`, { method: 'DELETE' });
            
            if (r.ok) renderTestimonials();
            
            else {
            
                const d = await r.json().catch(() => ({}));
            
                alert(d.message || 'Delete failed');
            
            }
        }
        if (e.target.classList.contains('edit-testimonial')) openTestimonialForm(e.target.dataset.id);
    });

    add.addEventListener('click', () => openTestimonialForm());
}

function openTestimonialForm(id) {
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.innerHTML = `<div class="admin-card"><form id="testimonial-form" enctype="multipart/form-data"><div class="form-group"><label>Name</label><input name="name"></div><div class="form-group"><label>Role/Title</label><input name="role"></div><div class="form-group"><label>Company/Context</label><input name="company"></div><div class="form-group"><label>Testimonial</label><textarea name="text" rows="6"></textarea></div><div class="form-group"><label>Avatar Path</label><input name="avatar" readonly></div><div class="form-group"><label>Avatar Preview</label><img id="testimonial-avatar-preview" src="" alt="Avatar preview" style="max-width:120px;border-radius:9999px;border:1px solid #ccc;display:none;"></div><div class="form-group"><label>Upload Avatar</label><input type="file" name="avatarFile" accept="image/*"></div><div class="form-group"><label>Published</label><input type="checkbox" name="published" checked></div><button type="submit" class="btn btn-primary btn-sm">Save</button><button type="button" id="cancel-testimonial" class="btn btn-secondary btn-sm">Cancel</button><p id="testimonial-status" class="form-status"></p></form></div>`;
    document.body.appendChild(modal);

    const form = modal.querySelector('#testimonial-form');
    const avatarPreview = modal.querySelector('#testimonial-avatar-preview');

    form.avatarFile.addEventListener('change', async () => {
        if (form.avatarFile.files.length === 0) return;
        const fd = new FormData();
        fd.append('file', form.avatarFile.files[0]);
        try {
            
            const r = await fetch('/api/upload', { method: 'POST', headers: getUploadAuthHeaders(), body: fd });
            
            const d = await r.json();
            
            if (!r.ok) throw new Error(d.message || 'Avatar upload failed');
            
            form.avatar.value = d.path;
            
            avatarPreview.src = d.path;
            
            avatarPreview.style.display = 'block';
        } catch (err) {
            
            alert(err.message || 'Upload error');
        }
    });

    if (id) {
        apiRequest('/api/testimonials?limit=100&page=1').then(r => r.json()).then(data => {
            
            const t = (data.items || []).find(x => x._id === id);
            
            if (!t) return;
            
            form.name.value = t.name || '';
            
            form.role.value = t.role || '';
            
            form.company.value = t.company || '';
            
            form.text.value = t.text || '';
            
            form.avatar.value = t.avatar || '';
            
            form.published.checked = typeof t.published === 'boolean' ? t.published : true;
            
            if (t.avatar) {
            
                avatarPreview.src = t.avatar;
            
                avatarPreview.style.display = 'block';
            
            }
        });
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const status = document.getElementById('testimonial-status');
        const body = {
            
            name: form.name.value,
            
            role: form.role.value,
            
            company: form.company.value,
            
            text: form.text.value,
            
            avatar: form.avatar.value,
            
            published: form.published.checked
        };

        try {
            
            const r = id
            
                ? await apiRequest(`/api/testimonials/${id}`, { method: 'PUT', body: JSON.stringify(body) })
            
                : await apiRequest('/api/testimonials', { method: 'POST', body: JSON.stringify(body) });
            
            await parseApiResponse(r);
            
            status.textContent = 'Saved';
            
            status.className = 'form-status success';
            
            setTimeout(() => {
            
                modal.remove();
            
                renderTestimonials();
            
            }, 500);
        } catch (err) {
            
            status.textContent = err.message || 'Error';
            
            status.className = 'form-status error';
        }
    });

    modal.querySelector('#cancel-testimonial').addEventListener('click', () => modal.remove());
}

async function renderEducation(){
    const div=document.getElementById('education-section');div.innerHTML='<h2>Education</h2>';const res=await apiRequest('/api/education');const items=await res.json();const table=document.createElement('table');table.innerHTML='<tr><th>Institution</th><th>Degree</th><th>Period</th><th>Actions</th></tr>';items.forEach(i=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${i.institution}</td><td>${i.degree}</td><td>${i.period}</td><td><button data-id="${i._id}" class="btn btn-secondary btn-sm edit-ed">Edit</button><button data-id="${i._id}" class="btn btn-secondary btn-sm del-ed">Del</button></td>`;table.appendChild(tr);});div.appendChild(table);const add=document.createElement('button');add.textContent='Add';add.className='btn btn-primary btn-sm';div.appendChild(add);div.addEventListener('click',async e=>{if(e.target.classList.contains('del-ed')){await apiRequest(`/api/education/${e.target.dataset.id}`,{method:'DELETE'});renderEducation();}if(e.target.classList.contains('edit-ed')){openEduForm(e.target.dataset.id);} });add.addEventListener('click',()=>openEduForm());}
function openEduForm(id){const modal=document.createElement('div');modal.className='admin-modal';modal.innerHTML=`<div class="admin-card"><form id="edu-form"><div class="form-group"><label>Institution</label><input name="institution"></div><div class="form-group"><label>Degree</label><input name="degree"></div><div class="form-group"><label>Period</label><input name="period"></div><button type="submit" class="btn btn-primary btn-sm">Save</button><button type="button" id="cancel-ed" class="btn btn-secondary btn-sm">Cancel</button><p id="edu-status" class="form-status"></p></form></div>`;document.body.appendChild(modal);const form=modal.querySelector('#edu-form');if(id){apiRequest('/api/education').then(r=>r.json()).then(list=>{const i=list.find(x=>x._id===id);if(i){form.institution.value=i.institution||'';form.degree.value=i.degree||'';form.period.value=i.period||'';}});}form.addEventListener('submit',async e=>{e.preventDefault();const status=document.getElementById('edu-status');const body={institution:form.institution.value,degree:form.degree.value,period:form.period.value};try{if(id){await apiRequest(`/api/education/${id}`,{method:'PUT',body:JSON.stringify(body)});}else{await apiRequest('/api/education',{method:'POST',body:JSON.stringify(body)});}status.textContent='Saved';status.className='form-status success';setTimeout(()=>{modal.remove();renderEducation();},500);}catch(err){status.textContent='Error';status.className='form-status error';}});modal.querySelector('#cancel-ed').addEventListener('click',()=>modal.remove());}

async function renderExperience(){const div=document.getElementById('experience-section');div.innerHTML='<h2>Experience</h2>';const res=await apiRequest('/api/experience');const items=await res.json();const table=document.createElement('table');table.innerHTML='<tr><th>Title</th><th>Company</th><th>Period</th><th>Actions</th></tr>';items.forEach(i=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${i.title}</td><td>${i.company}</td><td>${i.period}</td><td><button data-id="${i._id}" class="btn btn-secondary btn-sm edit-exp">Edit</button><button data-id="${i._id}" class="btn btn-secondary btn-sm del-exp">Del</button></td>`;table.appendChild(tr);});div.appendChild(table);const add=document.createElement('button');add.textContent='Add';add.className='btn btn-primary btn-sm';div.appendChild(add);div.addEventListener('click',async e=>{if(e.target.classList.contains('del-exp')){await apiRequest(`/api/experience/${e.target.dataset.id}`,{method:'DELETE'});renderExperience();}if(e.target.classList.contains('edit-exp')){openExpForm(e.target.dataset.id);} });add.addEventListener('click',()=>openExpForm());}
function openExpForm(id){const modal=document.createElement('div');modal.className='admin-modal';modal.innerHTML=`<div class="admin-card"><form id="exp-form"><div class="form-group"><label>Title</label><input name="title"></div><div class="form-group"><label>Company</label><input name="company"></div><div class="form-group"><label>Period</label><input name="period"></div><div class="form-group"><label>Description</label><textarea name="description"></textarea></div><button type="submit" class="btn btn-primary btn-sm">Save</button><button type="button" id="cancel-exp" class="btn btn-secondary btn-sm">Cancel</button><p id="exp-status" class="form-status"></p></form></div>`;document.body.appendChild(modal);const form=modal.querySelector('#exp-form');if(id){apiRequest('/api/experience').then(r=>r.json()).then(list=>{const i=list.find(x=>x._id===id);if(i){form.title.value=i.title||'';form.company.value=i.company||'';form.period.value=i.period||'';form.description.value=i.description||'';}});}form.addEventListener('submit',async e=>{e.preventDefault();const status=document.getElementById('exp-status');const body={title:form.title.value,company:form.company.value,period:form.period.value,description:form.description.value};try{if(id){await apiRequest(`/api/experience/${id}`,{method:'PUT',body:JSON.stringify(body)});}else{await apiRequest('/api/experience',{method:'POST',body:JSON.stringify(body)});}status.textContent='Saved';status.className='form-status success';setTimeout(()=>{modal.remove();renderExperience();},500);}catch(err){status.textContent='Error';status.className='form-status error';}});modal.querySelector('#cancel-exp').addEventListener('click',()=>modal.remove());}

async function renderMessages(){
    const div = document.getElementById('messages-section');
    div.innerHTML = '<h2>Messages</h2>';

    // Analytics cards
    const analyticsDiv = document.createElement('div');
    analyticsDiv.className = 'messages-analytics';
    analyticsDiv.innerHTML = `
        <div class="stat-card">
            
            <div class="stat-label">Total Messages</div>
            
            <div class="stat-value" id="stat-total">0</div>
        </div>
        <div class="stat-card unread">
            
            <div class="stat-label">Unread</div>
            
            <div class="stat-value" id="stat-unread">0</div>
        </div>
        <div class="stat-card">
            
            <div class="stat-label">Read</div>
            
            <div class="stat-value" id="stat-read">0</div>
        </div>
    `;
    div.appendChild(analyticsDiv);

    // Controls
    const controls = document.createElement('div');
    controls.className = 'messages-controls';
    controls.innerHTML = `
        <div class="search-filter-row">
            
            <input type="text" id="message-search" placeholder="Search by name, email, or subject..." class="form-control">
            
            <div class="filter-buttons">
            
                <button class="btn btn-sm active" data-filter="all">All</button>
            
                <button class="btn btn-sm" data-filter="unread">Unread</button>
            
                <button class="btn btn-sm" data-filter="read">Read</button>
            
            </div>
        </div>
    `;
    div.appendChild(controls);

    // Messages container
    const container = document.createElement('div');
    container.className = 'messages-container';
    div.appendChild(container);

    let currentPage = 1;
    let currentFilter = 'all';
    let currentSearch = '';

    async function loadMessages(append = false) {
        const params = new URLSearchParams({
            
            page: currentPage,
            
            limit: 10,
            
            filter: currentFilter,
            
            search: currentSearch
        });
        const res = await apiRequest('/api/messages?' + params);
        const data = await res.json();
        const messages = data.messages || [];

        if (!append) {
            
            container.innerHTML = '';
        }

        // Update analytics cards on first load
        if (!append && currentFilter === 'all' && !currentSearch) {
            
            try {
            
                const res2 = await apiRequest('/api/messages?filter=all&limit=1');
            
                const allData = await res2.json();
            
                document.getElementById('stat-total').textContent = allData.total || 0;
            
                const res3 = await apiRequest('/api/messages?filter=unread&limit=1');
            
                const unreadData = await res3.json();
            
                document.getElementById('stat-unread').textContent = unreadData.total || 0;
            
                const res4 = await apiRequest('/api/messages?filter=read&limit=1');
            
                const readData = await res4.json();
            
                document.getElementById('stat-read').textContent = readData.total || 0;
            
            } catch (err) {
            
                console.error('Error loading analytics', err);
            
            }
        }

        if (messages.length === 0 && !append) {
            
            container.innerHTML = '<p class="no-messages">No messages found.</p>';
            
            return;
        }

        messages.forEach(m => {
            
            const msgDiv = document.createElement('div');
            
            msgDiv.className = `message-item ${m.read ? 'read' : 'unread'}`;
            
            msgDiv.dataset.id = m._id;
            
            msgDiv.innerHTML = `
            
                <div class="message-header">
            
                    <div class="message-meta">
            
                        
            <strong>${m.name}</strong> &lt;${m.email}&gt;
            
                        
            <span class="message-date">${new Date(m.createdAt).toLocaleString()}</span>
            
                    </div>
            
                    <div class="message-actions">
            
                        
            <button class="btn btn-xs ${m.read ? 'btn-secondary' : 'btn-primary'}" data-action="toggle-read" data-id="${m._id}" data-read="${m.read}">
            
                        
                ${m.read ? 'Mark Unread' : 'Mark Read'}
            
                        
            </button>
            
                        
            <button class="btn btn-xs btn-info" data-action="view" data-id="${m._id}">View</button>
            
                        
            <button class="btn btn-xs btn-danger" data-action="delete" data-id="${m._id}">Delete</button>
            
                    </div>
            
                </div>
            
                <div class="message-subject">${m.subject || 'No Subject'}</div>
            
                <div class="message-preview">${m.message.length > 100 ? m.message.substring(0, 100) + '...' : m.message}</div>
            
            `;
            
            container.appendChild(msgDiv);
        });

        // Load more button
        if (data.pages > currentPage) {
            
            const loadMoreBtn = document.createElement('button');
            
            loadMoreBtn.className = 'btn btn-primary load-more';
            
            loadMoreBtn.textContent = 'Load More';
            
            loadMoreBtn.addEventListener('click', () => {
            
                currentPage++;
            
                loadMessages(true);
            
                loadMoreBtn.remove();
            
            });
            
            container.appendChild(loadMoreBtn);
        }
    }

    // Event listeners
    const searchInput = document.getElementById('message-search');
    searchInput.addEventListener('input', () => {
        currentSearch = searchInput.value.trim();
        currentPage = 1;
        loadMessages();
    });

    controls.addEventListener('click', async (e) => {
        if (e.target.matches('.filter-buttons button')) {
            
            document.querySelectorAll('.filter-buttons button').forEach(btn => btn.classList.remove('active'));
            
            e.target.classList.add('active');
            
            currentFilter = e.target.dataset.filter;
            
            currentPage = 1;
            
            loadMessages();
        }
    });

    container.addEventListener('click', async (e) => {
        const action = e.target.dataset.action;
        const id = e.target.dataset.id;
        if (action === 'toggle-read') {
            
            const read = e.target.dataset.read === 'true' ? false : true;
            
            await apiRequest(`/api/messages/${id}/read`, { method: 'PUT', body: JSON.stringify({ read }) });
            
            e.target.dataset.read = read.toString();
            
            e.target.textContent = read ? 'Mark Unread' : 'Mark Read';
            
            e.target.className = `btn btn-xs ${read ? 'btn-secondary' : 'btn-primary'}`;
            
            e.target.closest('.message-item').className = `message-item ${read ? 'read' : 'unread'}`;
            
            updateUnreadBadge();
    updateHeaderNotificationBadge();
        } else if (action === 'view') {
            
            try {
            
                // Fetch all messages to find the one with this ID
            
                const allRes = await apiRequest('/api/messages?limit=1000');
            
                const allData = await allRes.json();
            
                const msg = allData.messages.find(m => m._id === id);
            
                if (msg) {
            
                    showMessageModal(msg, id);
            
                }
            
            } catch (err) {
            
                console.error('Failed to fetch message details', err);
            
            }
        } else if (action === 'delete') {
            
            if (confirm('Are you sure you want to delete this message?')) {
            
                await apiRequest(`/api/messages/${id}`, { method: 'DELETE' });
            
                e.target.closest('.message-item').remove();
            
                updateUnreadBadge();
    updateHeaderNotificationBadge();
            
            }
        }
    });

    // Initial load
    loadMessages();
}

function showMessageModal(msg, msgId) {
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.innerHTML = `
        <div class="admin-card message-modal">
            
            <div class="modal-header">
            
                <h3>Message Details</h3>
            
                <button class="close-modal">&times;</button>
            
            </div>
            
            <div class="modal-body">
            
                <div class="message-detail">
            
                    <p><strong>From:</strong> ${msg.name} &lt;${msg.email}&gt;</p>
            
                    <p><strong>Subject:</strong> ${msg.subject || 'No Subject'}</p>
            
                    <p><strong>Date:</strong> ${new Date(msg.createdAt).toLocaleString()}</p>
            
                    <p><strong>Status:</strong> <span id="modal-status">${msg.read ? 'Read' : 'Unread'}</span></p>
            
                    <div class="message-content">
            
                        
            <strong>Message:</strong><br>
            
                        
            <pre>${msg.message}</pre>
            
                    </div>
            
                </div>
            
                <div class="modal-actions">
            
                    <a href="mailto:${msg.email}?subject=Re: Ahnaf Mujahid Anik - ${encodeURIComponent(msg.subject || 'Your Message')}" class="btn btn-primary">Reply</a>
            
                    <button class="btn btn-secondary close-modal-btn">Close</button>
            
                </div>
            
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Mark as read when modal opens
    if (msgId && !msg.read) {
        (async () => {
            
            try {
            
                await apiRequest(`/api/messages/${msgId}/read`, { method: 'PUT', body: JSON.stringify({ read: true }) });
            
                document.getElementById('modal-status').textContent = 'Read';
            
                // Update the message item in the list
            
                const msgItem = document.querySelector(`.message-item[data-id="${msgId}"]`);
            
                if (msgItem) {
            
                    msgItem.className = 'message-item read';
            
                    // Update button text
            
                    const toggleBtn = msgItem.querySelector('[data-action="toggle-read"]');
            
                    if (toggleBtn) {
            
                        
            toggleBtn.textContent = 'Mark Unread';
            
                        
            toggleBtn.className = 'btn btn-xs btn-secondary';
            
                        
            toggleBtn.dataset.read = 'true';
            
                    }
            
                }
            
                updateUnreadBadge();
    updateHeaderNotificationBadge();
            
            } catch (err) {
            
                console.error('Failed to mark message as read', err);
            
            }
        })();
    }

    modal.addEventListener('click', (e) => {
        if (e.target.classList.contains('close-modal') || e.target.classList.contains('close-modal-btn') || e.target === modal) {
            
            modal.remove();
        }
    });
}




async function renderActivityLogs() {
    const div = document.getElementById('activity-logs-section');
    if (!div) return;

    div.innerHTML = '<h2>Activity Log</h2>';

    try {
        const res = await apiRequest('/api/activity-logs?limit=50');
        const data = await res.json();
        const logs = Array.isArray(data) ? data : (data.items || []);

        if (!logs.length) {
            
            div.innerHTML += '<p class="empty-state">No activity logs yet.</p>';
            
            return;
        }

        const table = document.createElement('table');
        table.innerHTML = '<tr><th>Time</th><th>Action</th><th>Entity</th><th>Message</th><th>Admin</th></tr>';

        logs.forEach(log => {
            
            const tr = document.createElement('tr');
            
            tr.innerHTML = `
            
                <td>${new Date(log.createdAt).toLocaleString()}</td>
            
                <td>${log.actionType || ''}</td>
            
                <td>${log.entityType || ''}${log.entityId ? ` (#${log.entityId})` : ''}</td>
            
                <td>${log.message || ''}</td>
            
                <td>${log.adminEmail || log.adminId || ''}</td>
            
            `;
            
            table.appendChild(tr);
        });

        div.appendChild(table);
    } catch (err) {
        div.innerHTML += `<p class="form-status error">${err.message || 'Failed to load activity logs.'}</p>`;
    }
}












