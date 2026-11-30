import type { CompanionPluginContext, CompanionRenderer } from '../../../src/companionPlugin';
import { createModularCompanion } from '../../kit';
import { createTemplateActions, TEMPLATE_MOOD_TIERS } from './actions';
import { TEMPLATE_APPEARANCE } from './appearance';

export async function createCompanion(ctx: CompanionPluginContext): Promise<CompanionRenderer> {
  return createModularCompanion(ctx, {
    appearance: TEMPLATE_APPEARANCE,
    moodTiers: TEMPLATE_MOOD_TIERS,
    actions: createTemplateActions(),
    defaultIdleLabel: '摸鱼陪伴中 🌟',
    privacyLabel: '乖乖捂眼中 🙈',
    happyLabel: '开心贴贴 💛',
  });
}

export default createCompanion;
