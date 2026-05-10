import { VultrClient } from './vultrClient';
import { Logger } from '../logging';
import { ModelsResponse, VultrModel } from './types';
import { debounce } from '../util/debounce';

export class ModelsService {
  private cache: ModelsResponse | undefined;
  private inFlight: Promise<ModelsResponse> | undefined;
  private readonly debouncedRefresh: () => void;

  constructor(
    private readonly client: VultrClient,
    private readonly logger: Logger,
  ) {
    this.debouncedRefresh = debounce(() => {
      this.refreshModels().catch((error) => {
        this.logger.error('Failed to refresh models', error);
      });
    }, 2000);
  }

  async getModels(): Promise<ModelsResponse> {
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

  async refreshModels(): Promise<void> {
    this.logger.info('Refreshing Vultr models list');
    this.cache = await this.client.listModels();
  }

  requestRefresh(): void {
    this.debouncedRefresh();
  }

  async getPreferredModels(): Promise<VultrModel[]> {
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
        const aPreferred = preferredPrefixes.some((p) =>
          a.id.toLowerCase().startsWith(p.toLowerCase()),
        );
        const bPreferred = preferredPrefixes.some((p) =>
          b.id.toLowerCase().startsWith(p.toLowerCase()),
        );
        if (aPreferred === bPreferred) {
          return 0;
        }
        return aPreferred ? -1 : 1;
      });
  }
}