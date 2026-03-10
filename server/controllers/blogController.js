const Blog = require('../models/Blog');
const { logAdminActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');

const normalizeBlog = (blogDoc) => {
    const blog = blogDoc.toObject ? blogDoc.toObject() : blogDoc;
    return {
        ...blog,
        status: blog.status || 'published',
        coverImage: blog.coverImage || ''
    };
};

const publicBlogFilter = {
    $or: [
        { status: 'published' },
        { status: { $exists: false } },
        { status: null },
        { status: '' }
    ]
};

const toSlug = (value = '') => value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const escapeRegExp = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeBlogInput = (payload = {}) => {
    const body = { ...payload };

    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
        body.title = String(body.title || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'slug')) {
        body.slug = toSlug(body.slug);
    }

    if (!body.slug && body.title) {
        body.slug = toSlug(body.title);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'summary')) {
        body.summary = String(body.summary || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'content')) {
        body.content = String(body.content || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'coverImage')) {
        body.coverImage = String(body.coverImage || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        if (!['draft', 'published'].includes(body.status)) {
            delete body.status;
        }
    }

    return body;
};

exports.getBlogs = async (req, res) => {
    try {
        const search = String(req.query.search || '').trim();
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limitRaw = parseInt(req.query.limit, 10) || 9;
        const limit = Math.min(Math.max(limitRaw, 1), 50);

        const query = req.admin ? {} : { ...publicBlogFilter };

        if (req.admin && req.query.status && ['draft', 'published'].includes(req.query.status)) {
            query.status = req.query.status;
        }

        if (search) {
            const regex = new RegExp(escapeRegExp(search), 'i');
            query.$and = query.$and || [];
            query.$and.push({
                $or: [
                    { title: regex },
                    { slug: regex },
                    { summary: regex },
                    { content: regex }
                ]
            });
        }

        const skip = (page - 1) * limit;

        const [total, blogs] = await Promise.all([
            Blog.countDocuments(query),
            Blog.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit)
        ]);

        res.json({
            items: blogs.map(normalizeBlog),
            page,
            total,
            pages: Math.ceil(total / limit) || 1
        });
    } catch (err) {
        console.error('Get blogs error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getBlogBySlug = async (req, res) => {
    try {
        const rawSlug = String(req.params.slug || '').trim();
        const slug = toSlug(rawSlug);

        if (!rawSlug && !slug) {
            return res.status(404).json({ message: 'Blog not found' });
        }

        const slugQuery = req.admin
            ? { $or: [{ slug: rawSlug }, { slug }] }
            : {
                ...publicBlogFilter,
                $and: [{ $or: [{ slug: rawSlug }, { slug }] }]
            };

        const blog = await Blog.findOne(slugQuery);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });

        res.json(normalizeBlog(blog));
    } catch (err) {
        console.error('Get blog by slug error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createBlog = async (req, res) => {
    try {
        const payload = sanitizeBlogInput(req.body);
        if (!payload.title || !payload.slug || !payload.content) {
            return res.status(400).json({ message: 'Title, slug, and content are required' });
        }

        const exists = await Blog.findOne({ slug: payload.slug });
        if (exists) {
            return res.status(400).json({ message: 'Slug already exists' });
        }

        const blog = new Blog(payload);
        await blog.save();
        if ((blog.status || 'draft') === 'published') {
            await createNotification({
                type: 'blog_published',
                title: 'Blog Published',
                message: `${blog.title || blog.slug || 'A blog'} was published`,
                entityType: 'blog',
                entityId: blog._id
            });
        }
        await logAdminActivity(req, {
            actionType: 'blog_created',
            entityType: 'blog',
            entityId: blog._id,
            message: `Blog created: ${blog.title || blog.slug || 'Untitled'}`
        });
        res.status(201).json(normalizeBlog(blog));
    } catch (err) {
        console.error('Create blog error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateBlog = async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });

        const wasPublished = (blog.status || 'published') === 'published';
        const payload = sanitizeBlogInput(req.body);

        if (payload.slug && payload.slug !== blog.slug) {
            const exists = await Blog.findOne({ slug: payload.slug, _id: { $ne: blog._id } });
            if (exists) {
                return res.status(400).json({ message: 'Slug already exists' });
            }
        }

        Object.assign(blog, payload);

        if (!blog.title || !blog.slug || !blog.content) {
            return res.status(400).json({ message: 'Title, slug, and content are required' });
        }

        await blog.save();
        const isPublished = (blog.status || 'published') === 'published';
        if (isPublished && !wasPublished) {
            await createNotification({
                type: 'blog_published',
                title: 'Blog Published',
                message: `${blog.title || blog.slug || 'A blog'} was published`,
                entityType: 'blog',
                entityId: blog._id
            });
        }
        await logAdminActivity(req, {
            actionType: 'blog_updated',
            entityType: 'blog',
            entityId: blog._id,
            message: `Blog updated: ${blog.title || blog.slug || 'Untitled'}`
        });
        res.json(normalizeBlog(blog));
    } catch (err) {
        console.error('Update blog error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteBlog = async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });
        await blog.deleteOne();
        await logAdminActivity(req, {
            actionType: 'blog_deleted',
            entityType: 'blog',
            entityId: blog._id,
            message: `Blog deleted: ${blog.title || blog.slug || 'Untitled'}`
        });
        res.json({ message: 'Blog deleted' });
    } catch (err) {
        console.error('Delete blog error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
