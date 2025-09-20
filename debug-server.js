const express = require('express');
const { MongoClient } = require('mongodb');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Your MongoDB URI - make sure password is correct
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Sayuj:YOUR_PASSWORD_HERE@cluster0.9evdmw3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

console.log('🚀 Starting CampusGigs Server...');
console.log('📍 Port:', PORT);
console.log('🔗 MongoDB URI:', MONGODB_URI.replace(/:([^@]+)@/, ':****@')); // Hide password

let db;
let client;

// Basic middleware
app.use(express.json());

// Simple health check route
app.get('/api/health', (req, res) => {
    console.log('❤️  Health check requested');
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        database: db ? 'connected' : 'disconnected',
        message: 'Server is running!'
    });
});

// Test MongoDB connection
async function connectDB() {
    try {
        console.log('🔄 Connecting to MongoDB...');
        
        client = new MongoClient(MONGODB_URI);
        await client.connect();
        db = client.db('student_job_platform');
        
        console.log('✅ Connected to MongoDB Atlas successfully!');
        
        // Test database operations
        const collections = await db.listCollections().toArray();
        console.log('📊 Available collections:', collections.map(c => c.name));
        
        return true;
    } catch (error) {
        console.error('❌ MongoDB Connection Error:');
        console.error('Error message:', error.message);
        console.error('Error code:', error.code);
        
        if (error.message.includes('authentication failed')) {
            console.log('🔑 AUTHENTICATION ISSUE:');
            console.log('1. Go to MongoDB Atlas Dashboard');
            console.log('2. Database Access → Edit your user');
            console.log('3. Reset password or verify current password');
            console.log('4. Update MONGODB_URI in your .env file');
        }
        
        if (error.message.includes('network') || error.message.includes('timeout')) {
            console.log('🌐 NETWORK ISSUE:');
            console.log('1. Go to MongoDB Atlas Dashboard');
            console.log('2. Network Access → Add IP Address');
            console.log('3. Add 0.0.0.0/0 (allow all IPs for development)');
        }
        
        return false;
    }
}

// Start server
async function startServer() {
    try {
        console.log('🏁 Attempting to start server...');
        
        // Try to connect to MongoDB first
        const dbConnected = await connectDB();
        
        if (!dbConnected) {
            console.log('⚠️  Starting server without database connection');
        }
        
        // Start the server
        const server = app.listen(PORT, () => {
            console.log('');
            console.log('🎉 Server Started Successfully!');
            console.log(`📡 Server running on: http://localhost:${PORT}`);
            console.log(`❤️  Health check: http://localhost:${PORT}/api/health`);
            console.log('');
            console.log('✅ Ready to accept requests!');
        });
        
        // Handle server errors
        server.on('error', (error) => {
            console.error('❌ Server Error:', error);
            if (error.code === 'EADDRINUSE') {
                console.log(`Port ${PORT} is already in use. Try a different port or kill the process.`);
            }
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Handle process termination
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    if (client) {
        await client.close();
        console.log('📚 MongoDB connection closed');
    }
    process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('💥 Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Start the server
startServer();
