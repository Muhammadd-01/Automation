const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Admin = require('./models/Admin');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const importData = async () => {
    try {
        await Admin.deleteMany();

        const admin = {
            email: 'nexovatedigital.co@gmail.com',
            password: 'password123',
            name: 'Nexovate Digital',
            role: 'superadmin',
            phone: '+1234567890',
            image: ''
        };

        await Admin.create(admin);

        console.log('Admin Imported for Nexovate Digital!');
        console.log('Email: nexovatedigital.co@gmail.com');
        console.log('Password: password123');
        process.exit();
    } catch (error) {
        console.error(`${error}`);
        process.exit(1);
    }
};

importData();
