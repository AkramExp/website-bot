// utils/logger.js

const winston = require('winston');

const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    transports: [
        // Write all logs to console
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            ),
        }),

        // Write errors to error.log
        new winston.transports.File({
            filename: 'logs/error.log',
            level: 'error',
        }),

        // Write all logs to combined.log
        new winston.transports.File({
            filename: 'logs/combined.log',
        }),
    ],
});

module.exports = logger;