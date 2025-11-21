/**
 * Version Checker - Monitors for agent updates and logs recommendations
 */
import type { AgentConfig } from '../config';
export interface VersionInfo {
    recommended_version: string;
    download_url: string;
    checksum_sha256: string;
    release_notes: string | null;
    is_required: boolean;
    should_update: boolean;
}
export declare class VersionChecker {
    private config;
    private currentVersion;
    private lastCheckVersion;
    constructor(config: AgentConfig);
    /**
     * Check version info from config response and log if update is available
     */
    checkVersion(versionInfo: VersionInfo | null | undefined): void;
    /**
     * Get current agent version
     */
    getCurrentVersion(): string;
    /**
     * Simple semantic version comparison
     * Returns true if `candidate` is newer than `current`
     */
    private isNewerVersion;
}
//# sourceMappingURL=VersionChecker.d.ts.map