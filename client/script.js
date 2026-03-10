/* ==========================================================================
   Portfolio Data Helpers
   ========================================================================== */

// Base configurable array for result images (frontend-only)
const RESULT_IMAGES = [
    "accuracy_comparison.png",
    "roc_curves.png",
    "shap_dependence_plot.png",
    "shap_feature_importance_plot.png",
    "shap_summary.png"
];

// site data will be fetched from API
let SITE_DATA = {
    profile: {},
    skills: [],
    projects: [],
    education: [],
    experience: []
};

// Profile picture candidates
const profilePicNames = [
    "profile.jpg", "profile.png", "profile.webp",
    "dp.jpg", "dp.png", "dp.webp",
    "me.jpg", "me.png", "me.webp",
    "photo.jpg", "photo.png", "photo.webp",
    "img_1.jpg", "img_1.png", "img_profile.jpg",
    "selfie.jpg", "selfie.png"
];

/* ==========================================================================
   Initialization & DOM Population
   ========================================================================== */
document.addEventListener("DOMContentLoaded", async () => {
    try {
        await fetchSiteData();
    } catch (err) {
        console.error('Error fetching site data:', err);
        // still attempt to render static placeholders
    }

    // 1. Populate Personal Data
    populatePersonalData();

    // 2. Profile Photo Auto-detection
    detectProfilePhoto();

    // 3. Populate Arrays (Skills, Projects, Education, Experience)
    populateSkills();
    populateProjects();
    populateTimeline("education-timeline", SITE_DATA.education, true);
    populateTimeline("experience-timeline", SITE_DATA.experience, false);

    // 4. Setup Interactive Elements
    setupThemeToggle();
    setupNavigation();
    setupScrollAnimations();
    setupProjectFilters();
    setupContactForm();
    setupCopyEmail();

    // Initialize Modal setup
    setupModalEvents();

    // Remove preloader
    setTimeout(() => {
        const preloader = document.getElementById("preloader");
        preloader.style.opacity = '0';
        setTimeout(() => preloader.style.display = 'none', 500);
    }, 800);

    // Set Current Year
    document.getElementById("current-year").textContent = new Date().getFullYear();
    document.getElementById("footer-name").textContent = SITE_DATA.profile.name || '';
});

async function fetchSiteData() {
    const endpoints = ['profile', 'skills', 'projects', 'education', 'experience'];
    const promises = endpoints.map(ep => fetch(`/api/${ep}`).then(r => r.json()));
    const [profile, skills, projects, education, experience] = await Promise.all(promises);
    SITE_DATA.profile = profile || {};
    SITE_DATA.skills = skills || [];
    SITE_DATA.projects = projects || [];
    SITE_DATA.education = education || [];
    SITE_DATA.experience = experience || [];
}


/* ==========================================================================
   Populate Data Functions
   ========================================================================== */
function populatePersonalData() {
    const profile = SITE_DATA.profile || {};
    const firstName = profile.name ? profile.name.split(' ')[0] : '';

    // Name
    // show full name in navbar if available; fallback to first name
    // document.getElementById("nav-logo-text").textContent = profile.name || firstName; // Removed for logo-only branding
    document.getElementById("hero-name").textContent = profile.name || '';
    document.getElementById("about-name-prefix").textContent = `I am ${firstName}`;

    // Texts
    document.getElementById("hero-headline").textContent = profile.headline || '';
    document.getElementById("hero-tagline").textContent = profile.tagline || '';
    document.getElementById("about-bio").textContent = profile.bio || '';

    // Contact Info
    document.getElementById("about-location").textContent = profile.location || '';
    document.getElementById("about-email").textContent = profile.email || '';
    document.getElementById("about-phone").textContent = profile.phone || '';
    document.getElementById("contact-email-text").textContent = profile.email || '';
    document.getElementById("contact-phone-text").textContent = profile.phone || '';

    // Links
    document.getElementById("btn-cv").href = profile.cvUrl || '#';
    document.getElementById("hero-github").href = profile.github || '#';
    document.getElementById("hero-linkedin").href = profile.linkedin || '#';
    document.getElementById("hero-facebook").href = profile.facebook || '#';

    // Footer Socials
    const footerSocials = document.getElementById("footer-socials");
    footerSocials.innerHTML = `
        <a href="${profile.github || '#'}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
        </a>
        <a href="${profile.linkedin || '#'}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
        </a>
        <a href="${profile.facebook || '#'}" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
        </a>
    `;
}

function detectProfilePhoto() {
    const heroImg = document.getElementById("hero-photo");
    const aboutImg = document.getElementById("about-photo");
    let found = false;

    const tryLoad = (src) => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = src;
        });
    };

    const checkImages = async () => {
        // first try profileImage from loaded data (could be an upload)
        const custom = SITE_DATA.profile.profileImage;
        if (custom) {
            const ok = await tryLoad(custom);
            if (ok) {
                heroImg.src = custom;
                aboutImg.src = custom;
                found = true;
                return;
            }
        }

        const pathsToTry = profilePicNames.flatMap(name => [`assets/${name}`, name]);

        for (const path of pathsToTry) {
            const isValid = await tryLoad(path);
            if (isValid) {
                heroImg.src = path;
                aboutImg.src = path;
                found = true;
                break;
            }
        }

        if (!found) {
            const placeholderSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%234f46e5"/><circle cx="200" cy="150" r="60" fill="%23ffffff"/><path d="M100 350 C100 250, 300 250, 300 350" fill="%23ffffff"/></svg>`;
            heroImg.src = placeholderSvg;
            aboutImg.src = placeholderSvg;
        }
    };

    checkImages();
}

function populateSkills() {
    const container = document.getElementById("skills-container");
    container.innerHTML = "";

    const skills = SITE_DATA.skills || [];
    skills.forEach((skill, index) => {
        const tagsHtml = (skill.tags || []).map(tag => `<span class="skill-tag">${tag}</span>`).join("");

        const skillEl = document.createElement("div");
        skillEl.className = `skill-category reveal delay-${(index % 3) + 1}`;
        skillEl.innerHTML = `
            <h3><span class="skill-icon">${skill.icon || ''}</span> ${skill.category || ''}</h3>
            <div class="skill-tags">${tagsHtml}</div>
        `;
        container.appendChild(skillEl);
    });
}

function populateProjects() {
    const container = document.getElementById("projects-container");
    container.innerHTML = "";

    const projects = SITE_DATA.projects || [];
    projects.forEach((project, index) => {
        const tags = Array.isArray(project.tags) ? project.tags : [];
        const techHtml = tags.map(tech => `<span>${tech}</span>`).join("");

        const analyticsLabel = String(project.analyticsLabel || project.title || '').trim();
        const escapedAnalyticsLabel = analyticsLabel
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        const hasRepo = Boolean(project.repoUrl);
        const hasDemo = Boolean(project.demoUrl);
        const hasVideoDemo = Boolean(project.videoDemoUrl);

        const resultsBtn = project.results && project.results.enabled ?
            `<button class="btn btn-secondary btn-sm project-results-btn" data-project-id="${project.id || ''}" data-analytics-label="${escapedAnalyticsLabel}" onclick="openProjectGallery('${project.id}')">See Results</button>` : '';

        const repoBtn = hasRepo
            ? `<a href="${project.repoUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm project-repo-link" data-project-id="${project.id || ''}" data-analytics-label="${escapedAnalyticsLabel}">View Repo</a>`
            : '';

        const demoBtn = hasDemo
            ? `<a href="${project.demoUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm project-demo-link" data-project-id="${project.id || ''}" data-analytics-label="${escapedAnalyticsLabel}">Live Demo</a>`
            : '';

        const videoDemoBtn = hasVideoDemo
            ? `<a href="${project.videoDemoUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm project-video-demo-link" data-project-id="${project.id || ''}" data-analytics-label="${escapedAnalyticsLabel}">Video Demo</a>`
            : '';

        const comingSoonBtn = (!hasRepo && !hasDemo && !hasVideoDemo)
            ? `<button class="btn btn-primary btn-sm disabled" disabled style="opacity: 0.7; cursor: not-allowed;">Coming Soon</button>`
            : '';

        const projectEl = document.createElement("div");
        projectEl.className = `project-card reveal delay-${(index % 3) + 1}`;
        projectEl.setAttribute("data-category", project.category);

        const coverSrc = project.coverImage || "";

        projectEl.innerHTML = `
            <div class="project-img-container">
                <img src="${coverSrc}" alt="${project.title} Cover" class="project-cover-img" loading="lazy" onerror="this.onerror=null; this.closest('.project-img-container').innerHTML='<div class=\\'project-placeholder\\'><span>Result image not available.</span></div>';">
            </div>
            <div class="project-content">
                <h3 class="project-title">${project.title}</h3>
                <p class="project-subtitle">${project.subtitle}</p>
                <div class="project-tech">${techHtml}</div>
                <div class="project-links">
                    ${repoBtn}
                    ${demoBtn}
                    ${videoDemoBtn}
                    ${comingSoonBtn}
                    ${resultsBtn}
                </div>
            </div>
        `;

        container.appendChild(projectEl);
    });
}
function populateTimeline(containerId, items, isEducation) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    items.forEach((item, index) => {
        const el = document.createElement("div");
        el.className = `timeline-item reveal delay-${(index % 3) + 1}`;

        if (isEducation) {
            el.innerHTML = `
                <div class="timeline-content">
                    <span class="timeline-date">${item.period}</span>
                    <h3 class="timeline-title">${item.degree}</h3>
                    <p class="timeline-subtitle">${item.institution}</p>
                </div>
            `;
        } else {
            el.innerHTML = `
                <div class="timeline-content">
                    <span class="timeline-date">${item.period}</span>
                    <h3 class="timeline-title">${item.title}</h3>
                    <p class="timeline-subtitle">${item.company}</p>
                    <p>${item.description}</p>
                </div>
            `;
        }

        container.appendChild(el);
    });
}

/* ==========================================================================
   Dynamic Image Gallery auto-detection & Modal Logic
   ========================================================================== */
let currentGalleryImages = [];
let currentLightboxIndex = 0;
let focusableElements = [];

function setupModalEvents() {
    const modal = document.getElementById("image-modal");
    if (!modal) return;

    const closeBtn = document.querySelector(".close-modal");
    const backBtn = document.getElementById("back-to-grid");

    // Close events
    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });

    // Lightbox nav
    document.getElementById("modal-prev").addEventListener("click", () => {
        navigateLightbox(-1);
    });
    document.getElementById("modal-next").addEventListener("click", () => {
        navigateLightbox(1);
    });

    // Back to grid
    backBtn.addEventListener("click", () => {
        document.getElementById("modal-lightbox-view").style.display = "none";
        document.getElementById("modal-grid-view").style.display = "grid";
        // Refocus the grid item
        const thumbItem = document.querySelectorAll(".gallery-thumb-item")[currentLightboxIndex];
        if (thumbItem) thumbItem.focus();
    });

    // Keyboard traps and nav
    document.addEventListener("keydown", handleModalKeydown);
}

// Format filename into a readable caption
function formatCaption(filename) {
    let name = filename.split('.')[0];
    name = name.replace(/_/g, ' ').replace(/-/g, ' ');
    return name.charAt(0).toUpperCase() + name.slice(1);
}

window.openProjectGallery = async function (projectId) {
    const project = (SITE_DATA.projects || []).find(p => p.id === projectId);
    if (!project || !project.results || !project.results.enabled) return;

    const modal = document.getElementById("image-modal");
    const title = document.getElementById("modal-main-title");
    const emptyState = document.getElementById("modal-empty-state");
    const gridView = document.getElementById("modal-grid-view");
    const lightboxView = document.getElementById("modal-lightbox-view");

    title.textContent = project.results.title || "Project Results";
    gridView.innerHTML = "";
    currentGalleryImages = [];

    // Ensure directory ends with slash
    const directory = project.results.directory.endsWith('/') ? project.results.directory : project.results.directory + '/';

    currentGalleryImages = RESULT_IMAGES.map(name => ({
        src: `${directory}${name}`,
        caption: formatCaption(name)
    }));

    emptyState.style.display = "none";
    gridView.style.display = "grid";
    lightboxView.style.display = "none";

    // Build the grid view
    currentGalleryImages.forEach((img, index) => {
        const thumbItem = document.createElement("div");
        thumbItem.className = "gallery-thumb-item";
        thumbItem.tabIndex = 0;
        thumbItem.setAttribute("role", "button");
        thumbItem.setAttribute("aria-label", `View ${img.caption}`);

        thumbItem.innerHTML = `
            <img src="${img.src}" alt="${img.caption}" class="gallery-thumb-img" loading="lazy" onerror="this.onerror=null; this.closest('.gallery-thumb-item').innerHTML='<div class=\\'gallery-error-msg\\'>Result image not available.</div><div class=\\'gallery-thumb-caption\\'>${img.caption}</div>'; this.closest('.gallery-thumb-item').classList.add('error-state');">
            <div class="gallery-thumb-caption">${img.caption}</div>
        `;

        const openLightbox = () => {
            if (thumbItem.classList.contains('error-state')) return; // Do not open if broken
            currentLightboxIndex = index;
            showLightbox();
        };

        thumbItem.addEventListener("click", openLightbox);
        thumbItem.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openLightbox();
            }
        });

        gridView.appendChild(thumbItem);
    });

    // Standard show modal sequence
    document.body.classList.add("modal-open");
    modal.style.display = "block";

    updateFocusableElements();

    // Reflow and trigger animation
    void modal.offsetWidth;
    modal.classList.add("show");

    document.querySelector(".close-modal").focus();
};

function showLightbox() {
    document.getElementById("modal-grid-view").style.display = "none";
    document.getElementById("modal-lightbox-view").style.display = "flex";

    updateLightboxUI();
    updateFocusableElements();
    document.getElementById("modal-next").focus();
}

function updateLightboxUI() {
    if (currentGalleryImages.length === 0) return;

    const imgData = currentGalleryImages[currentLightboxIndex];
    const mainImg = document.getElementById("modal-img");
    const caption = document.getElementById("modal-caption");
    const loading = document.getElementById("modal-loading");

    mainImg.style.display = "none";
    loading.style.display = "block";
    caption.textContent = "";

    const tmp = new Image();
    tmp.onload = () => {
        mainImg.src = imgData.src;
        mainImg.style.display = "block";
        loading.style.display = "none";
        caption.textContent = imgData.caption;
    };
    tmp.onerror = () => {
        mainImg.style.display = "none";
        loading.style.display = "none";
        caption.innerHTML = `${imgData.caption} <br><span style="color:#ff6b6b; font-size:0.9rem;">Result image not available.</span>`;
    };
    tmp.src = imgData.src;
}

function navigateLightbox(direction) {
    if (currentGalleryImages.length <= 1) return;

    currentLightboxIndex = (currentLightboxIndex + direction + currentGalleryImages.length) % currentGalleryImages.length;
    updateLightboxUI();
}

function closeModal() {
    const modal = document.getElementById("image-modal");
    if (!modal || !modal.classList.contains("show")) return;

    modal.classList.remove("show");
    document.body.classList.remove("modal-open");

    setTimeout(() => {
        modal.style.display = "none";
    }, 300);
}

function updateFocusableElements() {
    const modal = document.getElementById("image-modal");
    if (!modal) return;
    focusableElements = Array.from(modal.querySelectorAll(
        'a[href], button:not([disabled]), textarea:not([disabled]), input[type="text"]:not([disabled]), input[type="email"]:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(el => el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement);
}

function handleModalKeydown(e) {
    const modal = document.getElementById("image-modal");
    if (!modal || !modal.classList.contains("show")) return;

    if (e.key === "Escape") {
        closeModal();
        return;
    }

    // Lightbox keyboard arrows
    const isLightboxVisible = document.getElementById("modal-lightbox-view").style.display === "flex";
    if (isLightboxVisible) {
        if (e.key === "ArrowLeft") navigateLightbox(-1);
        if (e.key === "ArrowRight") navigateLightbox(1);
    }

    // Focus Trap
    if (e.key === "Tab") {
        updateFocusableElements();
        if (focusableElements.length === 0) {
            e.preventDefault();
            return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) { // Shift + Tab
            if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
            }
        } else { // Tab
            if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
            }
        }
    }
}

/* ==========================================================================
   Interaction Setup Functions
   ========================================================================== */
function setupThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle");
    const body = document.body;

    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        body.classList.remove("light-mode");
        body.classList.add("dark-mode");
    }

    toggleBtn.addEventListener("click", () => {
        if (body.classList.contains("dark-mode")) {
            body.classList.remove("dark-mode");
            body.classList.add("light-mode");
            localStorage.setItem("theme", "light");
        } else {
            body.classList.remove("light-mode");
            body.classList.add("dark-mode");
            localStorage.setItem("theme", "dark");
        }
    });
}

function setupNavigation() {
    const navbar = document.getElementById("navbar");
    const hamburger = document.getElementById("hamburger");
    const navLinksWrapper = document.querySelector(".nav-links-wrapper");
    const mobileMenuOverlay = document.getElementById("mobile-menu");
    const navLinks = document.querySelectorAll(".nav-link");

    window.addEventListener("scroll", () => {
        if (window.scrollY > 50) {
            navbar.classList.add("scrolled");
        } else {
            navbar.classList.remove("scrolled");
        }
    });

    const toggleMenu = () => {
        hamburger.classList.toggle("active");
        navLinksWrapper.classList.toggle("mobile-active");
        mobileMenuOverlay.classList.toggle("active");

        if (navLinksWrapper.classList.contains("mobile-active")) {
            document.body.classList.add("modal-open");
        } else {
            document.body.classList.remove("modal-open");
        }
    };

    hamburger.addEventListener("click", toggleMenu);
    mobileMenuOverlay.addEventListener("click", toggleMenu);

    const sections = document.querySelectorAll("section[id]");

    navLinks.forEach(link => {
        link.addEventListener("click", function (e) {
            if (navLinksWrapper.classList.contains("mobile-active")) {
                toggleMenu();
            }

            navLinks.forEach(l => l.classList.remove("active"));
            this.classList.add("active");
        });
    });

    window.addEventListener("scroll", () => {
        let current = "";

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= (sectionTop - 200)) {
                current = section.getAttribute("id");
            }
        });

        navLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === `#${current}`) {
                link.classList.add("active");
            }
        });
    });
}

function setupScrollAnimations() {
    const reveals = document.querySelectorAll(".reveal");

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("active");
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px"
    });

    reveals.forEach(reveal => {
        observer.observe(reveal);
    });
}

function setupProjectFilters() {
    const filterBtns = document.querySelectorAll(".filter-btn");
    const projects = document.querySelectorAll(".project-card");

    filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            filterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");

            const filterValue = btn.getAttribute("data-filter");

            projects.forEach(project => {
                if (filterValue === "all" || project.getAttribute("data-category") === filterValue) {
                    project.style.display = "flex";
                } else {
                    project.style.display = "none";
                }
            });

            setTimeout(() => {
                document.querySelectorAll('.project-card[style*="display: flex"]').forEach((p, i) => {
                    p.classList.remove("active");
                    void p.offsetWidth;
                    p.classList.add("active");
                });
            }, 50);
        });
    });
}

function setupContactForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const statusEl = document.getElementById("form-status");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const btn = form.querySelector('button[type="submit"]');
        const originalText = btn.innerHTML;

        btn.innerHTML = `<span class="spinner" style="width:20px;height:20px;border-width:2px;display:inline-block;margin-right:8px;"></span> Sending...`;
        btn.disabled = true;

        const formData = {
            name: form.name.value.trim(),
            email: form.email.value.trim(),
            subject: form.subject.value.trim(),
            message: form.message.value.trim()
        };

        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Submission failed');

            statusEl.textContent = "Thank you! Your message has been sent successfully.";
            statusEl.className = "form-status success";
            form.reset();
        } catch (err) {
            console.error('Contact form error', err);
            statusEl.textContent = "An error occurred while sending your message.";
            statusEl.className = "form-status error";
        }

        btn.innerHTML = originalText;
        btn.disabled = false;

        setTimeout(() => {
            statusEl.textContent = "";
            statusEl.className = "";
        }, 5000);
    });
}

function setupCopyEmail() {
    const copyBtn = document.getElementById("copy-email-btn");
    if (!copyBtn) return;

    const toast = document.getElementById("toast");

    copyBtn.addEventListener("click", () => {
        const email = SITE_DATA.profile.email || '';
        navigator.clipboard.writeText(email).then(() => {
            toast.textContent = "Email address copied to clipboard!";
            toast.classList.add("show");

            setTimeout(() => {
                toast.classList.remove("show");
            }, 3000);
        }).catch(err => {
            console.error('Failed to copy email: ', err);
            toast.textContent = "Failed to copy email.";
            toast.classList.add("show");
        });
    });
}

/*
// ==========================================================================
// Example: Data Layer Abstraction - Swapping CONFIG with an API call in the future
// ==========================================================================
// async function fetchSiteData() {
//     try {
//         const response = await fetch('data/site.json');
//         const data = await response.json();
//         // Merge data properties into CONFIG or overwrite
//         // Object.assign(CONFIG, data);
//         // Then re-render UI elements manually
//     } catch (error) {
//         console.error('Failed to load site data:', error);
//     }
// }

// ==========================================================================
// Example Node/Express Endpoint for Contact Form (Optional backend)
// ==========================================================================
// const express = require('express');
// const app = express();
// app.use(express.json());
// 
// app.post('/api/contact', (req, res) => {
//     const { name, email, subject, message } = req.body;
//     if (!name || !email || !message) {
//         return res.status(400).json({ error: 'Missing required fields' });
//     }
//     
//     // ... logic to send email (e.g., using NodeMailer) or save to database ...
//     
//     res.status(200).json({ message: 'Message received successfully!' });
// });
// 
// app.listen(3000, () => console.log('Server running on port 3000'));
*/

