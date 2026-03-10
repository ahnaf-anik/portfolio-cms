const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('../config/db');
const Blog = require('../models/Blog');

async function run() {
    try {
        await connectDB();

        const statusResult = await Blog.updateMany(
            { status: { $exists: false } },
            { $set: { status: 'published' } }
        );

        const coverResult = await Blog.updateMany(
            { coverImage: { $exists: false } },
            { $set: { coverImage: '' } }
        );

        console.log('Blog migration complete');
        console.log('Status updated:', statusResult.modifiedCount || 0);
        console.log('Cover image updated:', coverResult.modifiedCount || 0);
        process.exit(0);
    } catch (err) {
        console.error('Blog migration error', err);
        process.exit(1);
    }
}

run();
