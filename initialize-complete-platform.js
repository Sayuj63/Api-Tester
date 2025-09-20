const { MongoClient } = require('mongodb');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Sayuj:Sayuj63@cluster0.9evdmw3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const DB_NAME = 'student_job_platform';

// Survey Data Schema (based on your actual survey responses)
const surveyResponses = [
    {
        name: "Amitabh Morey",
        purpose: "To explore different career paths and develop new skills",
        hours: "11-15 hours",
        skills: ["Software/Web Development", "Data Science/Analytics", "Cybersecurity"],
        workModel: "hybrid",
        priority: "Direct relevance to my field of study or career goals"
    },
    {
        name: "Kanishk Trivedi",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "Less than 5 hours",
        skills: ["Software/Web Development"],
        workModel: "remote",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Shaikh Fayaz Imran",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "Less than 5 hours",
        skills: ["Software/Web Development", "UI/UX Design"],
        workModel: "remote",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Kishan Ojha",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "Less than 5 hours",
        skills: ["Software/Web Development", "UI/UX Design"],
        workModel: "remote",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Disha Rao",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "5-10 hours",
        skills: ["Software/Web Development", "UI/UX Design"],
        workModel: "hybrid",
        priority: "High hourly wage or project-based pay"
    },
    {
        name: "Nivedita Biswas",
        purpose: "To gain professional experience and build my resume",
        hours: "11-15 hours",
        skills: ["Software/Web Development", "Data Science/Analytics", "UI/UX Design"],
        workModel: "hybrid",
        priority: "Opportunities for growth and skill development"
    },
    {
        name: "Om Madan Sawant",
        purpose: "To explore different career paths and develop new skills",
        hours: "5-10 hours",
        skills: ["Software/Web Development", "UI/UX Design"],
        workModel: "hybrid",
        priority: "Opportunities for growth and skill development"
    },
    {
        name: "Sneha Manoj Hande",
        purpose: "To gain professional experience and build my resume",
        hours: "5-10 hours",
        skills: ["Software/Web Development"],
        workModel: "remote",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Aavani",
        purpose: "To build a professional network and make connections in my field",
        hours: "Less than 5 hours",
        skills: ["Cybersecurity"],
        workModel: "remote",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Bankim",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "Less than 5 hours",
        skills: ["Cybersecurity", "UI/UX Design"],
        workModel: "hybrid",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Siddharth Reddy",
        purpose: "To gain professional experience and build my resume",
        hours: "5-10 hours",
        skills: ["UI/UX Design"],
        workModel: "hybrid",
        priority: "Flexibility in scheduling and hours"
    },
    {
        name: "Kavya Khandelwal",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "Less than 5 hours",
        skills: ["Data Science/Analytics"],
        workModel: "no-preference",
        priority: "Opportunities for growth and skill development"
    },
    {
        name: "Shashank Sharma",
        purpose: "To gain professional experience and build my resume",
        hours: "Less than 5 hours",
        skills: ["Cybersecurity", "UI/UX Design"],
        workModel: "remote",
        priority: "High hourly wage or project-based pay"
    },
    {
        name: "Pranay Kadam",
        purpose: "To gain professional experience and build my resume",
        hours: "5-10 hours",
        skills: ["Cybersecurity"],
        workModel: "hybrid",
        priority: "High hourly wage or project-based pay"
    },
    {
        name: "Viketh Hegde",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "Less than 5 hours",
        skills: ["Cybersecurity"],
        workModel: "hybrid",
        priority: "Direct relevance to my field of study or career goals"
    },
    {
        name: "Soham",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "5-10 hours",
        skills: ["Software/Web Development", "UI/UX Design"],
        workModel: "hybrid",
        priority: "High hourly wage or project-based pay"
    },
    {
        name: "Johnson Pillai",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "5-10 hours",
        skills: ["Software/Web Development", "Data Science/Analytics", "Cybersecurity", "UI/UX Design"],
        workModel: "hybrid",
        priority: "Opportunities for growth and skill development"
    },
    {
        name: "Sourabh Yadav",
        purpose: "To earn extra income to cover living expenses or tuition",
        hours: "11-15 hours",
        skills: ["Software/Web Development", "UI/UX Design"],
        workModel: "remote",
        priority: "High hourly wage or project-based pay"
    }
];

async function initializeCompletePlatform() {
    let client;
    try {
        console.log('🚀 Initializing CampusGigs Platform with Survey Data...');
        
        client = new MongoClient(MONGODB_URI);
        await client.connect();
        const db = client.db(DB_NAME);
        
        // Clean up existing data
        console.log('🧹 Cleaning up existing data...');
        const collections = ['test', 'categories', 'job_postings', 'applications', 'users', 'survey_responses'];
        for (const collection of collections) {
            try {
                await db.collection(collection).drop();
            } catch (error) {
                // Collection doesn't exist, ignore
            }
        }
        
        // Create indexes
        console.log('📊 Creating database indexes...');
        await createIndexes(db);
        
        // Insert survey data
        console.log('📋 Inserting survey responses...');
        await insertSurveyData(db);
        
        // Generate insights from survey
        console.log('🔍 Analyzing survey data...');
        const insights = await analyzeSurveyData(db);
        
        // Insert categories based on survey
        console.log('📂 Creating job categories...');
        await insertCategories(db, insights);
        
        // Insert sample jobs based on survey insights
        console.log('💼 Creating sample jobs based on survey...');
        await insertSurveyBasedJobs(db, insights);
        
        // Create sample users from survey respondents
        console.log('👥 Creating sample users...');
        await createSampleUsers(db);
        
        // Create sample applications
        console.log('📝 Creating sample applications...');
        await createSampleApplications(db);
        
        // Verify setup
        console.log('✅ Verifying database setup...');
        await verifySetup(db);
        
        console.log('\n🎉 CampusGigs Platform Ready with Survey Data!');
        console.log('📊 Survey Insights Applied:');
        console.log(`   • ${insights.incomeMotivated}% students need income support`);
        console.log(`   • ${insights.flexibleHours}% prefer flexible hours`);
        console.log(`   • ${insights.hybridModel}% prefer hybrid work model`);
        console.log(`   • ${insights.topSkill} is the most requested skill`);
        console.log('\n🌐 View your data: https://cloud.mongodb.com/');
        console.log('🚀 Start your server: npm run dev');
        
    } catch (error) {
        console.error('❌ Initialization failed:', error);
    } finally {
        if (client) await client.close();
    }
}

async function insertSurveyData(db) {
    // Create survey_responses collection with full survey data
    const surveyWithMetadata = surveyResponses.map((response, index) => ({
        ...response,
        responseId: `survey-${index + 1}`,
        submittedAt: new Date(),
        isActive: true,
        metadata: {
            responseNumber: index + 1,
            totalResponses: surveyResponses.length
        }
    }));
    
    await db.collection('survey_responses').insertMany(surveyWithMetadata);
    console.log(`✅ ${surveyResponses.length} survey responses inserted`);
}

async function analyzeSurveyData(db) {
    const responses = await db.collection('survey_responses').find().toArray();
    
    // Calculate insights
    const totalResponses = responses.length;
    const incomeMotivated = Math.round((responses.filter(r => r.purpose.includes('income')).length / totalResponses) * 100);
    const flexibleHours = Math.round((responses.filter(r => r.hours === 'Less than 5 hours').length / totalResponses) * 100);
    const hybridModel = Math.round((responses.filter(r => r.workModel === 'hybrid').length / totalResponses) * 100);
    const flexibilityPriority = Math.round((responses.filter(r => r.priority.includes('Flexibility')).length / totalResponses) * 100);
    
    // Most popular skills
    const skillCount = {};
    responses.forEach(r => {
        r.skills.forEach(skill => {
            const cleanSkill = skill.replace(/\s*\(.*?\)\s*/g, ''); // Remove descriptions in parentheses
            skillCount[cleanSkill] = (skillCount[cleanSkill] || 0) + 1;
        });
    });
    
    const topSkill = Object.keys(skillCount).reduce((a, b) => skillCount[a] > skillCount[b] ? a : b);
    
    // Work model preferences
    const workModelCount = {};
    responses.forEach(r => {
        workModelCount[r.workModel] = (workModelCount[r.workModel] || 0) + 1;
    });
    
    const insights = {
        totalResponses,
        incomeMotivated,
        flexibleHours,
        hybridModel,
        flexibilityPriority,
        topSkill,
        skillDistribution: skillCount,
        workModelDistribution: workModelCount
    };
    
    // Store insights in database
    await db.collection('platform_insights').insertOne({
        ...insights,
        generatedAt: new Date(),
        version: '1.0'
    });
    
    return insights;
}

async function insertCategories(db, insights) {
    const categories = Object.keys(insights.skillDistribution).map(skill => {
        let icon = 'fas fa-briefcase';
        switch (skill) {
            case 'Software/Web Development': icon = 'fas fa-code'; break;
            case 'UI/UX Design': icon = 'fas fa-paint-brush'; break;
            case 'Data Science/Analytics': icon = 'fas fa-chart-bar'; break;
            case 'Cybersecurity': icon = 'fas fa-shield-alt'; break;
            case 'Content Creation': icon = 'fas fa-pen-fancy'; break;
            case 'Marketing': icon = 'fas fa-bullhorn'; break;
            case 'Research': icon = 'fas fa-microscope'; break;
        }
        
        return {
            name: skill,
            icon: icon,
            jobCount: 0,
            studentInterest: insights.skillDistribution[skill],
            isActive: true,
            createdAt: new Date()
        };
    });
    
    await db.collection('categories').insertMany(categories);
    console.log(`✅ ${categories.length} categories created based on survey skills`);
}

async function insertSurveyBasedJobs(db, insights) {
    const jobs = [
        {
            title: 'Frontend Developer - React.js (Perfect for Beginners)',
            description: `Join our team to build modern web interfaces! Based on our survey, ${insights.incomeMotivated}% of students need income support, and ${insights.flexibleHours}% prefer flexible hours. This position offers exactly that - flexible scheduling with competitive pay for students.`,
            category: 'Software/Web Development',
            employerId: 'employer-techstartup',
            companyName: 'TechStartup Inc.',
            companyType: 'startup',
            workModel: 'hybrid', // Most preferred in survey
            duration: {
                estimatedHours: '5-10 hours/week', // Popular choice in survey
                startDate: new Date('2024-10-01')
            },
            compensation: {
                type: 'hourly',
                amount: 18, // Higher pay as requested in survey
                currency: 'USD'
            },
            requirements: {
                skills: ['React.js', 'JavaScript', 'HTML/CSS'],
                experience: 'beginner',
                education: 'undergraduate'
            },
            benefits: ['Flexible scheduling', 'Skill development', 'Mentorship', 'High hourly wage'],
            status: 'open',
            priority: 'featured',
            tags: ['student-friendly', 'flexible', 'high-pay', 'hybrid'],
            surveyAligned: {
                flexibilityFocused: true,
                incomeSupport: true,
                skillDevelopment: true
            },
            applicationsCount: 0,
            viewsCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true
        },
        {
            title: 'UI/UX Design Assistant - Remote Friendly',
            description: `Perfect for students who want to build their design portfolio while earning! Our survey shows ${insights.hybridModel}% prefer hybrid/remote work. This role offers complete remote flexibility with opportunities for growth and skill development.`,
            category: 'UI/UX Design',
            employerId: 'employer-designstudio',
            companyName: 'Design Studio Pro',
            companyType: 'alumni',
            workModel: 'remote',
            duration: {
                estimatedHours: 'Less than 5 hours/week', // Most requested in survey
                startDate: new Date('2024-10-15')
            },
            compensation: {
                type: 'project-based',
                amount: 200, // Per project
                currency: 'USD'
            },
            requirements: {
                skills: ['Figma', 'Adobe XD', 'User Research'],
                experience: 'beginner',
                education: 'any'
            },
            benefits: ['Complete flexibility', 'Portfolio building', 'Remote work', 'Growth opportunities'],
            status: 'open',
            priority: 'normal',
            tags: ['remote', 'flexible', 'portfolio', 'beginner-friendly'],
            surveyAligned: {
                flexibilityFocused: true,
                remoteWork: true,
                skillDevelopment: true
            },
            applicationsCount: 0,
            viewsCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true
        },
        {
            title: 'Cybersecurity Assistant - High Pay',
            description: `Security role with high hourly wage! Based on student feedback, this position prioritizes high pay and direct career relevance. Perfect for cybersecurity students looking to gain practical experience.`,
            category: 'Cybersecurity',
            employerId: 'employer-secureit',
            companyName: 'SecureIT Solutions',
            companyType: 'startup',
            workModel: 'hybrid',
            duration: {
                estimatedHours: '5-10 hours/week',
                startDate: new Date('2024-11-01')
            },
            compensation: {
                type: 'hourly',
                amount: 22, // High pay as requested
                currency: 'USD'
            },
            requirements: {
                skills: ['Network Security', 'Linux', 'Python'],
                experience: 'beginner',
                education: 'undergraduate'
            },
            benefits: ['High hourly wage', 'Career relevance', 'Industry mentorship', 'Flexible hours'],
            status: 'open',
            priority: 'featured',
            tags: ['high-pay', 'career-relevant', 'security', 'mentorship'],
            surveyAligned: {
                highPay: true,
                careerRelevance: true,
                flexibilityFocused: true
            },
            applicationsCount: 0,
            viewsCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true
        },
        {
            title: 'Data Analytics Intern - Campus Research',
            description: `Work with real research data while building your resume! This campus department role offers direct career relevance and opportunities for growth - two top priorities from our student survey.`,
            category: 'Data Science/Analytics',
            employerId: 'employer-research',
            companyName: 'University Research Department',
            companyType: 'campus-dept',
            workModel: 'hybrid',
            duration: {
                estimatedHours: '11-15 hours/week', // For students wanting more hours
                startDate: new Date('2024-10-20')
            },
            compensation: {
                type: 'hourly',
                amount: 15,
                currency: 'USD'
            },
            requirements: {
                skills: ['Python', 'R', 'Statistics', 'Excel'],
                experience: 'intermediate',
                education: 'undergraduate'
            },
            benefits: ['Resume building', 'Career relevance', 'Research experience', 'Academic networking'],
            status: 'open',
            priority: 'normal',
            tags: ['campus', 'research', 'resume-building', 'career-relevant'],
            surveyAligned: {
                careerRelevance: true,
                skillDevelopment: true,
                resumeBuilding: true
            },
            applicationsCount: 0,
            viewsCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true
        },
        {
            title: 'Micro-Gig: Quick Web Tasks',
            description: `Perfect for students wanting less than 5 hours per week! Based on our survey showing ${insights.flexibleHours}% prefer minimal hours, these are bite-sized tasks you can complete on your schedule.`,
            category: 'Software/Web Development',
            employerId: 'employer-quicktasks',
            companyName: 'QuickTask Solutions',
            companyType: 'startup',
            workModel: 'remote',
            duration: {
                estimatedHours: 'Less than 5 hours/week',
                startDate: new Date('2024-10-01')
            },
            compensation: {
                type: 'project-based',
                amount: 50, // Per task
                currency: 'USD'
            },
            requirements: {
                skills: ['HTML/CSS', 'JavaScript', 'Basic coding'],
                experience: 'beginner',
                education: 'any'
            },
            benefits: ['Maximum flexibility', 'Quick tasks', 'Learn while earning', 'No long commitment'],
            status: 'open',
            priority: 'normal',
            tags: ['micro-gig', 'flexible', 'quick-tasks', 'remote'],
            surveyAligned: {
                flexibilityFocused: true,
                minimalHours: true,
                incomeSupport: true
            },
            applicationsCount: 0,
            viewsCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true
        }
    ];
    
    await db.collection('job_postings').insertMany(jobs);
    
    // Update category job counts
    for (const job of jobs) {
        await db.collection('categories').updateOne(
            { name: job.category },
            { $inc: { jobCount: 1 } }
        );
    }
    
    console.log(`✅ ${jobs.length} survey-aligned jobs created`);
}

async function createSampleUsers(db) {
    // Create sample users based on survey respondents
    const sampleUsers = [
        {
            firebaseUid: 'student-amitabh-123',
            email: 'amitabh.morey@university.edu',
            displayName: 'Amitabh Morey',
            userType: 'student',
            profile: {
                student: {
                    university: 'State University',
                    major: 'Computer Science',
                    graduationYear: 2025,
                    skills: ['Software Development', 'Data Science', 'Cybersecurity'],
                    preferredHours: '11-15 hours',
                    workModel: 'hybrid',
                    hourlyRate: 16,
                    surveyResponse: 'survey-1'
                }
            },
            isActive: true,
            createdAt: new Date()
        },
        {
            firebaseUid: 'student-kanishk-456',
            email: 'kanishk.trivedi@university.edu',
            displayName: 'Kanishk Trivedi',
            userType: 'student',
            profile: {
                student: {
                    university: 'State University',
                    major: 'Information Technology',
                    graduationYear: 2025,
                    skills: ['Software Development', 'Web Development'],
                    preferredHours: 'Less than 5 hours',
                    workModel: 'remote',
                    hourlyRate: 14,
                    surveyResponse: 'survey-2'
                }
            },
            isActive: true,
            createdAt: new Date()
        },
        {
            firebaseUid: 'employer-techstartup',
            email: 'hr@techstartup.com',
            displayName: 'Sarah Johnson',
            userType: 'employer',
            profile: {
                employer: {
                    companyName: 'TechStartup Inc.',
                    companyType: 'startup',
                    industry: 'Technology',
                    description: 'Fast-growing startup focused on web applications',
                    verified: true
                }
            },
            isActive: true,
            createdAt: new Date()
        }
    ];
    
    await db.collection('users').insertMany(sampleUsers);
    console.log(`✅ ${sampleUsers.length} sample users created`);
}

async function createSampleApplications(db) {
    const applications = [
        {
            jobId: null, // Will be updated with actual job ObjectId
            studentId: 'student-amitabh-123',
            employerId: 'employer-techstartup',
            coverLetter: 'I am very interested in this frontend developer position as it aligns with my survey response about seeking career-relevant opportunities with flexible scheduling.',
            proposedRate: 16,
            availability: 'Available 11-15 hours per week as mentioned in my survey response',
            status: 'applied',
            timeline: {
                applied: new Date()
            },
            surveyAligned: true,
            createdAt: new Date()
        }
    ];
    
    // Get job IDs and update applications
    const jobs = await db.collection('job_postings').find().toArray();
    if (jobs.length > 0) {
        applications[0].jobId = jobs[0]._id.toString();
        await db.collection('applications').insertMany(applications);
        
        // Update job application count
        await db.collection('job_postings').updateOne(
            { _id: jobs[0]._id },
            { $inc: { applicationsCount: 1 } }
        );
        
        console.log(`✅ ${applications.length} sample applications created`);
    }
}

async function createIndexes(db) {
    try {
        // Core collection indexes
        await db.collection('users').createIndex({ "firebaseUid": 1 }, { unique: true });
        await db.collection('users').createIndex({ "email": 1 }, { unique: true });
        await db.collection('users').createIndex({ "userType": 1 });

        await db.collection('job_postings').createIndex({ "employerId": 1 });
        await db.collection('job_postings').createIndex({ "category": 1 });
        await db.collection('job_postings').createIndex({ "workModel": 1 });
        await db.collection('job_postings').createIndex({ "status": 1 });
        await db.collection('job_postings').createIndex({ "createdAt": -1 });
        await db.collection('job_postings').createIndex({ 
            "title": "text", 
            "description": "text",
            "tags": "text"
        });

        await db.collection('applications').createIndex({ "jobId": 1 });
        await db.collection('applications').createIndex({ "studentId": 1 });
        await db.collection('applications').createIndex({ "status": 1 });

        // Survey-specific indexes
        await db.collection('survey_responses').createIndex({ "responseId": 1 }, { unique: true });
        await db.collection('survey_responses').createIndex({ "skills": 1 });
        await db.collection('survey_responses').createIndex({ "workModel": 1 });
        await db.collection('survey_responses').createIndex({ "hours": 1 });

        console.log('✅ All database indexes created');
    } catch (error) {
        console.error('Error creating indexes:', error);
    }
}

async function verifySetup(db) {
    const collections = ['survey_responses', 'categories', 'job_postings', 'users', 'applications', 'platform_insights'];
    
    for (const collection of collections) {
        const count = await db.collection(collection).countDocuments();
        console.log(`   📊 ${collection}: ${count} documents`);
    }
}

// Run the initialization
initializeCompletePlatform();
