const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('../config/db');
const Admin = require('../models/Admin');
const Profile = require('../models/Profile');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Education = require('../models/Education');
const Experience = require('../models/Experience');

const seedData = {
    profile: {
        name: "Ahnaf Mujahid Anik",
        headline: "Computer Science Graduate | Aspiring Software Engineer",
        tagline: "Building modern, scalable, and beautifully designed web solutions alongside robust machine learning pipelines.",
        bio: "I am a recent computer science graduate who is passionate about building scalable, production-ready software solutions. I specialize in both web development and machine learning, striving to create systems that are responsive, accessible, and data-driven. From crafting seamless front-end interfaces to designing predictive ML pipelines, I thoroughly enjoy the complete lifecycle of software engineering. I am always eager to learn modern tools and frameworks to deliver the best user experiences.",
        location: "Dhaka, Bangladesh",
        email: "ahnafmujahidanik777@gmail.com",
        phone: "01318035058",
        linkedin: "https://www.linkedin.com/in/ahnaf-mujahid-anik-6b9a17298",
        github: "https://github.com/ahnaf-anik",
        facebook: "https://www.facebook.com/share/1ArwBTDMff/",
        cvUrl: "assets/cv.pdf",
        profileImage: "" // optional path to profile image
    },
    skills: [
        {
            category: "Languages",
            icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>`,
            tags: ["Java", "Python", "C", "C++", "JavaScript", "TypeScript"]
        },
        {
            category: "Web Development",
            icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20M2 12l2 8h16l2-8M2 12L4 4h16l2 8"></path></svg>`,
            tags: ["HTML", "CSS", "Vanilla JS", "Node.js", "Express", "React", "Tailwind CSS"]
        },
        {
            category: "Machine Learning & Data",
            icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>`,
            tags: ["Scikit-learn", "Pandas", "NumPy", "Matplotlib", "Seaborn", "SHAP", "Model Training"]
        },
        {
            category: "Tools & Platforms",
            icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>`,
            tags: ["Git", "GitHub", "VS Code", "Figma", "Jupyter", "Linux"]
        }
    ],
    projects: [
        {
            id: "perinatal-pipeline",
            title: "Perinatal Mental Health Pipeline",
            subtitle: "Mental Health Stage Prediction using ML models and SHAP explainability",
            tags: ["Python/ML"],
            coverImage: "projects/perinatal_pipeline.png",
            category: "Python",
            repoUrl: "https://github.com/ahnaf-anik/perinatal-mental-health-pipeline",
            results: {
                enabled: true,
                title: "Model Results & Visualizations",
                directory: "results/"
            }
        },
        {
            id: "maternal-dashboard",
            title: "Maternal Health Data Analytics Dashboard",
            subtitle: "Interactive analytics dashboard for maternal mental health insights and reporting",
            tags: ["Web"],
            coverImage: "projects/maternal_dashboard.png",
            category: "Web",
            repoUrl: "",
            results: { enabled: false, title: "", directory: "" }
        },
        {
            id: "future-project",
            title: "CarePath: Maternal Support Assistant",
            subtitle: "A future project for guidance, risk screening, and resource recommendations",
            tags: ["Others/AI"],
            coverImage: "projects/carepath_assistant.png",
            category: "TBD",
            repoUrl: "",
            results: { enabled: false, title: "", directory: "" }
        }
    ],
    education: [
        {
            institution: "Dhaka International University",
            degree: "BSc in CSE",
            period: "2021–2026"
        },
        {
            institution: "Joypurhat Government College",
            degree: "HSC",
            period: "2018–2020"
        },
        {
            institution: "Tilakpur High School",
            degree: "SSC",
            period: "2016–2018"
        }
    ],
    experience: [
        {
            title: "Open to Opportunities",
            company: "Searching for junior developer or internship roles",
            period: "Present",
            description: "Actively applying for internships and entry-level positions in Web Development and Software Engineering where I can leverage my skills in a professional environment."
        }
    ]
};

const seed = async () => {
    try {
        await connectDB();
        console.log('Connected to DB, seeding...');

        // clear existing
        await Admin.deleteMany({});
        await Profile.deleteMany({});
        await Skill.deleteMany({});
        await Project.deleteMany({});
        await Education.deleteMany({});
        await Experience.deleteMany({});
        
        // create admin only when explicit env credentials are provided
        const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
        const adminPassword = String(process.env.ADMIN_PASSWORD || '');
        if (adminEmail && adminPassword) {
            const hashed = await bcrypt.hash(adminPassword, 10);
            await Admin.create({ email: adminEmail, password: hashed });
            console.log('Admin user created from environment:', adminEmail);
        } else {
            console.log('Skipping admin seed: ADMIN_EMAIL or ADMIN_PASSWORD is missing.');
        }

        // profile
        await Profile.create(seedData.profile);
        console.log('Profile seeded');

        // skills
        await Skill.insertMany(seedData.skills);
        console.log('Skills seeded');

        // projects
        await Project.insertMany(seedData.projects);
        console.log('Projects seeded');

        // education
        await Education.insertMany(seedData.education);
        console.log('Education seeded');

        // experience
        await Experience.insertMany(seedData.experience);
        console.log('Experience seeded');

        console.log('Seeding complete');
        process.exit(0);
    } catch (err) {
        console.error('Seeding error', err);
        process.exit(1);
    }
};

seed();

