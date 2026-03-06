const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pmsdb';

const baseFields = {
    name: String,
    email: { type: String, unique: true },
    password: { type: String, required: true },
    role: String,
    isVerified: { type: Boolean, default: true }
};

const adminSchema = new mongoose.Schema(baseFields, { timestamps: true });
const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);

async function seedAdmin() {
    try {
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        const adminEmail = 'pmsadmin@banasthali.in';
        const adminPassword = 'AdminPms@0911';

        // Hash password
        const hashedPassword = await bcrypt.hash(adminPassword, 10);

        const existingAdmin = await Admin.findOne({ email: adminEmail });
        if (existingAdmin) {
            console.log('Admin already exists, updating password...');
            existingAdmin.password = hashedPassword;
            existingAdmin.name = 'PMS Admin';
            await existingAdmin.save();
            console.log('Admin updated successfully');
        } else {
            console.log('Creating new admin...');
            const newAdmin = new Admin({
                name: 'PMS Admin',
                email: adminEmail,
                password: hashedPassword,
                role: 'admin',
                isVerified: true
            });
            await newAdmin.save();
            console.log('Admin created successfully');
        }

        // Optional: Delete any other admins if we want ONLY this one
        // await Admin.deleteMany({ email: { $ne: adminEmail } });

    } catch (err) {
        console.error('Seed error:', err);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

seedAdmin();
