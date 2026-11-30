import type { CompanionPluginContext, CompanionRenderer } from '../../../src/companionPlugin';
import { FeiFeiRenderer } from './feifeiRenderer';

export async function createCompanion(ctx: CompanionPluginContext): Promise<CompanionRenderer> {
  const [idle, blink, shy, happy, plane] = await Promise.all([
    ctx.loadAssetBlobUrl('assets/feifei_idle.png'),
    ctx.loadAssetBlobUrl('assets/feifei_blink.png'),
    ctx.loadAssetBlobUrl('assets/feifei_shy.png'),
    ctx.loadAssetBlobUrl('assets/feifei_happy.png'),
    ctx.loadAssetBlobUrl('assets/feifei_plane.png'),
  ]);
  return new FeiFeiRenderer({ idle, blink, shy, happy, plane });
}

export default createCompanion;
