const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('../config/db');
const Project = require('../models/Project');

async function run() {
    try {
        await connectDB();

        const statusResult = await Project.updateMany(
            { status: { $exists: false } },
            { $set: { status: 'published' } }
        );

        const featuredResult = await Project.updateMany(
            { featured: { $exists: false } },
            { $set: { featured: false } }
        );

        console.log('Project status migration complete');
        console.log('Status updated:', statusResult.modifiedCount || 0);
        console.log('Featured updated:', featuredResult.modifiedCount || 0);
        process.exit(0);
    } catch (err) {
        console.error('Project migration error', err);
        process.exit(1);
    }
}

run();
