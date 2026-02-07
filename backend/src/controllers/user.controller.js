import User from '../models/user.model.js';

/**
 * User Controller
 */

// Get user profile
export const getProfile = async (req, res) => {
    try {
        const userId = req.params.id || req.userId;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ error: req.t('user.not_found') });
        }

        // Get user languages
        const languages = await User.getUserLanguages(userId);

        res.json({
            ...user,
            ...languages,
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Update user profile
export const updateProfile = async (req, res) => {
    try {
        const userId = req.userId;
        const updated = await User.updateProfile(userId, req.validatedBody);

        if (!updated) {
            return res.status(404).json({ error: req.t('user.not_found') });
        }

        res.json({
            message: req.t('user.profile_updated'),
            user: updated,
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Update user languages
export const updateLanguages = async (req, res) => {
    try {
        const userId = req.userId;
        const languages = await User.updateLanguages(userId, req.validatedBody);

        res.json({
            message: req.t('user.languages_updated'),
            ...languages,
        });
    } catch (error) {
        console.error('Update languages error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Discover users
export const discoverUsers = async (req, res) => {
    try {
        const { language, country } = req.query;
        const filters = {};

        if (language) filters.language = language;
        if (country) filters.country = country;

        const users = await User.discover(filters, req.userId);

        res.json({ users });
    } catch (error) {
        console.error('Discover users error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Update online status
export const updateStatus = async (req, res) => {
    try {
        const userId = req.userId;
        const { is_online } = req.body;

        const updated = await User.setOnlineStatus(userId, is_online);

        res.json({
            message: req.t('user.status_updated'),
            is_online: updated.is_online,
        });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

export default {
    getProfile,
    updateProfile,
    updateLanguages,
    discoverUsers,
    updateStatus,
};
