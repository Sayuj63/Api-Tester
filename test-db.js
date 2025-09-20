const { MongoClient } = require('mongodb');
require('dotenv').config();

// Your connection string with actual password
const MONGODB_URI = 'mongodb+srv://Sayuj:Sayuj63@cluster0.9evdmw3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

async function testConnection() {
    let client;
    try {
        console.log('🔄 Connecting to MongoDB Atlas...');
        
        client = new MongoClient(MONGODB_URI);
        await client.connect();
        
        console.log('✅ Connected successfully!');
        
        // Create database and test collection
        const db = client.db('student_job_platform');
        
        // Insert a test document
        const testCollection = db.collection('test');
        const result = await testCollection.insertOne({
            message: 'Hello from CampusGigs!',
            timestamp: new Date(),
            test: true
        });
        
        console.log('✅ Test document inserted:', result.insertedId);
        
        // List databases to confirm
        const databases = await client.db().admin().listDatabases();
        console.log('📊 Available databases:');
        databases.databases.forEach(db => {
            console.log(`   - ${db.name}`);
        });
        
        // List collections in our database
        const collections = await db.listCollections().toArray();
        console.log('📂 Collections in student_job_platform:');
        collections.forEach(collection => {
            console.log(`   - ${collection.name}`);
        });
        
    } catch (error) {
        console.error('❌ Connection failed:', error.message);
        
        if (error.message.includes('authentication failed')) {
            console.log('🔑 Authentication Error - Check your password!');
            console.log('1. Go to MongoDB Atlas Dashboard');
            console.log('2. Database Access → Edit User → Reset Password');
            console.log('3. Update your .env file with new password');
        }
        
        if (error.message.includes('network')) {
            console.log('🌐 Network Error - Check your IP whitelist!');
            console.log('1. Go to MongoDB Atlas Dashboard');
            console.log('2. Network Access → Add IP Address → 0.0.0.0/0 (for development)');
        }
        
    } finally {
        if (client) {
            await client.close();
            console.log('🔒 Connection closed');
        }
    }
}

testConnection();
