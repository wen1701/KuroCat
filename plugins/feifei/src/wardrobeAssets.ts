/**
 * Static bundled URL map for FeiFei Wardrobe assets (used by web playground & Wardrobe Studio).
 * Desktop plugin (`src/index.ts`) resolves the same filenames lazily via `ctx.loadAssetBlobUrl`.
 */
import baseHeadUrl from '../assets/wardrobe/base_head@2x.png';
import faceBlinkUrl from '../assets/wardrobe/face_blink@2x.png';
import faceShyUrl from '../assets/wardrobe/face_shy@2x.png';
import faceHappyUrl from '../assets/wardrobe/face_happy@2x.png';

import outfitPinkLaceUrl from '../assets/wardrobe/outfit_pink-lace@2x.png';
import outfitSailorNavyUrl from '../assets/wardrobe/outfit_sailor-navy@2x.png';
import outfitMintHoodieUrl from '../assets/wardrobe/outfit_mint-hoodie@2x.png';
import outfitSunflowerOverallsUrl from '../assets/wardrobe/outfit_sunflower-overalls@2x.png';
import outfitBerryCardiganUrl from '../assets/wardrobe/outfit_berry-cardigan@2x.png';
import outfitForestFairyUrl from '../assets/wardrobe/outfit_forest-fairy@2x.png';
import outfitMermaidUrl from '../assets/wardrobe/outfit_mermaid@2x.png';

import hairFeifeiUrl from '../assets/wardrobe/hair_feifei@2x.png';
import hairBobUrl from '../assets/wardrobe/hair_bob@2x.png';
import hairTwintailsUrl from '../assets/wardrobe/hair_twintails@2x.png';
import hairLongStraightUrl from '../assets/wardrobe/hair_long-straight@2x.png';
import hairLongStraightBackUrl from '../assets/wardrobe/hair_long-straight_back@2x.png';
import hairPonytailUrl from '../assets/wardrobe/hair_ponytail@2x.png';
import hairPonytailBackUrl from '../assets/wardrobe/hair_ponytail_back@2x.png';
import hairMermaidUrl from '../assets/wardrobe/hair_mermaid@2x.png';
import hairMermaidBackUrl from '../assets/wardrobe/hair_mermaid_back@2x.png';

import accVeilBowUrl from '../assets/wardrobe/acc_veil_bow@2x.png';
import accVeilBowBackUrl from '../assets/wardrobe/acc_veil_bow_back@2x.png';
import accBowUrl from '../assets/wardrobe/acc_bow@2x.png';
import accBeretUrl from '../assets/wardrobe/acc_beret@2x.png';
import accCatEarsUrl from '../assets/wardrobe/acc_cat_ears@2x.png';
import accCrownUrl from '../assets/wardrobe/acc_crown@2x.png';
import accMermaidTiaraUrl from '../assets/wardrobe/acc_mermaid_tiara@2x.png';
import accPlaneClipUrl from '../assets/wardrobe/acc_plane_clip@2x.png';
import accHeadbandUrl from '../assets/wardrobe/acc_headband@2x.png';
import accStarClipUrl from '../assets/wardrobe/acc_star_clip@2x.png';
import accFlowerClipUrl from '../assets/wardrobe/acc_flower_clip@2x.png';
import accStrawberryClipUrl from '../assets/wardrobe/acc_strawberry_clip@2x.png';

import accCharmButterflyUrl from '../assets/wardrobe/acc_charm_butterfly@2x.png';
import accCharmBubblesUrl from '../assets/wardrobe/acc_charm_bubbles@2x.png';
import accCharmSparklesUrl from '../assets/wardrobe/acc_charm_sparkles@2x.png';
import accCharmPetalsUrl from '../assets/wardrobe/acc_charm_petals@2x.png';

import type { WardrobeAssetResolver } from './wardrobe';

export const BUNDLED_WARDROBE_ASSET_URLS: Readonly<Record<string, string>> = {
  'base_head@2x.png': baseHeadUrl,
  'face_blink@2x.png': faceBlinkUrl,
  'face_shy@2x.png': faceShyUrl,
  'face_happy@2x.png': faceHappyUrl,

  'outfit_pink-lace@2x.png': outfitPinkLaceUrl,
  'outfit_sailor-navy@2x.png': outfitSailorNavyUrl,
  'outfit_mint-hoodie@2x.png': outfitMintHoodieUrl,
  'outfit_sunflower-overalls@2x.png': outfitSunflowerOverallsUrl,
  'outfit_berry-cardigan@2x.png': outfitBerryCardiganUrl,
  'outfit_forest-fairy@2x.png': outfitForestFairyUrl,
  'outfit_mermaid@2x.png': outfitMermaidUrl,

  'hair_feifei@2x.png': hairFeifeiUrl,
  'hair_bob@2x.png': hairBobUrl,
  'hair_twintails@2x.png': hairTwintailsUrl,
  'hair_long-straight@2x.png': hairLongStraightUrl,
  'hair_long-straight_back@2x.png': hairLongStraightBackUrl,
  'hair_ponytail@2x.png': hairPonytailUrl,
  'hair_ponytail_back@2x.png': hairPonytailBackUrl,
  'hair_mermaid@2x.png': hairMermaidUrl,
  'hair_mermaid_back@2x.png': hairMermaidBackUrl,

  'acc_veil_bow@2x.png': accVeilBowUrl,
  'acc_veil_bow_back@2x.png': accVeilBowBackUrl,
  'acc_bow@2x.png': accBowUrl,
  'acc_beret@2x.png': accBeretUrl,
  'acc_cat_ears@2x.png': accCatEarsUrl,
  'acc_crown@2x.png': accCrownUrl,
  'acc_mermaid_tiara@2x.png': accMermaidTiaraUrl,
  'acc_plane_clip@2x.png': accPlaneClipUrl,
  'acc_headband@2x.png': accHeadbandUrl,
  'acc_star_clip@2x.png': accStarClipUrl,
  'acc_flower_clip@2x.png': accFlowerClipUrl,
  'acc_strawberry_clip@2x.png': accStrawberryClipUrl,

  'acc_charm_butterfly@2x.png': accCharmButterflyUrl,
  'acc_charm_bubbles@2x.png': accCharmBubblesUrl,
  'acc_charm_sparkles@2x.png': accCharmSparklesUrl,
  'acc_charm_petals@2x.png': accCharmPetalsUrl,
};

export const bundledWardrobeAssetResolver: WardrobeAssetResolver = (filename: string) =>
  BUNDLED_WARDROBE_ASSET_URLS[filename] ?? '';
