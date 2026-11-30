import type { CompanionPluginContext } from '../../src/companionPlugin';
import { ModularCompanionRenderer } from './modularRenderer';
import type { ModularCompanionConfig } from './types';

export * from './types';
export * from './arms';
export * from './actions';
export * from './modularRenderer';

/**
 * Convenience entry factory for external KuroCat 2D companion plugins.
 * Automatically resolves and Blob-loads every relative asset path declared in `config.appearance.sprites`.
 */
export async function createModularCompanion(
  ctx: CompanionPluginContext,
  config: ModularCompanionConfig,
): Promise<ModularCompanionRenderer> {
  const entries = Object.entries(config.appearance.sprites).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim().length > 0,
  );

  const resolvedSprites: Record<string, string> = {};
  await Promise.all(
    entries.map(async ([key, relPath]) => {
      try {
        resolvedSprites[key] = await ctx.loadAssetBlobUrl(relPath);
      } catch (err) {
        console.warn(`[CompanionKit] Optional sprite '${key}' (${relPath}) failed to load:`, err);
      }
    }),
  );

  return new ModularCompanionRenderer(config, resolvedSprites);
}
