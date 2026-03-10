const VisitorCounter = require('../models/VisitorCounter');
const VisitorAnalytics = require('../models/VisitorAnalytics');

const COUNTER_KEY = 'portfolio_total_visits';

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

const normalizePage = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '/';
    return raw.length > 300 ? raw.slice(0, 300) : raw;
};

const normalizeProjectId = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    return raw.length > 120 ? raw.slice(0, 120) : raw;
};

exports.incrementVisitorCount = async (req, res) => {
    try {
        const counter = await VisitorCounter.findOneAndUpdate(
            { key: COUNTER_KEY },
            { $inc: { count: 1 } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        res.json({ count: counter.count });
    } catch (err) {
        console.error('Increment visitor count error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getVisitorCount = async (req, res) => {
    try {
        const counter = await VisitorCounter.findOne({ key: COUNTER_KEY });
        res.json({ count: counter ? counter.count : 0 });
    } catch (err) {
        console.error('Get visitor count error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.trackVisit = async (req, res) => {
    try {
        const page = normalizePage(req.body?.page || req.query?.page || req.path || '/');
        const projectId = normalizeProjectId(req.body?.projectId || req.query?.projectId || '');
        const ip = normalizeIp(req);
        const country = normalizeCountry(req);
        const userAgent = String(req.headers['user-agent'] || '').slice(0, 500);

        await VisitorAnalytics.create({
            ip,
            country,
            page,
            projectId,
            userAgent,
            timestamp: new Date()
        });

        res.status(201).json({ ok: true });
    } catch (err) {
        console.error('Track visit error', err);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getVisitorAnalytics = async (req, res) => {
    try {
        const [
            totalVisits,
            uniqueVisitorsAgg,
            pageViewsAgg,
            topProjectsAgg,
            countryAgg
        ] = await Promise.all([
            VisitorAnalytics.countDocuments({}),
            VisitorAnalytics.aggregate([
                { $group: { _id: '$ip' } },
                { $count: 'count' }
            ]),
            VisitorAnalytics.aggregate([
                { $group: { _id: '$page', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ]),
            VisitorAnalytics.aggregate([
                { $match: { projectId: { $nin: ['', null] } } },
                { $group: { _id: '$projectId', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ]),
            VisitorAnalytics.aggregate([
                { $group: { _id: '$country', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ])
        ]);

        const uniqueVisitors = uniqueVisitorsAgg[0]?.count || 0;
        const pageViews = pageViewsAgg.reduce((sum, item) => sum + (item.count || 0), 0);

        const recentVisits = await VisitorAnalytics.find({})
            .sort({ timestamp: -1 })
            .limit(20)
            .select({ ip: 1, country: 1, page: 1, projectId: 1, timestamp: 1, userAgent: 1 });

        res.json({
            totalVisits,
            uniqueVisitors,
            pageViews,
            topViewedProjects: topProjectsAgg.map(item => ({ projectId: item._id, views: item.count })),
            trafficByCountry: countryAgg.map(item => ({ country: item._id || 'Unknown', views: item.count })),
            pageViewBreakdown: pageViewsAgg.map(item => ({ page: item._id || '/', views: item.count })),
            recentVisits
        });
    } catch (err) {
        console.error('Get visitor analytics error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
