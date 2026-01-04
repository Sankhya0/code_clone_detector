export class Logger {
    private static instance: Logger;
    private logLevel: number;

    private constructor() {
        this.logLevel = 1; // Default log level
    }

    // Static method to control the access to the singleton instance
    public static getInstance(): Logger {
        if (!Logger.instance) {
            Logger.instance = new Logger();
        }
        return Logger.instance;
    }

    public setLogLevel(level: number) {
        this.logLevel = level;
    }

    private log(message: string, level: number) {
        if (level <= this.logLevel) {
            console.log(message);
        }
    }

    public essential(message: string, ...args: any[]) {
        this.log(message, 1);
    }

    public warn(message: string, ...args: any[]) {
        this.log(message, 2);
    }

    public error(message: string, ...args: any[]) {
        this.log(message, 3);
    }

    public info(message: string, ...args: any[]) {
        this.log(message, 4);
    }

    public debugInfo(message: string, ...args: any[]) {
        this.log(message, 5);
    }
}

// // Example usage:
// const logger = Logger.getInstance();
// logger.setLogLevel(2);

// logger.essential("This is an essential message.");  // Always displayed
// logger.warn("This is a warning message.");          // Displayed if logLevel >= 2
// logger.essential("This is an error message.");          // Displayed if logLevel >= 3
// logger.info("This is an info message.");            // Displayed if logLevel >= 4
// logger.debugInfo("This is a debug message.");       // Displayed if logLevel >= 5

// // Test with different log levels
// logger.setLogLevel(3);
// logger.debugInfo("This debug message should not appear."); // Not displayed
// logger.essential("This error message should appear.");         // Displayed
