import type { ArmPoseTarget, CompanionOutfitStyle, CompanionRigConfig } from './types';

export interface StyledArmDrawParams {
  sx: number;
  sy: number;
  targetX: number;
  targetY: number;
  side: 'left' | 'right';
  squash?: number;
  maxLen: number;
  bendOverride?: number;
  part?: ArmPoseTarget['part'];
}

/**
 * Draws a stylized curved chibi arm + sleeve + cuff + hand driven purely by `CompanionOutfitStyle`.
 * Shared across any character or outfit without duplicating Canvas path math.
 */
export function drawStyledArm(
  ctx: CanvasRenderingContext2D,
  params: StyledArmDrawParams,
  outfit: CompanionOutfitStyle,
  rig: Pick<CompanionRigConfig, 'armThickness' | 'handScale' | 'armBend'>,
): { cx: number; cy: number; px: number; py: number } {
  const {
    sx,
    sy,
    targetX,
    targetY,
    side,
    squash = 0,
    maxLen,
    bendOverride,
    part = 'full',
  } = params;

  const drawSleeve = part === 'full' || part === 'sleeve' || part === 'sleeve_and_cuff';
  const drawCuff = part === 'full' || part === 'sleeve_and_cuff' || part === 'cuff_and_hand';
  const drawHand = part === 'full' || part === 'cuff_and_hand' || part === 'hand';

  const th = rig.armThickness;
  const hs = rig.handScale;
  const dx = targetX - sx;
  const dy = targetY - sy;
  const rawLen = Math.max(1, Math.hypot(dx, dy));
  const len = Math.min(rawLen, maxLen);
  const ux = dx / rawLen;
  const uy = dy / rawLen;
  const px = sx + ux * len;
  const py = sy + uy * len;

  const outSign = side === 'left' ? -1 : 1;
  const n1x = -uy;
  const n1y = ux;
  const refDot = n1x * (outSign * 0.78) + n1y * 0.62;
  const bendDir = Math.tanh(refDot / 0.22);
  const outX = n1x * bendDir;
  const outY = n1y * bendDir;

  const bendPx =
    bendOverride !== undefined ? bendOverride : rig.armBend * Math.min(1.18, len / 52);
  const mx = (sx + px) * 0.5;
  const my = (sy + py) * 0.5;
  const cx = mx + outX * (bendPx * 2.0);
  const cy = my + outY * (bendPx * 2.0);

  const evalSpine = (t: number) => {
    const omt = 1 - t;
    const bx = omt * omt * sx + 2 * omt * t * cx + t * t * px;
    const by = omt * omt * sy + 2 * omt * t * cy + t * t * py;
    const txRaw = 2 * omt * (cx - sx) + 2 * t * (px - cx);
    const tyRaw = 2 * omt * (cy - sy) + 2 * t * (py - cy);
    const tNorm = Math.max(0.001, Math.hypot(txRaw, tyRaw));
    return {
      x: bx,
      y: by,
      tx: txRaw / tNorm,
      ty: tyRaw / tNorm,
      ang: Math.atan2(tyRaw, txRaw),
    };
  };

  const polyLen = Math.hypot(cx - sx, cy - sy) + Math.hypot(px - cx, py - cy);
  const arcLen = len * 0.45 + polyLen * 0.55;
  const wristDist = Math.max(10 * Math.min(1, th), arcLen - 8.8 * hs);
  const tWrist = Math.max(0.32, Math.min(0.92, wristDist / Math.max(1, arcLen)));
  const wristPt = evalSpine(tWrist);
  const endPt = evalSpine(1);

  const isBare = outfit.sleeveStyle === 'none';
  const isShort = outfit.sleeveStyle === 'short';
  const rSh = (isBare ? 6.6 : 8.0) * th;
  const rCuff = (outfit.sleeveStyle === 'puff' ? 11.4 : isBare ? 6.8 : 9.2) * th;
  const wx = wristPt.x;
  const wy = wristPt.y;

  const buildRibbon = (tStart: number, tEnd: number, r0: number, r1: number, puffAmp: number) => {
    const SEG = 10;
    const left: Array<{ x: number; y: number }> = [];
    const right: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const pt = evalSpine(tStart + (tEnd - tStart) * u);
      const nx = -pt.ty;
      const ny = pt.tx;
      const puff = Math.sin(u * Math.PI) * puffAmp * th;
      const rad = r0 + (r1 - r0) * u + puff;
      left.push({ x: pt.x + nx * rad, y: pt.y + ny * rad });
      right.push({ x: pt.x - nx * rad, y: pt.y - ny * rad });
    }
    return { left, right, SEG };
  };

  const strokeAndFillRibbon = (
    ribbon: { left: Array<{ x: number; y: number }>; right: Array<{ x: number; y: number }>; SEG: number },
    fillStyle: string | CanvasGradient,
    strokeStyle: string,
    capStart?: { x: number; y: number; r: number },
  ) => {
    ctx.beginPath();
    ctx.moveTo(ribbon.left[0].x, ribbon.left[0].y);
    for (let i = 1; i <= ribbon.SEG; i++) ctx.lineTo(ribbon.left[i].x, ribbon.left[i].y);
    for (let i = ribbon.SEG; i >= 0; i--) ctx.lineTo(ribbon.right[i].x, ribbon.right[i].y);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();

    if (capStart) {
      ctx.beginPath();
      ctx.arc(capStart.x, capStart.y, capStart.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ribbon.left[0].x, ribbon.left[0].y);
    for (let i = 1; i <= ribbon.SEG; i++) ctx.lineTo(ribbon.left[i].x, ribbon.left[i].y);
    ctx.moveTo(ribbon.right[0].x, ribbon.right[0].y);
    for (let i = 1; i <= ribbon.SEG; i++) ctx.lineTo(ribbon.right[i].x, ribbon.right[i].y);
    ctx.stroke();
  };

  ctx.save();

  if (drawSleeve) {
    if (isBare) {
      const bareRibbon = buildRibbon(0, tWrist, rSh, rCuff, 0.25);
      strokeAndFillRibbon(bareRibbon, outfit.handColor, outfit.outlineColor, { x: sx, y: sy, r: rSh });
    } else if (isShort) {
      const tSplit = tWrist * 0.48;
      const splitPt = evalSpine(tSplit);
      const forearm = buildRibbon(tSplit * 0.85, tWrist, 6.8 * th, 6.6 * th, 0.2);
      strokeAndFillRibbon(forearm, outfit.handColor, outfit.outlineColor);

      const upperGrad = ctx.createLinearGradient(sx, sy, splitPt.x, splitPt.y);
      upperGrad.addColorStop(0, outfit.sleeveColors[0]);
      upperGrad.addColorStop(0.55, outfit.sleeveColors[1]);
      upperGrad.addColorStop(1, outfit.sleeveColors[2]);
      const upper = buildRibbon(0, tSplit, rSh, rCuff * 0.96, 1.0);
      strokeAndFillRibbon(upper, upperGrad, outfit.outlineColor, { x: sx, y: sy, r: rSh });

      if (outfit.trimColor) {
        ctx.save();
        ctx.translate(splitPt.x, splitPt.y);
        ctx.rotate(splitPt.ang + Math.PI / 2);
        ctx.strokeStyle = outfit.trimColor;
        ctx.lineWidth = 2.0 * Math.sqrt(th);
        ctx.beginPath();
        ctx.moveTo(-rCuff * 0.85, 0);
        ctx.lineTo(rCuff * 0.85, 0);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const grad = ctx.createLinearGradient(sx, sy, wx, wy);
      grad.addColorStop(0, outfit.sleeveColors[0]);
      grad.addColorStop(0.45, outfit.sleeveColors[1]);
      grad.addColorStop(1, outfit.sleeveColors[2]);
      const puffAmp = outfit.sleeveStyle === 'puff' ? 1.2 : 0.35;
      const sleeveRibbon = buildRibbon(0, tWrist, rSh, rCuff, puffAmp);
      strokeAndFillRibbon(sleeveRibbon, grad, outfit.outlineColor, { x: sx, y: sy, r: rSh });

      if (outfit.trimColor) {
        const trimDist = Math.max(6, wristDist - 5.5 * th);
        const tTrim = Math.max(0.2, Math.min(tWrist - 0.04, trimDist / Math.max(1, arcLen)));
        const trimPt = evalSpine(tTrim);
        ctx.save();
        ctx.translate(trimPt.x, trimPt.y);
        ctx.rotate(trimPt.ang + Math.PI / 2);
        ctx.strokeStyle = outfit.trimColor;
        ctx.lineWidth = 1.6 * Math.sqrt(th);
        ctx.beginPath();
        ctx.moveTo(-rCuff + 2.2 * th, 0);
        ctx.lineTo(rCuff - 2.2 * th, 0);
        ctx.stroke();
        if (outfit.trimAccentColor) {
          ctx.fillStyle = outfit.trimAccentColor;
          ctx.beginPath();
          ctx.arc(0, 0, 1.5 * th, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  if (drawCuff && !isBare && !isShort && outfit.cuffStyle !== 'none') {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(wristPt.ang + Math.PI / 2);
    if (outfit.cuffStyle === 'lace') {
      ctx.fillStyle = outfit.cuffColor;
      ctx.strokeStyle = outfit.outlineColor;
      ctx.lineWidth = 1.75;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(i * 4.3 * th, 0, 4.6 * th, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, -0.5 * th, 9.8 * th, 3.5 * th, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit.cuffStyle === 'band') {
      const bw = rCuff * 1.95;
      const bh = 6.2 * th;
      ctx.fillStyle = outfit.cuffColor;
      ctx.strokeStyle = outfit.outlineColor;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 3.2 * th);
      ctx.fill();
      ctx.stroke();
    } else if (outfit.cuffStyle === 'stripe') {
      const bw = rCuff * 2.02;
      const bh = 7.4 * th;
      ctx.fillStyle = outfit.cuffColor;
      ctx.strokeStyle = outfit.outlineColor;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 2.4 * th);
      ctx.fill();
      ctx.stroke();
      if (outfit.trimColor) {
        ctx.strokeStyle = outfit.trimColor;
        ctx.lineWidth = 1.35 * Math.sqrt(th);
        ctx.beginPath();
        ctx.moveTo(-bw * 0.44, -1.4 * th);
        ctx.lineTo(bw * 0.44, -1.4 * th);
        ctx.moveTo(-bw * 0.44, 1.4 * th);
        ctx.lineTo(bw * 0.44, 1.4 * th);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (drawHand) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(endPt.ang);
    ctx.fillStyle = outfit.handColor;
    ctx.strokeStyle = outfit.outlineColor;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      8.4 * hs * (1 + squash * 0.14),
      8.2 * hs * (1 - squash * 0.1),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(-2.2 * hs, -2.2 * hs, 2.3 * hs, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  return { cx, cy, px, py };
}

/**
 * Draws screen-edge gripping hands matching `CompanionOutfitStyle` for Edge-Peek mode.
 */
export function drawStyledEdgePeekHands(
  ctx: CanvasRenderingContext2D,
  edgeX: number,
  midY: number,
  isLeft: boolean,
  peekP: number,
  now: number,
  outfit: CompanionOutfitStyle,
): void {
  const alpha = Math.max(0, Math.min(1, (peekP - 0.22) / 0.38));
  if (alpha <= 0.001) return;

  const dir = isLeft ? 1 : -1;
  const slide = (1 - Math.min(1, peekP)) * 24;
  const isBare = outfit.sleeveStyle === 'none' || outfit.sleeveStyle === 'short';

  ctx.save();
  ctx.globalAlpha *= alpha;

  for (const side of [-1, 1] as const) {
    const bob = Math.sin(now * 0.0032 + (side < 0 ? 0 : Math.PI)) * 1.4;
    const py = midY + side * 72 + bob;
    const anchorX = edgeX - dir * slide;

    ctx.save();
    ctx.translate(anchorX, py);
    ctx.scale(dir, 1);

    ctx.fillStyle = 'rgba(109, 71, 61, 0.14)';
    ctx.beginPath();
    ctx.ellipse(12.8, 2.2, 10.6, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1) Sleeve stub (or bare forearm stub)
    if (isBare) {
      ctx.fillStyle = outfit.handColor;
    } else {
      const sleeveGrad = ctx.createLinearGradient(-18, 0, 5.2, 0);
      sleeveGrad.addColorStop(0, outfit.sleeveColors[0]);
      sleeveGrad.addColorStop(0.55, outfit.sleeveColors[1]);
      sleeveGrad.addColorStop(1, outfit.sleeveColors[2]);
      ctx.fillStyle = sleeveGrad;
    }

    const halfW = isBare ? 7.2 : 11.2;
    ctx.beginPath();
    ctx.moveTo(-18, -halfW * 0.82);
    ctx.quadraticCurveTo(-4, -halfW * 0.9, 5.2, -halfW);
    ctx.lineTo(5.2, halfW);
    ctx.quadraticCurveTo(-4, halfW * 0.9, -18, halfW * 0.82);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = outfit.outlineColor;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -halfW * 0.82);
    ctx.quadraticCurveTo(-4, -halfW * 0.9, 5.2, -halfW);
    ctx.moveTo(-18, halfW * 0.82);
    ctx.quadraticCurveTo(-4, halfW * 0.9, 5.2, halfW);
    ctx.stroke();

    if (!isBare && outfit.trimColor) {
      ctx.strokeStyle = outfit.trimColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2.0, -9.2);
      ctx.lineTo(2.0, 9.2);
      ctx.stroke();
      if (outfit.trimAccentColor) {
        ctx.fillStyle = outfit.trimAccentColor;
        ctx.beginPath();
        ctx.arc(2.0, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2) Cuff flush along the border edge
    if (!isBare && outfit.cuffStyle !== 'none') {
      ctx.fillStyle = outfit.cuffColor;
      ctx.strokeStyle = outfit.outlineColor;
      ctx.lineWidth = 1.75;
      if (outfit.cuffStyle === 'lace') {
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(6.6, i * 4.2, 4.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(6.1, 0, 3.2, 9.4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(3.2, -10.4, 6.4, 20.8, 2.8);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3) Plump chibi hand gripping inward
    ctx.fillStyle = outfit.handColor;
    ctx.strokeStyle = outfit.outlineColor;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(14.0, 0, 8.2, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (outfit.handBlushColor) {
      ctx.fillStyle = outfit.handBlushColor;
      ctx.beginPath();
      ctx.ellipse(14.8, 3.0, 5.2, 2.4, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(12.0, -2.3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}
