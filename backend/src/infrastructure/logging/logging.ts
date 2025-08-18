import winston from 'winston';
import { createLogger, format, transports } from 'winston';
import ecsFormat from '@elastic/ecs-winston-format'

const logFormat = format.combine(
    format.timestamp(),
    format.errors({ stack: true}),
    format.json()
);

const logger = createLogger({
    level: 'info',
    format: logFormat,
    // format: ecsFormat({ convertReqRes: true }),
    transports: [
        new transports.Console({
            format: format.combine(
                format.colorize(),
                format.simple()
            )
        }),
        new transports.File({
            filename: 'logs/error.log',
            level: 'error'
        }),
        // new transports.File({
        //     filename: 'logs/combined.log'
        // }),
        new winston.transports.File({
            filename: 'logs/log.json',
            level: 'info'
        }),
        new winston.transports.Console(),
    ]
});

export default logger;
