const Project = require('../models/Project');
const { logAdminActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');

const normalizeOptionalUrl = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
        const parsed = new URL(raw);
        if (!['http:', 'https:'].includes(parsed.protocol)) return '';
        return parsed.toString();
    } catch (err) {
        return '';
    }
};

const normalizeProject = (projectDoc) => {
    const project = projectDoc.toObject ? projectDoc.toObject() : projectDoc;
    return {
        ...project,
        status: project.status || 'published',
        featured: Boolean(project.featured),
        repoUrl: normalizeOptionalUrl(project.repoUrl),
        demoUrl: normalizeOptionalUrl(project.demoUrl),
        videoDemoUrl: normalizeOptionalUrl(project.videoDemoUrl),
        analyticsLabel: String(project.analyticsLabel || project.title || '').trim(),
        results: {
            enabled: Boolean(project.results && project.results.enabled),
            title: (project.results && project.results.title) || '',
            directory: (project.results && project.results.directory) || ''
        }
    };
};

const publicProjectFilter = {
    $or: [
        { status: 'published' },
        { status: { $exists: false } },
        { status: null },
        { status: '' }
    ]
};

const parseFeaturedBoolean = (value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value === 1;
    if (typeof value === 'string') {
        const v = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'on'].includes(v)) return true;
        if (['false', '0', 'no', 'off', ''].includes(v)) return false;
    }
    return Boolean(value);
};

const sanitizeProjectInput = (payload = {}) => {
    const body = { ...payload };

    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
        body.title = String(body.title || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'id')) {
        const normalizedId = String(body.id || '').trim();
        if (normalizedId) {
            body.id = normalizedId;
        } else {
            delete body.id;
        }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'subtitle')) {
        body.subtitle = String(body.subtitle || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'coverImage')) {
        body.coverImage = String(body.coverImage || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'category')) {
        body.category = String(body.category || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'repoUrl')) {
        body.repoUrl = normalizeOptionalUrl(body.repoUrl);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'demoUrl')) {
        body.demoUrl = normalizeOptionalUrl(body.demoUrl);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'videoDemoUrl')) {
        body.videoDemoUrl = normalizeOptionalUrl(body.videoDemoUrl);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'analyticsLabel')) {
        body.analyticsLabel = String(body.analyticsLabel || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'tags')) {
        if (Array.isArray(body.tags)) {
            body.tags = body.tags.map(tag => String(tag || '').trim()).filter(Boolean);
        } else {
            delete body.tags;
        }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        const normalizedStatus = String(body.status || '').trim().toLowerCase();
        if (['draft', 'published'].includes(normalizedStatus)) {
            body.status = normalizedStatus;
        } else {
            delete body.status;
        }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'featured')) {
        body.featured = parseFeaturedBoolean(body.featured);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'results')) {
        const results = body.results || {};
        body.results = {
            enabled: Boolean(results.enabled),
            title: String(results.title || '').trim(),
            directory: String(results.directory || '').trim()
        };
    }

    return body;
};

exports.getProjects = async (req, res) => {
    try {
        const query = req.admin ? {} : publicProjectFilter;
        const projects = await Project.find(query).sort({ createdAt: 1 });
        res.json(projects.map(normalizeProject));
    } catch (err) {
        console.error('Get projects error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createProject = async (req, res) => {
    try {
        const payload = sanitizeProjectInput(req.body);

        if (!payload.id || !payload.title) {
            return res.status(400).json({ message: 'Project id and title are required' });
        }

        const exists = await Project.findOne({ id: payload.id });
        if (exists) {
            return res.status(400).json({ message: 'Project id already exists' });
        }

        const project = new Project(payload);
        await project.save();
        await logAdminActivity(req, {
            actionType: 'project_created',
            entityType: 'project',
            entityId: project._id,
            message: `Project created: ${project.title || project.id || 'Untitled'}`
        });
        res.status(201).json(normalizeProject(project));
    } catch (err) {
        console.error('Create project error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateProject = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        const payload = sanitizeProjectInput(req.body);

        if (payload.id && payload.id !== project.id) {
            const exists = await Project.findOne({ id: payload.id, _id: { $ne: project._id } });
            if (exists) {
                return res.status(400).json({ message: 'Project id already exists' });
            }
        }

        Object.assign(project, payload);

        if (!project.id || !project.title) {
            return res.status(400).json({ message: 'Project id and title are required' });
        }

        await project.save();
        await createNotification({
            type: 'project_updated',
            title: 'Project Updated',
            message: `${project.title || project.id || 'A project'} was updated`,
            entityType: 'project',
            entityId: project._id
        });
        await logAdminActivity(req, {
            actionType: 'project_updated',
            entityType: 'project',
            entityId: project._id,
            message: `Project updated: ${project.title || project.id || 'Untitled'}`
        });
        res.json(normalizeProject(project));
    } catch (err) {
        console.error('Update project error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteProject = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) return res.status(404).json({ message: 'Project not found' });
        await project.deleteOne();
        await logAdminActivity(req, {
            actionType: 'project_deleted',
            entityType: 'project',
            entityId: project._id,
            message: `Project deleted: ${project.title || project.id || 'Untitled'}`
        });
        res.json({ message: 'Project deleted' });
    } catch (err) {
        console.error('Delete project error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
