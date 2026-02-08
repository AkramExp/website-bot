// scripts/createAdminUser.js

require('dotenv').config();
const mongoose = require('mongoose');
const AdminUser = require('../models/AdminUser');
const bcrypt = require('bcryptjs');

async function createAdminUser() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✓ Connected to MongoDB\n');

        // Check if admin already exists
        const existingAdmin = await AdminUser.findOne({ email: 'admin@example.com' });

        if (existingAdmin) {
            console.log('⚠️  Admin user already exists!');
            console.log(`Email: ${existingAdmin.email}`);
            console.log(`Name: ${existingAdmin.name}`);
            console.log(`Role: ${existingAdmin.role}\n`);

            const readline = require('readline');
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });

            rl.question('Do you want to reset the password? (yes/no): ', async (answer) => {
                if (answer.toLowerCase() === 'yes') {
                    const newPassword = 'admin123'; // Change this!
                    existingAdmin.password_hash = newPassword;
                    await existingAdmin.save();
                    console.log(`\n✅ Password reset to: ${newPassword}`);
                    console.log('⚠️  CHANGE THIS PASSWORD IMMEDIATELY!\n');
                }
                rl.close();
                await mongoose.disconnect();
            });

            return;
        }

        // Create new admin user
        const adminData = {
            email: 'admin@example.com',     // Change this
            password_hash: 'admin123',       // Change this - will be hashed automatically
            name: 'Admin User',
            role: 'super_admin',
            permissions: [
                'approve_knowledge',
                'delete_knowledge',
                'view_analytics',
                'manage_admins',
                'review_suggestions',
            ],
            is_active: true,
        };

        console.log('Creating admin user...\n');
        console.log('Email:', adminData.email);
        console.log('Password:', adminData.password_hash);
        console.log('Role:', adminData.role);
        console.log('Permissions:', adminData.permissions);

        const admin = await AdminUser.create(adminData);

        console.log('\n✅ Admin user created successfully!\n');
        console.log('Login credentials:');
        console.log('─'.repeat(50));
        console.log(`Email:    ${adminData.email}`);
        console.log(`Password: ${adminData.password_hash}`);
        console.log('─'.repeat(50));
        console.log('\n⚠️  IMPORTANT: Change the password after first login!\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('✓ Disconnected from MongoDB');
    }
}

createAdminUser();