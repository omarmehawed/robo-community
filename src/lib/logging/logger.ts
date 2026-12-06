import { type LogLevel } from "@/config/env.schema";
import { redactSensitiveData } from "./redact";

const LOG_LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  fatal: 50,
};

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
}

export interface LogSink {
  write(entry: LogEntry): void;
}

class ConsoleLogSink implements LogSink {
  write(entry: LogEntry): void {
    const isProduction = process.env.NODE_ENV === "production";
    const payload = isProduction
      ? JSON.stringify(entry)
      : `[${entry.timestamp}] ${entry.level.toUpperCase()} ${entry.message}${
          entry.context && Object.keys(entry.context).length > 0
            ? ` ${JSON.stringify(entry.context)}`
            : ""
        }`;

    switch (entry.level) {
      case "debug":
        console.debug(payload);
        break;
      case "info":
        console.info(payload);
        break;
      case "warn":
        console.warn(payload);
        break;
      case "error":
      case "fatal":
        console.error(payload);
        break;
    }
  }
}

export interface LoggerOptions {
  minLevel?: LogLevel;
  baseContext?: Record<string, unknown>;
  sink?: LogSink;
}

function resolveDefaultMinLevel(): LogLevel {
  const configured = process.env.LOG_LEVEL;
  if (
    configured === "debug" ||
    configured === "info" ||
    configured === "warn" ||
    configured === "error" ||
    configured === "fatal"
  ) {
    return configured;
  }
  return process.env.NODE_ENV === "production" ? "info" : "debug";
}

export class Logger {
  private readonly minLevel: LogLevel;
  private readonly baseContext: Record<string, unknown>;
  private readonly sink: LogSink;

  constructor(options: LoggerOptions = {}) {
    this.minLevel = options.minLevel ?? resolveDefaultMinLevel();
    this.baseContext = options.baseContext ?? {};
    this.sink = options.sink ?? new ConsoleLogSink();
  }

  public child(context: Record<string, unknown>): Logger {
    return new Logger({
      minLevel: this.minLevel,
      baseContext: { ...this.baseContext, ...context },
      sink: this.sink,
    });
  }

  public debug(message: string, context?: Record<string, unknown>): void {
    this.log("debug", message, context);
  }

  public info(message: string, context?: Record<string, unknown>): void {
    this.log("info", message, context);
  }

  public warn(message: string, context?: Record<string, unknown>): void {
    this.log("warn", message, context);
  }

  public error(message: string, context?: Record<string, unknown>): void {
    this.log("error", message, context);
  }

  public fatal(message: string, context?: Record<string, unknown>): void {
    this.log("fatal", message, context);
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (LOG_LEVEL_WEIGHT[level] < LOG_LEVEL_WEIGHT[this.minLevel]) {
      return;
    }

    const mergedContext = { ...this.baseContext, ...context };
    const redactedContext =
      Object.keys(mergedContext).length > 0
        ? (redactSensitiveData(mergedContext) as Record<string, unknown>)
        : undefined;

    this.sink.write({
      timestamp: new Date().toISOString(),
      level,
      message: String(redactSensitiveData(message)),
      ...(redactedContext !== undefined ? { context: redactedContext } : {}),
    });
  }
}

export const logger = new Logger();
export type { LogLevel };
