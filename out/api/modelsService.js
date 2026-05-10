"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModelsService = void 0;
const debounce_1 = require("../util/debounce");
class ModelsService {
    client;
    logger;
    cache;
    inFlight;
    debouncedRefresh;
    constructor(client, logger) {
        this.client = client;
        this.logger = logger;
        this.debouncedRefresh = (0, debounce_1.debounce)(() => {
            this.refreshModels().catch((error) => {
                this.logger.error('Failed to refresh models', error);
            });
        }, 2000);
    }
    async getModels() {
        if (this.cache) {
            return this.cache;
        }
        if (!this.inFlight) {
            this.inFlight = this.client.listModels().finally(() => {
                this.inFlight = undefined;
            });
        }
        this.cache = await this.inFlight;
        return this.cache;
    }
    async refreshModels() {
        this.logger.info('Refreshing Vultr models list');
        this.cache = await this.client.listModels();
    }
    requestRefresh() {
        this.debouncedRefresh();
    }
    async getPreferredModels() {
        const response = await this.getModels();
        const preferredPrefixes = [
            'moonshotai/Kimi',
            'DeepSeek',
            'deepseek',
            'GLM',
            'glm',
            'Nemotron',
            'nemotron',
        ];
        return response.data
            .slice()
            .sort((a, b) => a.id.localeCompare(b.id))
            .sort((a, b) => {
            const aPreferred = preferredPrefixes.some((p) => a.id.toLowerCase().startsWith(p.toLowerCase()));
            const bPreferred = preferredPrefixes.some((p) => b.id.toLowerCase().startsWith(p.toLowerCase()));
            if (aPreferred === bPreferred) {
                return 0;
            }
            return aPreferred ? -1 : 1;
        });
    }
}
exports.ModelsService = ModelsService;
//# sourceMappingURL=modelsService.js.map