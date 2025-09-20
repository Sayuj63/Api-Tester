const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB URI - replace YOUR_PASSWORD with your actual password
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Sayuj:Sayuj63cluster0.9evdmw3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const DB_NAME = 'student_job_platform';

let db;
let client;

console.log('🚀 Starting CampusGigs Server...');

// ========== MIDDLEWARE (CORS FIX) ==========
// Allow all origins for development
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    credentials: false
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('.'));

// Request logging with manual CORS headers
app.use((req, res, next) => {
    console.log(`📡 ${req.method} ${req.url} - ${new Date().toISOString()}`);
    
    // Manual CORS headers as backup
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// ========== DATABASE CONNECTION ==========
async function connectDB() {
    try {
        console.log('🔄 Connecting to MongoDB...');
        client = new MongoClient(MONGODB_URI);
        await client.connect();
        db = client.db(DB_NAME);
        console.log('✅ Connected to MongoDB Atlas');
        
        // Verify collections
        const collections = await db.listCollections().toArray();
        console.log('📊 Available collections:', collections.map(c => c.name));
        
        return true;
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        return false;
    }
}

// ========== ROUTES ==========

// Root route
app.get('/', (req, res) => {
    res.json({ 
        message: 'CampusGigs API Server',
        status: 'OK',
        timestamp: new Date().toISOString(),
        endpoints: {
            health: 'GET /api/health',
            users: {
                create: 'POST /api/users',
                get: 'GET /api/users/:uid',
                update: 'PUT /api/users/:uid',
                delete: 'DELETE /api/users/:uid'
            },
            jobs: 'GET /api/jobs',
            categories: 'GET /api/categories'
        }
    });
});

// Root API endpoint
app.get('/api', (req, res) => {
    console.log('📡 Root API endpoint accessed');
    res.json({ 
        message: 'CampusGigs API Server',
        status: 'OK',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
            health: 'GET /api/health',
            users: {
                create: 'POST /api/users',
                get: 'GET /api/users/:uid',
                getAll: 'GET /api/users',
                update: 'PUT /api/users/:uid',
                delete: 'DELETE /api/users/:uid',
                applications: 'GET /api/users/:uid/applications',
                jobs: 'GET /api/users/:uid/jobs'
            },
            jobs: {
                create: 'POST /api/jobs',
                getAll: 'GET /api/jobs',
                get: 'GET /api/jobs/:id',
                update: 'PUT /api/jobs/:id',
                delete: 'DELETE /api/jobs/:id',
                applications: 'GET /api/jobs/:id/applications'
            },
            applications: {
                create: 'POST /api/applications',
                get: 'GET /api/applications/:id',
                update: 'PUT /api/applications/:id',
                delete: 'DELETE /api/applications/:id'
            },
            categories: 'GET /api/categories',
            stats: 'GET /api/stats'
        }
    });
});

// Health check
app.get('/api/health', (req, res) => {
    console.log('❤️  Health check requested');
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        database: db ? 'connected' : 'disconnected',
        server: 'running',
        cors: 'enabled'
    });
});

// ========== USER CRUD ENDPOINTS ==========

// CREATE USER
app.post('/api/users', async (req, res) => {
    try {
        console.log('👤 CREATE USER - Email:', req.body.email);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const userData = {
            ...req.body,
            updatedAt: new Date()
        };
        
        // Validate required fields
        const requiredFields = ['firebaseUid', 'email', 'userType'];
        const missingFields = requiredFields.filter(field => !userData[field]);
        
        if (missingFields.length > 0) {
            return res.status(400).json({ 
                error: `Missing required fields: ${missingFields.join(', ')}`,
                received: Object.keys(userData)
            });
        }
        
        // Upsert user
        const result = await db.collection('users').updateOne(
            { firebaseUid: userData.firebaseUid },
            { 
                $set: userData,
                $setOnInsert: { 
                    createdAt: new Date(),
                    isActive: true,
                    ratings: {
                        averageRating: 0,
                        totalReviews: 0,
                        reviews: []
                    }
                }
            },
            { upsert: true }
        );
        
        // Get the created/updated user
        const user = await db.collection('users').findOne({ 
            firebaseUid: userData.firebaseUid 
        });
        
        console.log(`✅ User ${result.upsertedId ? 'created' : 'updated'} successfully`);
        
        res.status(result.upsertedId ? 201 : 200).json({
            success: true,
            action: result.upsertedId ? 'created' : 'updated',
            user: user,
            _id: user._id
        });
        
    } catch (error) {
        console.error('❌ Error in CREATE USER:', error);
        res.status(500).json({ 
            error: 'Failed to create/update user profile',
            details: error.message 
        });
    }
});

// GET USER
app.get('/api/users/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        console.log('👤 GET USER - UID:', uid);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const user = await db.collection('users').findOne({ 
            firebaseUid: uid 
        });
        
        if (!user) {
            console.log('❌ User not found:', uid);
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Remove sensitive data
        const publicUser = { ...user };
        delete publicUser.firebaseUid;
        
        console.log('✅ User found:', user.email);
        res.json(publicUser);
        
    } catch (error) {
        console.error('❌ Error in GET USER:', error);
        res.status(500).json({ 
            error: 'Failed to fetch user profile',
            details: error.message 
        });
    }
});

// GET ALL USERS
app.get('/api/users', async (req, res) => {
    try {
        const { userType, page = 1, limit = 20 } = req.query;
        console.log('👥 GET ALL USERS - Type:', userType);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        let query = { isActive: true };
        if (userType) query.userType = userType;
        
        const users = await db.collection('users')
            .find(query, { projection: { firebaseUid: 0 } }) // Hide sensitive data
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .toArray();
            
        const total = await db.collection('users').countDocuments(query);
        
        console.log(`✅ Retrieved ${users.length} users (total: ${total})`);
        
        res.json({
            users,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('❌ Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// UPDATE USER
app.put('/api/users/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        console.log('✏️  UPDATE USER - UID:', uid);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const updateData = {
            ...req.body,
            updatedAt: new Date()
        };
        
        // Remove protected fields
        delete updateData._id;
        delete updateData.firebaseUid;
        delete updateData.createdAt;
        delete updateData.isActive;
        
        const result = await db.collection('users').updateOne(
            { firebaseUid: uid },
            { $set: updateData }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const updatedUser = await db.collection('users').findOne(
            { firebaseUid: uid },
            { projection: { firebaseUid: 0 } }
        );
        
        console.log('✅ User updated successfully');
        res.json({
            success: true,
            action: 'updated',
            user: updatedUser
        });
        
    } catch (error) {
        console.error('❌ Error in UPDATE USER:', error);
        res.status(500).json({ 
            error: 'Failed to update user profile',
            details: error.message 
        });
    }
});

// DELETE USER (soft delete)
app.delete('/api/users/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        console.log('🗑️  DELETE USER - UID:', uid);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const result = await db.collection('users').updateOne(
            { firebaseUid: uid },
            { 
                $set: { 
                    isActive: false,
                    deactivatedAt: new Date(),
                    updatedAt: new Date()
                }
            }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        console.log('✅ User deactivated successfully');
        res.json({ 
            success: true,
            action: 'deactivated',
            message: 'User account deactivated successfully', 
            uid: uid 
        });
        
    } catch (error) {
        console.error('❌ Error in DELETE USER:', error);
        res.status(500).json({ 
            error: 'Failed to delete user',
            details: error.message 
        });
    }
});

// ========== JOBS CRUD ENDPOINTS ==========

// CREATE JOB
app.post('/api/jobs', async (req, res) => {
    try {
        console.log('💼 CREATE JOB - Title:', req.body.title);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const jobData = {
            ...req.body,
            employerId: req.body.employerId || 'demo-employer',
            applicationsCount: 0,
            viewsCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            isActive: true
        };
        
        const result = await db.collection('job_postings').insertOne(jobData);
        
        // Update category job count
        if (jobData.category) {
            await db.collection('categories').updateOne(
                { name: jobData.category },
                { $inc: { jobCount: 1 } }
            );
        }
        
        const createdJob = await db.collection('job_postings').findOne({ 
            _id: result.insertedId 
        });
        
        console.log('✅ Job created successfully');
        res.status(201).json({
            success: true,
            action: 'created',
            job: createdJob,
            _id: result.insertedId
        });
    } catch (error) {
        console.error('❌ Error creating job:', error);
        res.status(500).json({ error: 'Failed to create job posting' });
    }
});

// GET ALL JOBS
app.get('/api/jobs', async (req, res) => {
    try {
        console.log('💼 GET JOBS requested');
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const { 
            search, 
            category, 
            workModel, 
            hours, 
            pay, 
            page = 1, 
            limit = 12,
            employerId 
        } = req.query;
        
        let query = { isActive: true, status: 'open' };
        
        // Apply filters
        if (category) query.category = category;
        if (workModel) query.workModel = workModel;
        if (employerId) query.employerId = employerId;
        
        // Hours filter
        if (hours) {
            switch(hours) {
                case '<5':
                    query['duration.estimatedHours'] = { $regex: /less than 5|<5|1-4|2-4|3-5/i };
                    break;
                case '5-10':
                    query['duration.estimatedHours'] = { $regex: /5-10|6-10|8-12/i };
                    break;
                case '11-15':
                    query['duration.estimatedHours'] = { $regex: /11-15|10-15|12-15/i };
                    break;
                case '16+':
                    query['duration.estimatedHours'] = { $regex: /16|20|15-20|20\+/i };
                    break;
            }
        }
        
        // Pay filter
        if (pay) {
            const [min, max] = pay.split('-').map(p => parseInt(p.replace('+', '999')));
            if (max) {
                query['compensation.amount'] = { $gte: min, $lte: max };
            } else {
                query['compensation.amount'] = { $gte: min };
            }
        }
        
        let jobs;
        let total;
        
        if (search) {
            // Simple text search
            jobs = await db.collection('job_postings')
                .find({
                    ...query,
                    $or: [
                        { title: { $regex: search, $options: 'i' } },
                        { description: { $regex: search, $options: 'i' } },
                        { 'requirements.skills': { $in: [new RegExp(search, 'i')] } }
                    ]
                })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(parseInt(limit))
                .toArray();
                
            total = await db.collection('job_postings').countDocuments({
                ...query,
                $or: [
                    { title: { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } },
                    { 'requirements.skills': { $in: [new RegExp(search, 'i')] } }
                ]
            });
        } else {
            jobs = await db.collection('job_postings')
                .find(query)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(parseInt(limit))
                .toArray();
                
            total = await db.collection('job_postings').countDocuments(query);
        }
        
        console.log(`✅ Retrieved ${jobs.length} jobs (total: ${total})`);
        
        res.json({
            jobs,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / limit),
            hasMore: parseInt(page) * parseInt(limit) < total
        });
        
    } catch (error) {
        console.error('❌ Error fetching jobs:', error);
        res.status(500).json({ error: 'Failed to fetch jobs' });
    }
});

// GET SINGLE JOB
app.get('/api/jobs/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log('💼 GET SINGLE JOB - ID:', id);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid job ID format' });
        }
        
        const job = await db.collection('job_postings').findOne({ 
            _id: new ObjectId(id) 
        });
        
        if (!job) {
            return res.status(404).json({ error: 'Job not found' });
        }
        
        console.log('✅ Single job retrieved:', job.title);
        res.json(job);
        
    } catch (error) {
        console.error('❌ Error getting single job:', error);
        res.status(500).json({ error: 'Failed to get job' });
    }
});

// UPDATE JOB
app.put('/api/jobs/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log('✏️  UPDATE JOB - ID:', id);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid job ID format' });
        }
        
        const updateData = {
            ...req.body,
            updatedAt: new Date()
        };
        
        // Remove protected fields
        delete updateData._id;
        delete updateData.createdAt;
        
        const result = await db.collection('job_postings').updateOne(
            { _id: new ObjectId(id) },
            { $set: updateData }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Job not found' });
        }
        
        const updatedJob = await db.collection('job_postings').findOne({ 
            _id: new ObjectId(id) 
        });
        
        console.log('✅ Job updated successfully');
        res.json({
            success: true,
            action: 'updated',
            job: updatedJob
        });
        
    } catch (error) {
        console.error('❌ Error updating job:', error);
        res.status(500).json({ error: 'Failed to update job' });
    }
});

// DELETE JOB
app.delete('/api/jobs/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log('🗑️  DELETE JOB - ID:', id);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid job ID format' });
        }
        
        const result = await db.collection('job_postings').updateOne(
            { _id: new ObjectId(id) },
            { 
                $set: { 
                    isActive: false,
                    status: 'closed',
                    deletedAt: new Date(),
                    updatedAt: new Date()
                }
            }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Job not found' });
        }
        
        console.log('✅ Job deleted successfully');
        res.json({ 
            success: true,
            action: 'deleted',
            message: 'Job posting deleted successfully', 
            id: id 
        });
        
    } catch (error) {
        console.error('❌ Error deleting job:', error);
        res.status(500).json({ error: 'Failed to delete job' });
    }
});

// ========== APPLICATIONS CRUD ENDPOINTS ==========

// CREATE APPLICATION
app.post('/api/applications', async (req, res) => {
    try {
        console.log('📝 CREATE APPLICATION for job:', req.body.jobId);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const applicationData = {
            ...req.body,
            studentId: req.body.studentId || 'demo-student',
            status: 'applied',
            timeline: {
                applied: new Date()
            },
            createdAt: new Date(),
            updatedAt: new Date()
        };
        
        const result = await db.collection('applications').insertOne(applicationData);
        
        // Increment application count on job posting
        if (applicationData.jobId && ObjectId.isValid(applicationData.jobId)) {
            await db.collection('job_postings').updateOne(
                { _id: new ObjectId(applicationData.jobId) },
                { $inc: { applicationsCount: 1 } }
            );
        }
        
        const createdApplication = await db.collection('applications').findOne({ 
            _id: result.insertedId 
        });
        
        console.log('✅ Application created successfully');
        res.status(201).json({
            success: true,
            action: 'created',
            application: createdApplication,
            _id: result.insertedId
        });
    } catch (error) {
        console.error('❌ Error creating application:', error);
        res.status(500).json({ error: 'Failed to submit application' });
    }
});

// GET USER APPLICATIONS
app.get('/api/users/:uid/applications', async (req, res) => {
    try {
        const { uid } = req.params;
        console.log('📝 GET USER APPLICATIONS - UID:', uid);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const applications = await db.collection('applications')
            .find({ studentId: uid })
            .sort({ createdAt: -1 })
            .toArray();
            
        console.log(`✅ Retrieved ${applications.length} applications for user ${uid}`);
        res.json(applications);
    } catch (error) {
        console.error('❌ Error fetching user applications:', error);
        res.status(500).json({ error: 'Failed to fetch applications' });
    }
});

// UPDATE APPLICATION
app.put('/api/applications/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log('📝 UPDATE APPLICATION - ID:', id);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid application ID format' });
        }
        
        const updateData = {
            ...req.body,
            updatedAt: new Date()
        };
        
        const result = await db.collection('applications').updateOne(
            { _id: new ObjectId(id) },
            { $set: updateData }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }
        
        const updatedApplication = await db.collection('applications').findOne({
            _id: new ObjectId(id)
        });
        
        console.log('✅ Application updated successfully');
        res.json({
            success: true,
            action: 'updated',
            application: updatedApplication
        });
    } catch (error) {
        console.error('❌ Error updating application:', error);
        res.status(500).json({ error: 'Failed to update application' });
    }
});

// DELETE APPLICATION
app.delete('/api/applications/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log('🗑️  DELETE APPLICATION - ID:', id);
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid application ID format' });
        }
        
        const result = await db.collection('applications').updateOne(
            { _id: new ObjectId(id) },
            { 
                $set: { 
                    status: 'withdrawn',
                    withdrawnAt: new Date(),
                    updatedAt: new Date()
                }
            }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }
        
        console.log('✅ Application withdrawn successfully');
        res.json({ 
            success: true,
            action: 'withdrawn',
            message: 'Application withdrawn successfully' 
        });
    } catch (error) {
        console.error('❌ Error withdrawing application:', error);
        res.status(500).json({ error: 'Failed to withdraw application' });
    }
});

// ========== OTHER ENDPOINTS ==========

// Get categories
app.get('/api/categories', async (req, res) => {
    try {
        console.log('📂 GET CATEGORIES requested');
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const categories = await db.collection('categories')
            .find({ isActive: true })
            .sort({ jobCount: -1 })
            .toArray();
            
        console.log(`✅ Retrieved ${categories.length} categories`);
        res.json(categories);
    } catch (error) {
        console.error('❌ Error fetching categories:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Get platform stats
app.get('/api/stats', async (req, res) => {
    try {
        console.log('📊 GET STATS requested');
        
        if (!db) {
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const [totalJobs, totalApplications, activeUsers] = await Promise.all([
            db.collection('job_postings').countDocuments({ isActive: true, status: 'open' }),
            db.collection('applications').countDocuments(),
            db.collection('users').countDocuments({ isActive: true })
        ]);
        
        res.json({
            totalJobs,
            totalApplications,
            activeUsers,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// ========== ERROR HANDLING ==========

// 404 handler - MUST BE LAST
app.use('*', (req, res) => {
    console.log('❌ 404 - Endpoint not found:', req.method, req.originalUrl);
    res.status(404).json({ 
        error: 'Endpoint not found',
        method: req.method,
        url: req.originalUrl,
        availableEndpoints: [
            'GET /',
            'GET /api',
            'GET /api/health',
            'POST /api/users',
            'GET /api/users/:uid',
            'GET /api/users',
            'PUT /api/users/:uid',
            'DELETE /api/users/:uid',
            'GET /api/users/:uid/applications',
            'POST /api/jobs',
            'GET /api/jobs',
            'GET /api/jobs/:id',
            'PUT /api/jobs/:id',
            'DELETE /api/jobs/:id',
            'POST /api/applications',
            'PUT /api/applications/:id',
            'DELETE /api/applications/:id',
            'GET /api/categories',
            'GET /api/stats'
        ]
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('💥 Unhandled error:', error);
    res.status(500).json({ 
        error: 'Internal server error',
        details: error.message 
    });
});

// ========== START SERVER ==========
async function startServer() {
    try {
        // Connect to database
        const dbConnected = await connectDB();
        
        if (!dbConnected) {
            console.log('⚠️  Starting server without database (some features may not work)');
        }
        
        // Start server
        app.listen(PORT, '0.0.0.0', () => {
            console.log('');
            console.log('🎉 CampusGigs Server Started Successfully!');
            console.log(`🚀 Server: http://localhost:${PORT}`);
            console.log(`📡 API Root: http://localhost:${PORT}/api`);
            console.log(`❤️  Health: http://localhost:${PORT}/api/health`);
            console.log(`👤 Users: http://localhost:${PORT}/api/users`);
            console.log(`💼 Jobs: http://localhost:${PORT}/api/jobs`);
            console.log('');
            console.log('🔧 CORS Configuration:');
            console.log('  ✅ Origin: * (All origins allowed)');
            console.log('  ✅ Methods: GET, POST, PUT, DELETE, OPTIONS');
            console.log('  ✅ Headers: Content-Type, Authorization, Accept');
            console.log('');
            console.log('📋 Complete CRUD Endpoints Available:');
            console.log('  👤 USERS:');
            console.log('    POST   /api/users - Create user');
            console.log('    GET    /api/users/:uid - Get user');
            console.log('    GET    /api/users - Get all users');
            console.log('    PUT    /api/users/:uid - Update user');
            console.log('    DELETE /api/users/:uid - Delete user');
            console.log('  💼 JOBS:');
            console.log('    POST   /api/jobs - Create job');
            console.log('    GET    /api/jobs - Get all jobs');
            console.log('    GET    /api/jobs/:id - Get single job');
            console.log('    PUT    /api/jobs/:id - Update job');
            console.log('    DELETE /api/jobs/:id - Delete job');
            console.log('  📝 APPLICATIONS:');
            console.log('    POST   /api/applications - Create application');
            console.log('    GET    /api/users/:uid/applications - Get user applications');
            console.log('    PUT    /api/applications/:id - Update application');
            console.log('    DELETE /api/applications/:id - Delete application');
            console.log('');
            console.log('✅ Ready to accept requests with CORS enabled!');
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    if (client) {
        await client.close();
        console.log('📚 MongoDB connection closed');
    }
    process.exit(0);
});

// Start the server
startServer();
