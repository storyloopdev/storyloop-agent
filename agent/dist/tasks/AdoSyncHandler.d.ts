import type { TaskHandler, TaskContext } from '../runtime/TaskExecutor';
import type { AgentTask } from '../api/BackendApiClient';
/**
 * Handler for Azure DevOps sync tasks
 * Fetches work items from ADO and sends them to backend for persistence
 */
export declare class AdoSyncHandler implements TaskHandler {
    execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>>;
    /**
     * Get ADO configuration from context
     * Prioritizes workspace config (from backend) over agent config (from .env)
     */
    private getAdoConfig;
    /**
     * Fetch work items from Azure DevOps using WIQL
     */
    private fetchWorkItems;
    /**
     * Transform ADO work items to candidate format (metadata only)
     * Content fields (title, description, acceptance_criteria) are NOT sent
     * They will be fetched on-demand by the web app
     */
    private transformWorkItems;
    /**
     * Strip HTML tags from ADO field values
     */
    private stripHtml;
    /**
     * Send candidates to backend for persistence
     */
    private sendCandidatesToBackend;
}
//# sourceMappingURL=AdoSyncHandler.d.ts.map