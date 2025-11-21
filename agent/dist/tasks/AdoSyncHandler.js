"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdoSyncHandler = void 0;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
/**
 * Handler for Azure DevOps sync tasks
 * Fetches work items from ADO and sends them to backend for persistence
 */
class AdoSyncHandler {
    async execute(task, context) {
        logger_1.logger.info('Starting ADO sync', { taskId: task.id });
        // Get ADO configuration
        const adoConfig = this.getAdoConfig(context);
        if (!adoConfig.organization || !adoConfig.project || !adoConfig.patToken) {
            throw new Error('ADO configuration is incomplete. Set ADO_ORGANIZATION, ADO_PROJECT, and ADO_PAT_TOKEN');
        }
        // Type assertion after validation
        const validatedConfig = adoConfig;
        try {
            // 1. Fetch work items from ADO
            const workItems = await this.fetchWorkItems(validatedConfig);
            logger_1.logger.info(`Fetched ${workItems.length} work items from ADO`);
            // 2. Transform to candidate format
            const candidates = this.transformWorkItems(workItems);
            logger_1.logger.info(`Transformed ${candidates.length} candidates`);
            // 3. Send to backend for persistence
            const result = await this.sendCandidatesToBackend(context, candidates, task.payload.sync_run_id);
            logger_1.logger.info('ADO sync completed', result);
            return {
                fetched: workItems.length,
                imported: result.imported,
                updated: result.updated,
                skipped: result.skipped,
                success: true,
            };
        }
        catch (error) {
            logger_1.logger.error('ADO sync failed', { error: error.message });
            throw error;
        }
    }
    /**
     * Get ADO configuration from context
     * Prioritizes workspace config (from backend) over agent config (from .env)
     */
    getAdoConfig(context) {
        // Prefer workspace config from backend (supports admin portal changes)
        if (context.workspaceConfig) {
            return {
                organization: context.workspaceConfig.ado_organization,
                project: context.workspaceConfig.ado_project,
                patToken: context.workspaceConfig.ado_pat_token,
            };
        }
        // Fallback to agent config from .env (for backward compatibility)
        return {
            organization: context.config.adoOrganization,
            project: context.config.adoProject,
            patToken: context.config.adoPatToken,
        };
    }
    /**
     * Fetch work items from Azure DevOps using WIQL
     */
    async fetchWorkItems(config) {
        const baseUrl = `https://dev.azure.com/${config.organization}/${config.project}/_apis`;
        // Create Basic auth header
        const authHeader = 'Basic ' + Buffer.from(`:${config.patToken}`).toString('base64');
        // Step 1: Execute WIQL query to get work item IDs
        // For incremental sync, could add: AND [System.ChangedDate] > @lastSyncDate
        const wiqlQuery = {
            query: `
        SELECT [System.Id], [System.ChangedDate]
        FROM WorkItems
        WHERE [System.WorkItemType] IN ('User Story', 'Task', 'Bug', 'Product Backlog Item')
          AND [System.State] NOT IN ('Done', 'Closed', 'Removed')
        ORDER BY [System.ChangedDate] DESC
      `,
        };
        const wiqlResponse = await axios_1.default.post(`${baseUrl}/wit/wiql?api-version=7.0`, wiqlQuery, {
            headers: {
                'Authorization': authHeader,
                'Content-Type': 'application/json',
            },
        });
        const workItemRefs = wiqlResponse.data.workItems || [];
        if (workItemRefs.length === 0) {
            return [];
        }
        // Step 2: Fetch work item details in batches (ADO API limit is 200)
        const ids = workItemRefs.map((ref) => ref.id);
        const batchSize = 200;
        const allWorkItems = [];
        for (let i = 0; i < ids.length; i += batchSize) {
            const batchIds = ids.slice(i, i + batchSize);
            const idsParam = batchIds.join(',');
            // MINIMAL SYNC: Only fetch metadata fields, not content
            // Title, Description, AcceptanceCriteria will be fetched on-demand by web app
            const fieldsParam = [
                'System.Id',
                'System.WorkItemType',
                'System.State',
                'System.AssignedTo',
                'System.IterationPath',
                'System.AreaPath',
                'System.Tags',
                'System.ChangedDate', // For tracking changes
                'System.CreatedDate', // For tracking creation
            ].join(',');
            const detailsResponse = await axios_1.default.get(`${baseUrl}/wit/workitems?ids=${idsParam}&fields=${fieldsParam}&api-version=7.0`, {
                headers: {
                    'Authorization': authHeader,
                },
            });
            allWorkItems.push(...(detailsResponse.data.value || []));
        }
        return allWorkItems;
    }
    /**
     * Transform ADO work items to candidate format (metadata only)
     * Content fields (title, description, acceptance_criteria) are NOT sent
     * They will be fetched on-demand by the web app
     */
    transformWorkItems(workItems) {
        return workItems.map(item => ({
            ado_work_item_id: item.id.toString(),
            ado_changed_date: item.fields['System.ChangedDate'],
            ado_created_date: item.fields['System.CreatedDate'],
            context: {
                workItemType: item.fields['System.WorkItemType'],
                state: item.fields['System.State'],
                assignedTo: item.fields['System.AssignedTo']?.displayName,
                iterationPath: item.fields['System.IterationPath'],
                areaPath: item.fields['System.AreaPath'],
                tags: item.fields['System.Tags'],
            },
        }));
    }
    /**
     * Strip HTML tags from ADO field values
     */
    stripHtml(html) {
        if (!html)
            return '';
        return html
            .replace(/<[^>]*>/g, '') // Remove HTML tags
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\s+/g, ' ') // Collapse whitespace
            .trim();
    }
    /**
     * Send candidates to backend for persistence
     */
    async sendCandidatesToBackend(context, candidates, syncRunId) {
        // This would call a backend API endpoint
        // For now, we'll use a placeholder
        const apiUrl = context.config.apiUrl;
        const response = await axios_1.default.post(`${apiUrl}/api/agent/candidates/upsert`, {
            candidates,
            sync_run_id: syncRunId,
        }, {
            headers: {
                'Authorization': `Bearer ${context.config.apiKey}`,
                'Content-Type': 'application/json',
            },
        });
        return response.data;
    }
}
exports.AdoSyncHandler = AdoSyncHandler;
//# sourceMappingURL=AdoSyncHandler.js.map