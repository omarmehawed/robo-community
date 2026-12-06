export async function register(): Promise<void> {
  // Validate server environment variables at Node.js runtime startup.
  // Skip during `next build` static analysis so builds don't require runtime DB secrets.
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { validateServerEnv } = await import("@/config/env.server");
    const { logger } = await import("@/lib/logging");

    try {
      validateServerEnv();
      logger.info("Environment configuration validated.");
    } catch (error: unknown) {
      logger.fatal("Startup environment validation failed.", {
        reason: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    }
  }
}
