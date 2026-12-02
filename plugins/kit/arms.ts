import type {
  ArmPoseTarget,
  CompanionOutfitStyle,
  CompanionRigConfig,
  CompanionShoulderOverlayConfig,
} from './types';

/**
 * Normalizes the outfit's anatomical shoulder/collar foreground overlay part config,
 * supporting both the canonical `shoulderOverlay` field and the legacy `shoulderRuffle` alias.
 */
export function resolveShoulderOverlayConfig(
  outfit: Pick<CompanionOutfitStyle, 'shoulderOverlay' | 'shoulderRuffle'>,
): CompanionShoulderOverlayConfig {
  const raw = outfit.shoulderOverlay ?? outfit.shoulderRuffle;
  if (!raw) {
    return { enabled: true, mode: 'sprite-flanks', taperSleeveRoot: true };
  }
  const mode = raw.mode ?? (outfit.shoulderOverlay ? 'collar-mask' : 'sprite-flanks');
  return {
    ...raw,
    mode,
    taperSleeveRoot: raw.taperSleeveRoot ?? (raw.enabled && mode === 'sprite-flanks'),
  };
}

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

  const sleeveScale = outfit.sleeveThicknessScale ?? 1;
  const th = rig.armThickness * sleeveScale;
  const hs = rig.handScale * Math.min(1.06, Math.max(0.94, Math.sqrt(sleeveScale)));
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

  const rawBendPx =
    bendOverride !== undefined ? bendOverride : rig.armBend * Math.min(1.18, len / 52);
  // Prevent inner-edge Bezier ribbon self-intersection on very short spans
  const maxSafeBend = Math.max(2.5, len * 0.34);
  const bendPx = Math.max(-maxSafeBend, Math.min(maxSafeBend, rawBendPx));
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
  const isPuff = outfit.sleeveStyle === 'puff';
  const overlayCfg = resolveShoulderOverlayConfig(outfit);
  const taperRoot = !isBare && overlayCfg.enabled && Boolean(overlayCfg.taperSleeveRoot);
  // Wide overhanging shoulder overlays tuck a tapered sleeve root beneath them;
  // fitted collars/bodices expose the outer shoulder dome, so give them a fuller rounded silhouette.
  const rSh = (isBare ? 6.6 : taperRoot ? 8.0 : isPuff ? 9.5 : 8.9) * th;
  const rCuff = (isPuff ? 11.4 : isBare ? 6.8 : 10.4) * th;
  const wx = wristPt.x;
  const wy = wristPt.y;

  const buildRibbon = (
    tStart: number,
    tEnd: number,
    r0: number,
    r1: number,
    puffAmp: number,
    taperStartRoot = false,
  ) => {
    const SEG = 12;
    const left: Array<{ x: number; y: number }> = [];
    const right: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const pt = evalSpine(tStart + (tEnd - tStart) * u);
      const nx = -pt.ty;
      const ny = pt.tx;
      const puff = Math.sin(u * Math.PI) * puffAmp * th;
      let rad = r0 + (r1 - r0) * u + puff;
      if (taperStartRoot && u < 0.22) {
        const s = u / 0.22;
        const smooth = s * s * (3 - 2 * s);
        rad *= 0.60 + 0.40 * smooth;
      }
      left.push({ x: pt.x + nx * rad, y: pt.y + ny * rad });
      right.push({ x: pt.x - nx * rad, y: pt.y - ny * rad });
    }
    return { left, right, SEG };
  };

  const strokeAndFillRibbon = (
    ribbon: { left: Array<{ x: number; y: number }>; right: Array<{ x: number; y: number }>; SEG: number },
    fillStyle: string | CanvasGradient,
    strokeStyle: string,
    capStart?: { x: number; y: number; r: number; strokeArcAng?: number },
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
    if (capStart?.strokeArcAng !== undefined) {
      ctx.moveTo(ribbon.left[0].x, ribbon.left[0].y);
      ctx.arc(
        capStart.x,
        capStart.y,
        capStart.r,
        capStart.strokeArcAng + Math.PI * 0.5,
        capStart.strokeArcAng + Math.PI * 1.5,
        false,
      );
    }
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
      const puffAmp = isPuff ? (taperRoot ? 1.2 : 1.55) : 0.75;
      const startPt = evalSpine(0);
      const sleeveRibbon = buildRibbon(0, tWrist, rSh, rCuff, puffAmp, taperRoot);
      strokeAndFillRibbon(sleeveRibbon, grad, outfit.outlineColor, {
        x: sx,
        y: sy,
        r: taperRoot ? rSh * 0.58 : rSh,
        strokeArcAng: taperRoot ? undefined : startPt.ang,
      });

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

export type BentArmDrawPart =
  | 'full'
  | 'upper'
  | 'forearm'
  | 'forearm_and_cuff'
  | 'forearm_cuff_hand'
  | 'cuff_and_hand'
  | 'hand';

export interface BentArmDrawParams {
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  targetX: number;
  targetY: number;
  side: 'left' | 'right';
  squash?: number;
  maxLen?: number;
  part?: BentArmDrawPart;
}

/**
 * Smooth, branch-free hanging elbow helper for chest-front poses (lollipop, milk bottle).
 * Keeps the upper arm hanging naturally downward under shoulder ruffles with minimal outward flare,
 * and blends cleanly from the straight-arm midpoint as `blend` ramps 0 -> 1 (zero enter/exit snap!).
 */
export function computeNaturalHangingElbow(
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  side: 'left' | 'right',
  bs: number,
  blend = 1,
  dropY = 37,
  flareX = 3.0,
): { x: number; y: number } {
  const outSign = side === 'left' ? -1 : 1;
  const t = Math.max(0, Math.min(1, blend));
  const midX = (sx + hx) * 0.5 + outSign * 3 * bs;
  const midY = (sy + hy) * 0.5;
  const targetX = sx + outSign * (flareX * bs) + (hx - sx) * 0.12;
  const targetY = Math.max(sy + dropY * bs, hy + 11 * bs);
  return {
    x: midX + (targetX - midX) * t,
    y: midY + (targetY - midY) * t,
  };
}

/**
 * Analytic 2-bone 2D IK elbow solver for upward-folded chibi poses (e.g. privacy eye-covering).
 * Uses a deterministic outward normal so it never flips across a branch cut mid-animation.
 */
export function computeTwoBoneElbow(
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  side: 'left' | 'right',
  upperLen: number,
  foreLen: number,
  biasY = 0.35,
): { x: number; y: number } {
  const dx = hx - sx;
  const dy = hy - sy;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / dist;
  const uy = dy / dist;

  const outSign = side === 'left' ? -1 : 1;
  // Deterministic outward-leaning normal without discontinuous sign flips
  let nx = dy < 0 ? -uy * outSign : uy * outSign;
  let ny = dy < 0 ? ux * outSign : -ux * outSign;
  if (nx * outSign + ny * biasY < 0) {
    nx = -nx;
    ny = -ny;
  }

  const maxReach = Math.max(4, upperLen + foreLen - 0.5);
  const minReach = Math.max(2, Math.abs(upperLen - foreLen) + 0.5);
  if (dist >= maxReach) {
    const t = upperLen / (upperLen + foreLen);
    return {
      x: sx + dx * t + nx * 3.5,
      y: sy + dy * t + ny * 3.5,
    };
  }

  const d = Math.max(minReach, dist);
  const a = (upperLen * upperLen - foreLen * foreLen + d * d) / (2 * d);
  const hSq = Math.max(0, upperLen * upperLen - a * a);
  const h = Math.sqrt(hSq);
  return {
    x: sx + ux * a + nx * h,
    y: sy + uy * a + ny * h,
  };
}

/**
 * Two-segment depth-splittable chibi arm (`shoulder -> elbow -> wrist -> hand`) designed for
 * folded poses (eating lollipop, holding milk bottle, covering eyes).
 *
 * Call with `part: 'upper'` BEFORE drawing shoulder lace ruffles, then draw the 100%-opaque
 * shoulder ruffle overlay, then call with `part: 'forearm_cuff_hand'` (or `'forearm_and_cuff'`
 * + prop + `'hand'`) AFTER the ruffle so the upper arm tucks naturally under the ruffle while
 * the forearm, cuff, prop & hand sit cleanly in front with zero ribbon self-intersection!
 */
export function drawBentStyledArm(
  ctx: CanvasRenderingContext2D,
  params: BentArmDrawParams,
  outfit: CompanionOutfitStyle,
  rig: Pick<CompanionRigConfig, 'armThickness' | 'handScale'>,
): { cx: number; cy: number; px: number; py: number } {
  const { sx, sy, ex, ey, targetX, targetY, side, squash = 0, maxLen, part = 'full' } = params;

  const drawUpper = part === 'full' || part === 'upper';
  const drawForearm =
    part === 'full' ||
    part === 'forearm' ||
    part === 'forearm_and_cuff' ||
    part === 'forearm_cuff_hand';
  const drawCuff =
    part === 'full' ||
    part === 'forearm_and_cuff' ||
    part === 'forearm_cuff_hand' ||
    part === 'cuff_and_hand';
  const drawHand = part === 'full' || part === 'forearm_cuff_hand' || part === 'cuff_and_hand' || part === 'hand';

  const sleeveScale = outfit.sleeveThicknessScale ?? 1;
  const th = rig.armThickness * sleeveScale;
  const hs = rig.handScale * Math.min(1.06, Math.max(0.94, Math.sqrt(sleeveScale)));

  // Optional max reach clamp from shoulder
  let px = targetX;
  let py = targetY;
  if (maxLen !== undefined) {
    const tdx = targetX - sx;
    const tdy = targetY - sy;
    const td = Math.hypot(tdx, tdy);
    if (td > maxLen && td > 0.001) {
      px = sx + (tdx / td) * maxLen;
      py = sy + (tdy / td) * maxLen;
    }
  }

  const isBare = outfit.sleeveStyle === 'none';
  const isShort = outfit.sleeveStyle === 'short';
  const isPuff = outfit.sleeveStyle === 'puff';
  const overlayCfg = resolveShoulderOverlayConfig(outfit);
  const taperRoot = !isBare && overlayCfg.enabled && Boolean(overlayCfg.taperSleeveRoot);
  const rSh = (isBare ? 6.6 : taperRoot ? 8.8 : isPuff ? 9.6 : 9.0) * th;
  const rElbow = (isPuff ? 11.0 : isBare ? 6.8 : 10.0) * th;
  const rCuff = (isPuff ? 11.6 : isBare ? 6.8 : 10.4) * th;

  const outSign = side === 'left' ? -1 : 1;

  // Helper to evaluate a gently bowed quadratic segment between A -> B
  const makeSegment = (ax: number, ay: number, bx: number, by: number, bowPx: number) => {
    const sdx = bx - ax;
    const sdy = by - ay;
    const sLen = Math.max(1, Math.hypot(sdx, sdy));
    const sux = sdx / sLen;
    const suy = sdy / sLen;
    const sn1x = -suy;
    const sn1y = sux;
    // Smooth tanh weighting (never discontinuously flips -1 <-> +1 as arm rotates!)
    const bendSign = Math.tanh((sn1x * (outSign * 0.75) + sn1y * 0.65) / 0.28);
    const clampedBow = Math.min(bowPx, sLen * 0.20);
    const mcx = (ax + bx) * 0.5 + sn1x * bendSign * clampedBow;
    const mcy = (ay + by) * 0.5 + sn1y * bendSign * clampedBow;
    const evalPt = (t: number) => {
      const omt = 1 - t;
      const x = omt * omt * ax + 2 * omt * t * mcx + t * t * bx;
      const y = omt * omt * ay + 2 * omt * t * mcy + t * t * by;
      const txRaw = 2 * omt * (mcx - ax) + 2 * t * (bx - mcx);
      const tyRaw = 2 * omt * (mcy - ay) + 2 * t * (by - mcy);
      const tn = Math.max(0.001, Math.hypot(txRaw, tyRaw));
      return { x, y, tx: txRaw / tn, ty: tyRaw / tn, ang: Math.atan2(tyRaw, txRaw) };
    };
    return { sLen, evalPt };
  };

  const buildSegRibbon = (
    evalPt: (t: number) => { x: number; y: number; tx: number; ty: number; ang: number },
    r0: number,
    r1: number,
    puffAmp: number,
    taperStartRoot = false,
  ) => {
    const SEG = 10;
    const left: Array<{ x: number; y: number }> = [];
    const right: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const pt = evalPt(u);
      const nx = -pt.ty;
      const ny = pt.tx;
      let rad = r0 + (r1 - r0) * u + Math.sin(u * Math.PI) * puffAmp * th;
      if (taperStartRoot && u < 0.28) {
        const s = u / 0.28;
        const smooth = s * s * (3 - 2 * s);
        rad *= 0.56 + 0.44 * smooth;
      }
      left.push({ x: pt.x + nx * rad, y: pt.y + ny * rad });
      right.push({ x: pt.x - nx * rad, y: pt.y - ny * rad });
    }
    return { left, right, SEG };
  };

  // Forearm segment from Elbow (ex, ey) -> Wrist (wx, wy)
  const fdx = px - ex;
  const fdy = py - ey;
  const foreDist = Math.max(1, Math.hypot(fdx, fdy));
  const wristPull = Math.min(foreDist * 0.42, 8.6 * hs);
  const wx = px - (fdx / foreDist) * wristPull;
  const wy = py - (fdy / foreDist) * wristPull;
  const upperSeg = makeSegment(sx, sy, ex, ey, 2.8 * th);
  const foreSeg = makeSegment(ex, ey, wx, wy, 2.6 * th);
  const uEnd = upperSeg.evalPt(1);
  const fStart = foreSeg.evalPt(0);
  const wristPt = foreSeg.evalPt(1);
  const endAng = Math.atan2(py - wy, px - wx);

  // Determine elbow turn orientation from the geometric triangle S -> E -> W (immune to +/-180 deg branch wrap!)
  const crossSEW = (ex - sx) * (wy - ey) - (ey - sy) * (wx - ex);
  const elbowClockwise = crossSEW >= 0;
  let elbowDelta = fStart.ang - uEnd.ang;
  while (elbowDelta > Math.PI) elbowDelta -= Math.PI * 2;
  while (elbowDelta < -Math.PI) elbowDelta += Math.PI * 2;
  // Unwrapped bend angle consistent with geometric turn direction (0..~PI, never snaps across 180 deg!)
  const absBend = elbowClockwise
    ? (elbowDelta >= -0.05 ? Math.max(0, elbowDelta) : elbowDelta + Math.PI * 2)
    : (elbowDelta <= 0.05 ? Math.max(0, -elbowDelta) : Math.PI * 2 - elbowDelta);

  ctx.save();

  // 1) UPPER ARM (shoulder -> elbow): sits cleanly BEHIND the shoulder lace ruffle
  if (drawUpper) {
    const upperFill = isBare
      ? outfit.handColor
      : (() => {
          const g = ctx.createLinearGradient(sx, sy, ex, ey);
          g.addColorStop(0, outfit.sleeveColors[0]);
          g.addColorStop(1, outfit.sleeveColors[1]);
          return g;
        })();
    const puffAmp = isPuff ? 1.25 : 0.25;
    const rib = buildSegRibbon(upperSeg.evalPt, rSh, rElbow, puffAmp, taperRoot);

    ctx.beginPath();
    ctx.moveTo(rib.left[0].x, rib.left[0].y);
    for (let i = 1; i <= rib.SEG; i++) ctx.lineTo(rib.left[i].x, rib.left[i].y);
    for (let i = rib.SEG; i >= 0; i--) ctx.lineTo(rib.right[i].x, rib.right[i].y);
    ctx.closePath();
    ctx.fillStyle = upperFill;
    ctx.fill();

    // Soft round fill caps at shoulder root & elbow joint
    ctx.beginPath();
    ctx.arc(sx, sy, taperRoot ? rSh * 0.56 : rSh, 0, Math.PI * 2);
    ctx.arc(ex, ey, rElbow, 0, Math.PI * 2);
    ctx.fill();

    // Crisp side outlines along upper arm (plus rounded shoulder dome when outer shoulder is exposed)
    const uStart = upperSeg.evalPt(0);
    ctx.strokeStyle = outfit.outlineColor;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(rib.left[0].x, rib.left[0].y);
    for (let i = 1; i <= rib.SEG; i++) ctx.lineTo(rib.left[i].x, rib.left[i].y);
    ctx.moveTo(rib.right[0].x, rib.right[0].y);
    for (let i = 1; i <= rib.SEG; i++) ctx.lineTo(rib.right[i].x, rib.right[i].y);
    if (!taperRoot) {
      ctx.moveTo(rib.left[0].x, rib.left[0].y);
      ctx.arc(sx, sy, rSh, uStart.ang + Math.PI * 0.5, uStart.ang + Math.PI * 1.5, false);
    }
    ctx.stroke();

    // Exact outer elbow arc joining upper-arm outer edge smoothly into forearm outer edge
    if (absBend > 0.08 && absBend < Math.PI * 1.45) {
      ctx.beginPath();
      if (elbowClockwise) {
        ctx.arc(ex, ey, rElbow, uEnd.ang - Math.PI * 0.5, fStart.ang - Math.PI * 0.5, false);
      } else {
        ctx.arc(ex, ey, rElbow, uEnd.ang + Math.PI * 0.5, fStart.ang + Math.PI * 0.5, true);
      }
      ctx.stroke();
    }
  }

  // 2) FOREARM (elbow -> wrist): sits cleanly IN FRONT OF the shoulder ruffle & dress
  if (drawForearm) {
    const foreFill =
      isBare || isShort
        ? outfit.handColor
        : (() => {
            const g = ctx.createLinearGradient(ex, ey, wx, wy);
            g.addColorStop(0, outfit.sleeveColors[1]);
            g.addColorStop(1, outfit.sleeveColors[2]);
            return g;
          })();
    const puffAmp = isPuff && !isShort ? 1.3 : 0.25;
    const rib = buildSegRibbon(foreSeg.evalPt, rElbow, rCuff, puffAmp);

    // Fill forearm ribbon + round elbow join seamlessly over upper arm
    ctx.beginPath();
    ctx.moveTo(rib.left[0].x, rib.left[0].y);
    for (let i = 1; i <= rib.SEG; i++) ctx.lineTo(rib.left[i].x, rib.left[i].y);
    for (let i = rib.SEG; i >= 0; i--) ctx.lineTo(rib.right[i].x, rib.right[i].y);
    ctx.closePath();
    ctx.fillStyle = foreFill;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ex, ey, rElbow * 0.99, 0, Math.PI * 2);
    ctx.fill();

    // Forearm side outlines
    ctx.strokeStyle = outfit.outlineColor;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(rib.left[0].x, rib.left[0].y);
    for (let i = 1; i <= rib.SEG; i++) ctx.lineTo(rib.left[i].x, rib.left[i].y);
    ctx.moveTo(rib.right[0].x, rib.right[0].y);
    for (let i = 1; i <= rib.SEG; i++) ctx.lineTo(rib.right[i].x, rib.right[i].y);
    ctx.stroke();

    // Exact outer elbow contour + delicate inner fold crease (zero branch-wrap flash!)
    if (absBend > 0.08 && absBend < Math.PI * 1.45) {
      ctx.beginPath();
      if (elbowClockwise) {
        ctx.arc(ex, ey, rElbow, uEnd.ang - Math.PI * 0.5, fStart.ang - Math.PI * 0.5, false);
      } else {
        ctx.arc(ex, ey, rElbow, uEnd.ang + Math.PI * 0.5, fStart.ang + Math.PI * 0.5, true);
      }
      ctx.stroke();
    }
    if (absBend > 0.85 && absBend < Math.PI * 1.35) {
      const creaseAlpha = Math.min(1, (absBend - 0.85) / 0.8) * 0.36;
      const creaseSide = elbowClockwise ? 1 : -1;
      const innerAng = fStart.ang + creaseSide * Math.PI * 0.5;
      ctx.save();
      ctx.globalAlpha *= creaseAlpha;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(
        ex,
        ey,
        rElbow * 0.94,
        innerAng,
        innerAng - creaseSide * 0.38,
        creaseSide > 0,
      );
      ctx.stroke();
      ctx.restore();
    }

    // Delicate storybook wrist trim ribbon
    if (!isBare && !isShort && outfit.trimColor && foreSeg.sLen > 12 * th) {
      const trimPt = foreSeg.evalPt(Math.max(0.45, 1 - (5.2 * th) / Math.max(1, foreSeg.sLen)));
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

  // 3) CUFF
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

  // 4) PLUMP CHIBI HAND
  if (drawHand) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(endAng);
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
  return { cx: ex, cy: ey, px, py };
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
