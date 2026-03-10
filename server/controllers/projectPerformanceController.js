const ProjectPerformance = require('../models/ProjectPerformance');

const normalizeIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    const candidate = Array.isArray(forwarded)
        ? forwarded[0]
        : String(forwarded || req.ip || req.socket?.remoteAddress || '').split(',')[0].trim();

    if (!candidate) return '';
    if (candidate === '::1') return '127.0.0.1';
    return candidate.replace(/^::ffff:/, '');
};

const normalizeCountry = (req) => {
    const fromHeader =
        req.headers['cf-ipcountry'] ||
        req.headers['x-vercel-ip-country'] ||
        req.headers['x-country-code'] ||
        req.headers['cloudfront-viewer-country'] ||
        '';

    const raw = String(fromHeader || '').trim();
    return raw && raw !== 'XX' ? raw : 'Unknown';
};

const normalizeText = (value, max = 200) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    return raw.length > max ? raw.slice(0, max) : raw;
};

exports.trackProjectPerformance = async (req, res) => {
    try {
        const projectId = normalizeText(req.body?.projectId, 120);
        const projectTitle = normalizeText(req.body?.projectTitle, 200);
        const eventType = normalizeText(req.body?.eventType, 20).toLowerCase();
        const action = normalizeText(req.body?.action, 80);
        const page = normalizeText(req.body?.page || req.path, 300) || '/';

        if (!projectId) {
            return res.status(400).json({ message: 'projectId is required' });
        }

        if (!['view', 'click'].includes(eventType)) {
            return res.status(400).json({ message: 'eventType must be view or click' });
        }

        await ProjectPerformance.create({
            projectId,
            projectTitle,
            eventType,
            action,
            page,
            ip: normalizeIp(req),
            country: normalizeCountry(req),
            userAgent: normalizeText(req.headers['user-agent'], 500),
            timestamp: new Date()
        });

        res.status(201).json({ ok: true });
    } catch (err) {
        console.error('Track project performance error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getProjectPerformanceSummary = async (req, res) => {
    try {
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

        const [topViewed, topClicked, recentActivity, currentWindow, previousWindow] = await Promise.all([
            ProjectPerformance.aggregate([
                { $match: { eventType: 'view' } },
                { $group: { _id: '$projectId', projectTitle: { $last: '$projectTitle' }, count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 5 }
            ]),
            ProjectPerformance.aggregate([
                { $match: { eventType: 'click' } },
                { $group: { _id: '$projectId', projectTitle: { $last: '$projectTitle' }, count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 5 }
            ]),
            ProjectPerformance.find({})
                .sort({ timestamp: -1 })
                .limit(15)
                .select({ projectId: 1, projectTitle: 1, eventType: 1, action: 1, page: 1, timestamp: 1 }),
            ProjectPerformance.aggregate([
                { $match: { timestamp: { $gte: sevenDaysAgo } } },
                {
                    $group: {
                        _id: '$projectId',
                        projectTitle: { $last: '$projectTitle' },
                        views: { $sum: { $cond: [{ $eq: ['$eventType', 'view'] }, 1, 0] } },
                        clicks: { $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] } },
                        total: { $sum: 1 }
                    }
                }
            ]),
            ProjectPerformance.aggregate([
                { $match: { timestamp: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo } } },
                {
                    $group: {
                        _id: '$projectId',
                        total: { $sum: 1 }
                    }
                }
            ])
        ]);

        const previousMap = previousWindow.reduce((acc, item) => {
            acc[item._id] = item.total || 0;
            return acc;
        }, {});

        const trending = currentWindow
            .map(item => {
                const previousTotal = previousMap[item._id] || 0;
                const currentTotal = item.total || 0;
                return {
                    projectId: item._id,
                    projectTitle: item.projectTitle || item._id,
                    views: item.views || 0,
                    clicks: item.clicks || 0,
                    total: currentTotal,
                    delta: currentTotal - previousTotal
                };
            })
            .sort((a, b) => {
                if (b.delta !== a.delta) return b.delta - a.delta;
                return b.total - a.total;
            })
            .slice(0, 5);

        res.json({
            topViewedProjects: topViewed.map(item => ({ projectId: item._id, projectTitle: item.projectTitle || item._id, views: item.count })),
            topClickedProjects: topClicked.map(item => ({ projectId: item._id, projectTitle: item.projectTitle || item._id, clicks: item.count })),
            trendingProjects: trending,
            recentProjectActivity: recentActivity
        });
    } catch (err) {
        console.error('Get project performance summary error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
