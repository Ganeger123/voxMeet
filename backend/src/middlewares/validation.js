import Joi from 'joi';

/**
 * Joi validation middleware factory
 */
export const validate = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errorMessage = error.details.map((detail) => detail.message).join(', ');
            return res.status(400).json({
                error: req.t('error.bad_request'),
                details: errorMessage,
            });
        }

        req.validatedBody = value;
        next();
    };
};

// Validation schemas
export const schemas = {
    // User registration
    register: Joi.object({
        email: Joi.string().email(),
        phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/),
        password: Joi.string().min(8).required(),
        name: Joi.string().min(2).max(100).required(),
        country: Joi.string().max(100),
    }).xor('email', 'phone'), // Must have either email or phone, not both

    // User login
    login: Joi.object({
        email: Joi.string().email(),
        phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/),
        password: Joi.string().required(),
    }).xor('email', 'phone'),

    // Update profile
    updateProfile: Joi.object({
        name: Joi.string().min(2).max(100),
        country: Joi.string().max(100),
        bio: Joi.string().max(500),
        avatar_url: Joi.string().uri(),
    }),

    // Update languages
    updateLanguages: Joi.object({
        languages_spoken: Joi.array().items(
            Joi.object({
                language: Joi.string().required(),
                level: Joi.string().valid('beginner', 'intermediate', 'advanced', 'native').required(),
            })
        ),
        languages_learning: Joi.array().items(
            Joi.object({
                language: Joi.string().required(),
                level: Joi.string().valid('beginner', 'intermediate', 'advanced', 'native').required(),
            })
        ),
    }),

    // Send message
    sendMessage: Joi.object({
        content: Joi.string().min(1).max(5000).required(),
    }),

    // Create event
    createEvent: Joi.object({
        title: Joi.string().min(3).max(200).required(),
        description: Joi.string().max(1000),
        language: Joi.string().required(),
        level: Joi.string().valid('beginner', 'intermediate', 'advanced', 'native').required(),
        scheduled_at: Joi.date().iso().greater('now').required(),
        duration_minutes: Joi.number().integer().min(15).max(180).default(60),
        max_participants: Joi.number().integer().min(2).max(50).default(10),
    }),

    // Update event
    updateEvent: Joi.object({
        title: Joi.string().min(3).max(200),
        description: Joi.string().max(1000),
        level: Joi.string().valid('beginner', 'intermediate', 'advanced', 'native'),
        scheduled_at: Joi.date().iso().greater('now'),
        duration_minutes: Joi.number().integer().min(15).max(180),
        max_participants: Joi.number().integer().min(2).max(50),
    }),
};

export default {
    validate,
    schemas,
};
