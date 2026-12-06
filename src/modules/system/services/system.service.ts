import { siteConfig } from "@/config/site";
import { type SystemInfo } from "../types/system.types";

/**
 * Returns non-sensitive runtime metadata about the application.
 */
export function getSystemInfo(): SystemInfo {
  return {
    name: siteConfig.name,
    version: siteConfig.version,
    environment: process.env.NODE_ENV ?? "development",
  };
}
