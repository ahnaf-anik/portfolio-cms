const Profile = require('../models/Profile');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Blog = require('../models/Blog');
const Testimonial = require('../models/Testimonial');
const Education = require('../models/Education');
const Experience = require('../models/Experience');

const stripSystemFields = (row = {}) => {
    const clone = { ...(row || {}) };
    delete clone._id;
    delete clone.__v;
    delete clone.createdAt;
    delete clone.updatedAt;
    return clone;
};

const asArray = (value) => (Array.isArray(value) ? value : []);

exports.exportCmsBackup = async (req, res) => {
    try {
        const [profile, skills, projects, blogs, testimonials, education, experience] = await Promise.all([
            Profile.findOne({}).lean(),
            Skill.find({}).sort({ createdAt: 1 }).lean(),
            Project.find({}).sort({ createdAt: 1 }).lean(),
            Blog.find({}).sort({ createdAt: 1 }).lean(),
            Testimonial.find({}).sort({ createdAt: 1 }).lean(),
            Education.find({}).sort({ createdAt: 1 }).lean(),
            Experience.find({}).sort({ createdAt: 1 }).lean()
        ]);

        res.json({
            meta: {
                exportedAt: new Date().toISOString(),
                version: 1,
                type: 'portfolio_cms_backup'
            },
            data: {
                profile: profile || null,
                skills,
                projects,
                blogs,
                testimonials,
                education,
                experience
            }
        });
    } catch (err) {
        console.error('Export CMS backup error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.restoreCmsBackup = async (req, res) => {
    try {
        const payload = req.body || {};
        const data = payload.data && typeof payload.data === 'object' ? payload.data : payload;

        const dryRun = payload.dryRun !== false;
        const confirmToken = String(payload.confirm || '').trim();

        if (!dryRun && confirmToken !== 'RESTORE_SAFE_MERGE') {
            return res.status(400).json({
                message: 'Restore confirmation token missing. Use confirm="RESTORE_SAFE_MERGE" with dryRun=false.'
            });
        }

        const profileRow = data.profile && typeof data.profile === 'object' ? data.profile : null;
        const skills = asArray(data.skills);
        const projects = asArray(data.projects);
        const blogs = asArray(data.blogs);
        const testimonials = asArray(data.testimonials);
        const education = asArray(data.education);
        const experience = asArray(data.experience);

        const summary = {
            dryRun,
            profile: profileRow ? 1 : 0,
            skills: skills.length,
            projects: projects.length,
            blogs: blogs.length,
            testimonials: testimonials.length,
            education: education.length,
            experience: experience.length,
            note: 'Safe merge restore: creates/updates only, never deletes existing records.'
        };

        if (dryRun) {
            return res.json({ message: 'Dry run complete', summary });
        }

        if (profileRow) {
            const existingProfile = await Profile.findOne({});
            const profilePayload = stripSystemFields(profileRow);
            if (existingProfile) {
                Object.assign(existingProfile, profilePayload);
                await existingProfile.save();
            } else {
                await Profile.create(profilePayload);
            }
        }

        for (const row of skills) {
            const payloadRow = stripSystemFields(row);
            if (row && row._id) {
                const existing = await Skill.findById(row._id);
                if (existing) {
                    Object.assign(existing, payloadRow);
                    await existing.save();
                    continue;
                }
            }
            await Skill.create(payloadRow);
        }

        for (const row of projects) {
            const payloadRow = stripSystemFields(row);
            const existing = row && row.id
                ? await Project.findOne({ id: row.id })
                : (row && row._id ? await Project.findById(row._id) : null);

            if (existing) {
                Object.assign(existing, payloadRow);
                await existing.save();
            } else {
                await Project.create(payloadRow);
            }
        }

        for (const row of blogs) {
            const payloadRow = stripSystemFields(row);
            const existing = row && row.slug
                ? await Blog.findOne({ slug: row.slug })
                : (row && row._id ? await Blog.findById(row._id) : null);

            if (existing) {
                Object.assign(existing, payloadRow);
                await existing.save();
            } else {
                await Blog.create(payloadRow);
            }
        }

        for (const row of testimonials) {
            const payloadRow = stripSystemFields(row);
            if (row && row._id) {
                const existing = await Testimonial.findById(row._id);
                if (existing) {
                    Object.assign(existing, payloadRow);
                    await existing.save();
                    continue;
                }
            }
            await Testimonial.create(payloadRow);
        }

        for (const row of education) {
            const payloadRow = stripSystemFields(row);
            if (row && row._id) {
                const existing = await Education.findById(row._id);
                if (existing) {
                    Object.assign(existing, payloadRow);
                    await existing.save();
                    continue;
                }
            }
            await Education.create(payloadRow);
        }

        for (const row of experience) {
            const payloadRow = stripSystemFields(row);
            if (row && row._id) {
                const existing = await Experience.findById(row._id);
                if (existing) {
                    Object.assign(existing, payloadRow);
                    await existing.save();
                    continue;
                }
            }
            await Experience.create(payloadRow);
        }

        res.json({ message: 'Safe restore completed', summary });
    } catch (err) {
        console.error('Restore CMS backup error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
