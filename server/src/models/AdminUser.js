// models/AdminUser.js

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminUserSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },

    password_hash: {
        type: String,
        required: true,
    },

    name: {
        type: String,
        required: true,
        trim: true,
    },

    role: {
        type: String,
        enum: ['super_admin', 'reviewer', 'viewer'],
        default: 'reviewer',
    },

    permissions: [{
        type: String,
        enum: [
            'approve_knowledge',
            'delete_knowledge',
            'view_analytics',
            'manage_admins',
            'review_suggestions',
        ],
    }],

    is_active: {
        type: Boolean,
        default: true,
    },

    last_login_at: Date,

}, {
    timestamps: true,
});

// Hash password before saving
adminUserSchema.pre('save', async function (next) {
    if (!this.isModified('password_hash')) {
        return next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password_hash = await bcrypt.hash(this.password_hash, salt);
    next();
});

// Method to check password
adminUserSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password_hash);
};

// Don't return password in JSON
adminUserSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password_hash;
    return obj;
};

module.exports = mongoose.model('AdminUser', adminUserSchema);