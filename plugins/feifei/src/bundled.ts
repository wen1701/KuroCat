import idleUrl from '../assets/feifei_idle.png';
import blinkUrl from '../assets/feifei_blink.png';
import shyUrl from '../assets/feifei_shy.png';
import happyUrl from '../assets/feifei_happy.png';
import planeUrl from '../assets/feifei_plane.png';
import { FeiFeiRenderer } from './feifeiRenderer';
import { bundledWardrobeAssetResolver } from './wardrobeAssets';

export function createBundledFeiFeiRenderer(): FeiFeiRenderer {
  return new FeiFeiRenderer(
    {
      idle: idleUrl,
      blink: blinkUrl,
      shy: shyUrl,
      happy: happyUrl,
      plane: planeUrl,
    },
    undefined,
    bundledWardrobeAssetResolver,
  );
}

export * from './feifeiRenderer';
export * from './wardrobeAssets';
