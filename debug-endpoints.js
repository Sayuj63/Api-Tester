const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB URI
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Sayuj:YOUR_PASSWORD@cluster0.9evdmw3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const DB_NAME = 'student_job_platform';

let db;
let client;

console.log('🔍 DEBUGGING SERVER ENDPOINTS');
console.log('================================');

// Middleware
app.use(cors());
app.use(express.json());

// Debug middleware to log all requests
app.use((req, res, next) => {
    console.log(`📡 ${req.method} ${req.url} - ${new Date().toISOString()}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('📦 Request body:', JSON.stringify(req.body, null, 2));
    }
    next();
});

// MongoDB connection
async function connectDB() {
    try {
        console.log('🔄 Connecting to MongoDB...');
        client = new MongoClient(MONGODB_URI);
        await client.connect();
        db = client.db(DB_NAME);
        console.log('✅ Connected to MongoDB Atlas');
        
        const collections = await db.listCollections().toArray();
        console.log('📊 Available collections:', collections.map(c => c.name));
        
        return true;
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        return false;
    }
}

// Root route
app.get('/', (req, res) => {
    console.log('🏠 Root endpoint accessed');
    res.json({ 
        message: 'Debug Server Running',
        endpoints: [
            'GET /',
            'GET /api/health',
            'POST /api/users',
            'GET /api/users/:uid',
            'PUT /api/users/:uid',
            'DELETE /api/users/:uid',
            'GET /api/debug/routes'
        ]
    });
});

// Health check
app.get('/api/health', (req, res) => {
    console.log('❤️  Health check accessed');
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        database: db ? 'connected' : 'disconnected'
    });
});

// Debug route to show all registered routes
app.get('/api/debug/routes', (req, res) => {
    console.log('🔧 Debug routes accessed');
    const routes = [];
    
    app._router.stack.forEach((middleware) => {
        if (middleware.route) {
            // Regular route
            const methods = Object.keys(middleware.route.methods);
            routes.push(`${methods[0].toUpperCase()} ${middleware.route.path}`);
        } else if (middleware.name === 'router') {
            // Router middleware
            middleware.handle.stack.forEach((handler) => {
                if (handler.route) {
                    const methods = Object.keys(handler.route.methods);
                    routes.push(`${methods[0].toUpperCase()} ${handler.route.path}`);
                }
            });
        }
    });
    
    res.json({ registeredRoutes: routes });
});

// ========== USER CRUD ENDPOINTS ==========

// CREATE USER
app.post('/api/users', async (req, res) => {
    try {
        console.log('👤 CREATE USER endpoint accessed');
        console.log('Request body:', req.body);
        
        if (!db) {
            console.log('❌ Database not connected');
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const userData = {
            ...req.body,
            updatedAt: new Date()
        };
        
        // Validate required fields
        if (!userData.firebaseUid || !userData.email || !userData.userType) {
            console.log('❌ Missing required fields');
            return res.status(400).json({ 
                error: 'Missing required fields: firebaseUid, email, userType',
                received: Object.keys(userData)
            });
        }
        
        console.log('📝 Creating user with data:', userData);
        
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
        
        const user = await db.collection('users').findOne({ 
            firebaseUid: userData.firebaseUid 
        });
        
        console.log('✅ User created/updated successfully:', user._id);
        res.json({
            success: true,
            message: result.upsertedId ? 'User created' : 'User updated',
            user: user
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
        console.log('👤 GET USER endpoint accessed for UID:', uid);
        
        if (!db) {
            console.log('❌ Database not connected');
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const user = await db.collection('users').findOne({ 
            firebaseUid: uid 
        });
        
        if (!user) {
            console.log('❌ User not found:', uid);
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Don't expose sensitive Firebase UID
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

// UPDATE USER
app.put('/api/users/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        console.log('✏️  UPDATE USER endpoint accessed for UID:', uid);
        console.log('Update data:', req.body);
        
        if (!db) {
            console.log('❌ Database not connected');
            return res.status(500).json({ error: 'Database not connected' });
        }
        
        const updateData = {
            ...req.body,
            updatedAt: new Date()
        };
        
        // Remove sensitive fields
        delete updateData._id;
        delete updateData.firebaseUid;
        delete updateData.createdAt;
        delete updateData.isActive;
        
        const result = await db.collection('users').updateOne(
            { firebaseUid: uid },
            { $set: updateData }
        );
        
        if (result.matchedCount === 0) {
            console.log('❌ User not found for update:', uid);
            return res.status(404).json({ error: 'User not found' });
        }
        
        const updatedUser = await db.collection('users').findOne(
            { firebaseUid: uid },
            { projection: { firebaseUid: 0 } }
        );
        
        console.log('✅ User updated successfully');
        res.json(updatedUser);
        
    } catch (error) {
        console.error('❌ Error in UPDATE USER:', error);
        res.status(500).json({ 
            error: 'Failed to update user profile',
            details: error.message 
        });
    }
});

// DELETE USER
app.delete('/api/users/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        console.log('🗑️  DELETE USER endpoint accessed for UID:', uid);
        
        if (!db) {
            console.log('❌ Database not connected');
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
            console.log('❌ User not found for deletion:', uid);
            return res.status(404).json({ error: 'User not found' });
        }
        
        console.log('✅ User deactivated successfully');
        res.json({ 
            success: true,
            message: 'User deactivated successfully', 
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

// Catch all 404 handler
app.use('*', (req, res) => {
    console.log('❌ 404 - Route not found:', req.method, req.originalUrl);
    res.status(404).json({ 
        error: 'Endpoint not found',
        method: req.method,
        url: req.originalUrl,
        availableEndpoints: [
            'GET /',
            'GET /api/health',
            'POST /api/users',
            'GET /api/users/:uid',
            'PUT /api/users/:uid',
            'DELETE /api/users/:uid'
        ]
    });
});

// Start server
async function startServer() {
    await connectDB();
    
    app.listen(PORT, () => {
        console.log('');
        console.log('🎉 DEBUG SERVER STARTED!');
        console.log(`🚀 Server running on: http://localhost:${PORT}`);
        console.log(`🔧 Debug routes: http://localhost:${PORT}/api/debug/routes`);
        console.log('');
        console.log('📋 Available endpoints:');
        console.log('  GET  / - Root');
        console.log('  GET  /api/health - Health check');
        console.log('  POST /api/users - Create user');
        console.log('  GET  /api/users/:uid - Get user');
        console.log('  PUT  /api/users/:uid - Update user');
        console.log('  DELETE /api/users/:uid - Delete user');
        console.log('');
        console.log('🧪 Test with:');
        console.log('curl -X POST http://localhost:3000/api/users -H "Content-Type: application/json" -d \'{"firebaseUid":"test","email":"test@test.com","displayName":"Test","userType":"student"}\'');
    });
}

startServer();
