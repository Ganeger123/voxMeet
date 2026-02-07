import supabase from '../config/supabase.js';

/**
 * Authentication middleware
 * Validates Supabase JWT tokens and attaches user info to request
 */
export const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                error: req.t('auth.unauthorized'),
            });
        }

        // Validate token with Supabase
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            return res.status(401).json({
                error: req.t('auth.invalid_token'),
            });
        }

        // Attach user to request
        req.user = user;
        req.userId = user.id;

        next();
    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(403).json({
            error: req.t('auth.token_expired'),
        });
    }
};

/**
 * Optional authentication middleware
 * Attaches user if token is valid, but doesn't block if missing
 */
export const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (token) {
            const { data: { user } } = await supabase.auth.getUser(token);
            if (user) {
                req.user = user;
                req.userId = user.id;
            }
        }

        next();
    } catch (error) {
        // Continue without authentication
        next();
    }
};

export default authenticateToken;
