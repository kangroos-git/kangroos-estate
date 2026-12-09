import type {
  Plot,
  PlotLayout,
  PlotType,
  Project,
  StaticLayoutLayer,
} from '@/types/domain';

/**
 * Kangroos Estate — 1:1200 Master Layout Plan (Blocks A–Q).
 *
 * COORDINATE SYSTEM
 * All geometry below is measured directly from the vector CAD PDF
 * ("KANGROOS ESTATE PVT. LTD. MASTER PLAN.pdf", page 1, 842 × 1191 pt, y-down),
 * so one SVG unit == one PDF point and the layout overlays the drawing 1:1.
 * Plot rectangles are the exact filled plot outlines of the CAD; decimals are
 * the values printed inside each plot on the plan.
 */

export const FLAGSHIP_PROJECT_ID = '11111111-1111-4111-8111-111111111101';
export const FLAGSHIP_LAYOUT_ID = '22222222-2222-4222-8222-222222222201';

/** SVG viewBox that frames the whole master plan (x y width height). */
export const VIEWBOX = '45 185 745 845';

const SQFT_PER_DECIMAL = 435.6;

function makePlotId(block: string, num: string): string {
  const blockHex = block.charCodeAt(0).toString(16).padStart(2, '0');
  const numInt = parseInt(num, 10) || 0;
  const numHex = numInt.toString(16).padStart(4, '0');
  return `33333333-3333-4333-8333-000000${blockHex}${numHex}`;
}

interface PlotSpec {
  block: string;
  num: string;
  x: number;
  y: number;
  w: number;
  h: number;
  decimal: number;
  dimensionsFt: string;
  dimensionsMm: string;
  facing: string;
  roadWidthFt: number;
  plotType?: PlotType;
  /** Optional polygon outline for non-rectangular plots (x,y pairs). */
  points?: string;
  notes?: string;
}

function centroid(points: string): { x: number; y: number } {
  const pts = points
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number));
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const f = x0 * y1 - x1 * y0;
    a += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  a /= 2;
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

function makePlot(params: PlotSpec): Plot {
  const sqft = Number((params.decimal * SQFT_PER_DECIMAL).toFixed(2));
  const displayCode = `${params.block}-${params.num}`;
  const c = params.points ? centroid(params.points) : null;
  return {
    id: makePlotId(params.block, params.num),
    project_id: FLAGSHIP_PROJECT_ID,
    block_name: params.block,
    plot_number: params.num,
    display_code: displayCode,
    dimensions_ft: params.dimensionsFt,
    dimensions_mm: params.dimensionsMm,
    area_decimal: params.decimal,
    area_sqft: sqft,
    plot_type: params.plotType || 'Residential',
    facing: params.facing,
    road_width_ft: params.roadWidthFt,
    price_inr: 0,
    is_demo_price: false,
    status: 'available',
    geometry: params.points
      ? {
          type: 'polygon',
          points: params.points,
          labelX: Number(c!.x.toFixed(1)),
          labelY: Number(c!.y.toFixed(1)),
        }
      : {
          type: 'rect',
          x: params.x,
          y: params.y,
          width: params.w,
          height: params.h,
          labelX: Number((params.x + params.w / 2).toFixed(1)),
          labelY: Number((params.y + params.h / 2).toFixed(1)),
        },
    notes: params.notes || `Block "${params.block}" • Plot ${params.num} • Scale 1:1200`,
    updated_at: '2026-12-01T00:00:00.000Z',
  };
}

// ---------------------------------------------------------------------------
// PLOT TABLE — 199 plots, one row per plot, in PDF coordinates.
// Left/right/top/bottom facing follows the road each plot opens on.
// ---------------------------------------------------------------------------
const PLOT_SPECS: PlotSpec[] = [
  // ---- BLOCK I — upper-left double row (Mouza 394)
  { block: 'I', num: '1', x: 188, y: 412.1, w: 27.8, h: 37.9, decimal: 5.0, dimensionsFt: `39'-11" × 54'-5"`, dimensionsMm: '12180 × 16580', facing: 'South', roadWidthFt: 20 },
  { block: 'I', num: '2', x: 216.8, y: 412.1, w: 27.7, h: 37.9, decimal: 5.0, dimensionsFt: `39'-11" × 54'-5"`, dimensionsMm: '12180 × 16580', facing: 'South', roadWidthFt: 20 },
  { block: 'I', num: '3', x: 245.8, y: 412.1, w: 27.2, h: 37.9, decimal: 5.0, dimensionsFt: `39'-11" × 54'-5"`, dimensionsMm: '12180 × 16580', facing: 'South', roadWidthFt: 20 },
  { block: 'I', num: '4', x: 274.2, y: 412.1, w: 26.6, h: 37.9, decimal: 4.7, dimensionsFt: `38'-3" × 54'-5"`, dimensionsMm: '11665 × 16580', facing: 'South', roadWidthFt: 20 },
  { block: 'I', num: '5', x: 302, y: 412.1, w: 26, h: 37.9, decimal: 4.7, dimensionsFt: `38'-4" × 54'-5"`, dimensionsMm: '11680 × 16580', facing: 'South', roadWidthFt: 20 },
  { block: 'I', num: '6', x: 188, y: 373, w: 27.8, h: 37.9, decimal: 5.0, dimensionsFt: `39'-11" × 54'-5"`, dimensionsMm: '12180 × 16580', facing: 'North', roadWidthFt: 20 },
  { block: 'I', num: '7', x: 216.8, y: 373, w: 27.7, h: 37.9, decimal: 5.0, dimensionsFt: `39'-11" × 54'-5"`, dimensionsMm: '12180 × 16580', facing: 'North', roadWidthFt: 20 },
  { block: 'I', num: '8', x: 245.8, y: 373, w: 27.2, h: 37.9, decimal: 5.0, dimensionsFt: `39'-11" × 54'-5"`, dimensionsMm: '12180 × 16580', facing: 'North', roadWidthFt: 20 },
  { block: 'I', num: '9', x: 274.2, y: 373, w: 26.6, h: 37.9, decimal: 4.7, dimensionsFt: `38'-3" × 54'-5"`, dimensionsMm: '11665 × 16580', facing: 'North', roadWidthFt: 20 },
  { block: 'I', num: '10', x: 302, y: 373, w: 26, h: 37.9, decimal: 4.7, dimensionsFt: `38'-4" × 54'-5"`, dimensionsMm: '11680 × 16580', facing: 'North', roadWidthFt: 20 },
  // ---- BLOCK H
  { block: 'H', num: '1', x: 188, y: 465.8, w: 27.8, h: 38, decimal: 5.0, dimensionsFt: `39'-11" × 54'-6"`, dimensionsMm: '12180 × 16605', facing: 'South', roadWidthFt: 20 },
  { block: 'H', num: '2', x: 216.8, y: 465.8, w: 26.2, h: 38, decimal: 5.0, dimensionsFt: `37'-10" × 54'-6"`, dimensionsMm: '11520 × 16605', facing: 'South', roadWidthFt: 20 },
  { block: 'H', num: '3', x: 244, y: 465.8, w: 45.2, h: 38, decimal: 8.0, dimensionsFt: `64'-8" × 54'-6"`, dimensionsMm: '19705 × 16605', facing: 'South', roadWidthFt: 20 },
  { block: 'H', num: '4', x: 290.5, y: 476.2, w: 67.5, h: 27.6, decimal: 10.47, dimensionsFt: `52'-6" × 42'-8"`, dimensionsMm: '16005 × 13010', facing: 'South', roadWidthFt: 20, points: '290.5,476.2 357.8,476.2 357.8,501.2 355.5,503.5 290.5,503.5' },
  { block: 'H', num: '5', x: 328.2, y: 453.5, w: 29.8, h: 21.5, decimal: 2.6, dimensionsFt: `34'-11" × 32'-5"`, dimensionsMm: '10650 × 9875', facing: 'East', roadWidthFt: 30, plotType: 'Corner', points: '328.5,453.5 341,454.5 357.8,461 357.8,474.8 328.2,474.8' },
  // ---- BLOCK G — far-left strip
  { block: 'G', num: '1', x: 150.5, y: 566, w: 22, h: 38.5, decimal: 4.0, dimensionsFt: `55'-1" × 32'`, dimensionsMm: '16790 × 9750', facing: 'East', roadWidthFt: 20 },
  { block: 'G', num: '2', x: 150.5, y: 526.5, w: 22, h: 38.3, decimal: 4.0, dimensionsFt: `55'-1" × 32'`, dimensionsMm: '16790 × 9750', facing: 'East', roadWidthFt: 20 },
  { block: 'G', num: '3', x: 150.5, y: 486.8, w: 22, h: 38.4, decimal: 4.0, dimensionsFt: `55'-1" × 32'`, dimensionsMm: '16790 × 9750', facing: 'East', roadWidthFt: 20 },
  { block: 'G', num: '4', x: 150.5, y: 447.2, w: 22, h: 38.6, decimal: 4.0, dimensionsFt: `55'-1" × 32'`, dimensionsMm: '16790 × 9750', facing: 'East', roadWidthFt: 20 },
  // ---- BLOCK A (Mouza 399 / 428)
  { block: 'A', num: '1', x: 229.5, y: 519.2, w: 128.3, h: 85.3, decimal: 49.58, dimensionsFt: `180' × 120'`, dimensionsMm: '54850 × 36575', facing: 'East', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'A', num: '2', x: 188, y: 519.2, w: 40.2, h: 20.6, decimal: 4.0, dimensionsFt: `57'-7" × 30'`, dimensionsMm: '17565 × 9140', facing: 'West', roadWidthFt: 20 },
  { block: 'A', num: '3', x: 188, y: 541, w: 40.2, h: 20.2, decimal: 4.0, dimensionsFt: `57'-7" × 30'`, dimensionsMm: '17565 × 9140', facing: 'West', roadWidthFt: 20 },
  { block: 'A', num: '4', x: 188, y: 562.5, w: 40.2, h: 20.5, decimal: 4.0, dimensionsFt: `57'-7" × 30'`, dimensionsMm: '17565 × 9140', facing: 'West', roadWidthFt: 20 },
  { block: 'A', num: '5', x: 188, y: 584.2, w: 40.2, h: 20.3, decimal: 4.0, dimensionsFt: `57'-7" × 30'`, dimensionsMm: '17565 × 9140', facing: 'West', roadWidthFt: 20 },
  // ---- BLOCK J
  { block: 'J', num: '2', x: 380.8, y: 469.2, w: 55.2, h: 34.8, decimal: 10.47, dimensionsFt: `89'-11" × 54'-5"`, dimensionsMm: '27420 × 16580', facing: 'West', roadWidthFt: 30, plotType: 'Corner', points: '380.8,469.2 435.8,481 435.8,503.8 380.8,503.8' },
  // ---- BLOCK B (Mouza 402)
  { block: 'B', num: '1', x: 380.8, y: 505.2, w: 38, h: 34.8, decimal: 6.2, dimensionsFt: `54'-5" × 49'-11"`, dimensionsMm: '16580 × 15220', facing: 'West', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'B', num: '2', x: 380.8, y: 541, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'B', num: '3', x: 380.8, y: 569.8, w: 38, h: 34.7, decimal: 6.2, dimensionsFt: `54'-5" × 49'-11"`, dimensionsMm: '16580 × 15220', facing: 'West', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'B', num: '4', x: 419.8, y: 569.8, w: 38, h: 34.7, decimal: 6.2, dimensionsFt: `54'-5" × 49'-11"`, dimensionsMm: '16580 × 15220', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'B', num: '5', x: 419.8, y: 541, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'B', num: '6', x: 419.8, y: 505.2, w: 24.7, h: 34.8, decimal: 6.2, dimensionsFt: `54'-5" × 49'-11"`, dimensionsMm: '16580 × 15220', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK C (Mouza 493)
  { block: 'C', num: '1', x: 380.8, y: 620.2, w: 38, h: 28.6, decimal: 5.2, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'C', num: '2', x: 380.8, y: 650, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'C', num: '3', x: 380.8, y: 679, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'C', num: '4', x: 380.8, y: 707.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'C', num: '5', x: 380.8, y: 736.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'C', num: '6', x: 380.8, y: 765.2, w: 38, h: 29, decimal: 5.2, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'C', num: '7', x: 419.9, y: 765.2, w: 37.9, h: 29, decimal: 5.2, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'C', num: '8', x: 419.9, y: 736.5, w: 37.9, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'C', num: '9', x: 419.9, y: 707.8, w: 37.9, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'C', num: '10', x: 419.9, y: 679, w: 37.9, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'C', num: '11', x: 419.9, y: 650, w: 37.9, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'C', num: '12', x: 435.5, y: 620.2, w: 22.3, h: 28.6, decimal: 5.2, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK F
  { block: 'F', num: '1', x: 134.5, y: 620.2, w: 38, h: 32.6, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'F', num: '2', x: 134.5, y: 653.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '3', x: 134.5, y: 682.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '4', x: 134.5, y: 711.5, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '5', x: 134.5, y: 740.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '6', x: 134.5, y: 769, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '7', x: 134.5, y: 797.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '8', x: 134.5, y: 826.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'F', num: '9', x: 134.5, y: 855.2, w: 38, h: 32.8, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'F', num: '10', x: 95.2, y: 855.2, w: 38, h: 32.8, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'F', num: '11', x: 95.2, y: 826.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '12', x: 95.2, y: 797.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '13', x: 95.2, y: 769, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '14', x: 95.2, y: 740.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '15', x: 95.2, y: 711.5, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '16', x: 95.2, y: 682.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '17', x: 95.2, y: 653.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'F', num: '18', x: 95.2, y: 620.2, w: 38, h: 32.6, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK E
  { block: 'E', num: '1', x: 231, y: 620.2, w: 34.2, h: 32.6, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'E', num: '2', x: 227.2, y: 653.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '3', x: 227.2, y: 682.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '4', x: 227.2, y: 711.5, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '5', x: 227.2, y: 740.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '6', x: 227.2, y: 769, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '7', x: 227.2, y: 797.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '8', x: 227.2, y: 826.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 20 },
  { block: 'E', num: '9', x: 227.2, y: 855.2, w: 38, h: 32.8, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'E', num: '10', x: 188, y: 855.2, w: 37.9, h: 32.8, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'E', num: '11', x: 188, y: 826.5, w: 37.9, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '12', x: 188, y: 797.8, w: 37.9, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '13', x: 188, y: 769, w: 37.9, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '14', x: 188, y: 740.2, w: 37.9, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '15', x: 188, y: 711.5, w: 37.9, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '16', x: 188, y: 682.8, w: 37.9, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '17', x: 188, y: 653.8, w: 37.9, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'E', num: '18', x: 188, y: 620.2, w: 37.9, h: 32.6, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK D
  { block: 'D', num: '1', x: 320, y: 620.2, w: 38, h: 32.6, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'East', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'D', num: '2', x: 320, y: 653.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '3', x: 320, y: 682.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '4', x: 320, y: 711.5, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '5', x: 320, y: 740.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '6', x: 320, y: 769, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '7', x: 320, y: 797.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '8', x: 320, y: 826.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'East', roadWidthFt: 30 },
  { block: 'D', num: '9', x: 320, y: 855.2, w: 38, h: 32.8, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'East', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'D', num: '10', x: 280.8, y: 855.2, w: 38, h: 32.8, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'D', num: '11', x: 280.8, y: 826.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '12', x: 280.8, y: 797.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '13', x: 280.8, y: 769, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '14', x: 280.8, y: 740.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '15', x: 280.8, y: 711.5, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '16', x: 280.8, y: 682.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '17', x: 280.8, y: 653.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16585 × 12190', facing: 'West', roadWidthFt: 20 },
  { block: 'D', num: '18', x: 280.8, y: 620.2, w: 38, h: 32.6, decimal: 5.86, dimensionsFt: `54'-5" × 46'-11"`, dimensionsMm: '16585 × 14290', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK Q (south of Mouza 391)
  { block: 'Q', num: '1', x: 330.2, y: 903.5, w: 27.8, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'Q', num: '2', x: 301.5, y: 903.5, w: 27.7, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20 },
  { block: 'Q', num: '3', x: 272.8, y: 903.5, w: 27.4, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20 },
  { block: 'Q', num: '4', x: 243.8, y: 903.5, w: 27.7, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20 },
  { block: 'Q', num: '5', x: 215, y: 903.5, w: 27.8, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20 },
  { block: 'Q', num: '6', x: 186.2, y: 903.5, w: 27.6, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20 },
  { block: 'Q', num: '7', x: 157.5, y: 903.5, w: 27.5, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20 },
  { block: 'Q', num: '8', x: 128.5, y: 903.5, w: 27.7, h: 38, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'Q', num: '9', x: 330.2, y: 945, w: 27.8, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'Q', num: '10', x: 301.5, y: 945, w: 27.7, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20 },
  { block: 'Q', num: '11', x: 272.8, y: 945, w: 27.4, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20 },
  { block: 'Q', num: '12', x: 243.8, y: 945, w: 27.7, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20 },
  { block: 'Q', num: '13', x: 215, y: 945, w: 27.8, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20 },
  { block: 'Q', num: '14', x: 186.2, y: 945, w: 27.6, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20 },
  { block: 'Q', num: '15', x: 157.5, y: 945, w: 27.5, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20 },
  { block: 'Q', num: '16', x: 128.5, y: 945, w: 27.7, h: 35.8, decimal: 5.0, dimensionsFt: `40' × 54'-5"`, dimensionsMm: '12205 × 16585', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK K (Mouza 206 / 400 / 401)
  { block: 'K', num: '1', x: 473.5, y: 627.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'K', num: '2', x: 473.5, y: 599, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20 },
  { block: 'K', num: '3', x: 473.5, y: 570, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20 },
  { block: 'K', num: '4', x: 473.5, y: 541.2, w: 38, h: 27.6, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20 },
  { block: 'K', num: '5', x: 473.5, y: 512.5, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20 },
  { block: 'K', num: '6', x: 473.5, y: 483.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20 },
  { block: 'K', num: '7', x: 473.5, y: 454.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20 },
  { block: 'K', num: '8', x: 473.5, y: 426, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'K', num: '9', x: 512.8, y: 426, w: 37.7, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'K', num: '10', x: 512.8, y: 454.8, w: 37.7, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'K', num: '11', x: 512.8, y: 483.5, w: 37.7, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'K', num: '12', x: 512.8, y: 512.5, w: 37.7, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'K', num: '13', x: 512.8, y: 541.2, w: 37.7, h: 27.6, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'K', num: '14', x: 512.8, y: 570, w: 37.7, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'K', num: '15', x: 512.8, y: 599, w: 37.7, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'K', num: '16', x: 512.8, y: 627.8, w: 37.7, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK L (Mouza 494)
  { block: 'L', num: '1', x: 474, y: 698, w: 39, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'L', num: '2', x: 514, y: 698, w: 39.8, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'L', num: '3', x: 554.8, y: 698, w: 39.4, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'L', num: '4', x: 595.5, y: 698, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'L', num: '5', x: 636.2, y: 698, w: 39.6, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'L', num: '6', x: 677, y: 698, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'L', num: '7', x: 717.5, y: 698, w: 32.5, h: 26.5, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'L', num: '8', x: 717.5, y: 670.2, w: 32.5, h: 26.6, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'L', num: '9', x: 677, y: 670.2, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'L', num: '10', x: 636.2, y: 670.2, w: 39.6, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'L', num: '11', x: 595.5, y: 670.2, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'L', num: '12', x: 554.8, y: 670.2, w: 34.7, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'L', num: '13', x: 514, y: 670.2, w: 39.8, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'L', num: '14', x: 474, y: 670.2, w: 39, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK M (Mouza 403)
  { block: 'M', num: '1', x: 473.5, y: 767.8, w: 39.5, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'M', num: '2', x: 514, y: 767.8, w: 39.8, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'M', num: '3', x: 554.8, y: 767.8, w: 39.4, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'M', num: '4', x: 595.5, y: 767.8, w: 39.5, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'M', num: '5', x: 636.2, y: 767.8, w: 39.6, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'M', num: '6', x: 677, y: 767.8, w: 39.5, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'M', num: '7', x: 717.5, y: 767.8, w: 32.5, h: 26.4, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'M', num: '8', x: 717.5, y: 740, w: 32.5, h: 26.5, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'M', num: '9', x: 677, y: 740, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'M', num: '10', x: 636.2, y: 740, w: 39.6, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'M', num: '11', x: 595.5, y: 740, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'M', num: '12', x: 554.8, y: 740, w: 39.4, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'M', num: '13', x: 514, y: 740, w: 39.8, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'M', num: '14', x: 473.5, y: 740, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK N (Mouza 406)
  { block: 'N', num: '1', x: 473.5, y: 837.4, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'N', num: '2', x: 514, y: 837.4, w: 39.8, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'N', num: '3', x: 554.8, y: 837.4, w: 39.4, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'N', num: '4', x: 595.5, y: 837.4, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'N', num: '5', x: 636.2, y: 837.4, w: 39.6, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'N', num: '6', x: 677, y: 837.4, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'N', num: '7', x: 717.5, y: 837.4, w: 32.5, h: 26.6, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'N', num: '8', x: 717.5, y: 809.8, w: 32.5, h: 26.4, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'N', num: '9', x: 677, y: 809.8, w: 39.5, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'N', num: '10', x: 636.2, y: 809.8, w: 39.6, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'N', num: '11', x: 595.5, y: 809.8, w: 39.5, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'N', num: '12', x: 554.8, y: 809.8, w: 39.4, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'N', num: '13', x: 514, y: 809.8, w: 39.8, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'N', num: '14', x: 473.5, y: 809.8, w: 39.5, h: 26.4, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK O (Mouza 405)
  { block: 'O', num: '1', x: 473.5, y: 907.2, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'O', num: '2', x: 514, y: 907.2, w: 39.8, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'O', num: '3', x: 554.8, y: 907.2, w: 39.4, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'O', num: '4', x: 595.5, y: 907.2, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'O', num: '5', x: 636.2, y: 907.2, w: 39.6, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'O', num: '6', x: 677, y: 907.2, w: 39.5, h: 26.6, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'South', roadWidthFt: 20 },
  { block: 'O', num: '7', x: 717.5, y: 907.2, w: 32.5, h: 26.6, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'South', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'O', num: '8', x: 717.5, y: 879.5, w: 32.5, h: 26.5, decimal: 5.0, dimensionsFt: `46'-6" × 56'-6"`, dimensionsMm: '14180 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'O', num: '9', x: 677, y: 879.5, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'O', num: '10', x: 636.2, y: 879.5, w: 39.6, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'O', num: '11', x: 595.5, y: 879.5, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'O', num: '12', x: 554.8, y: 879.5, w: 39.4, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'O', num: '13', x: 514, y: 879.5, w: 39.8, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20 },
  { block: 'O', num: '14', x: 473.5, y: 879.5, w: 39.5, h: 26.5, decimal: 5.0, dimensionsFt: `38'-6" × 56'-6"`, dimensionsMm: '11720 × 17230', facing: 'North', roadWidthFt: 20, plotType: 'Corner' },
  // ---- BLOCK P (Mouza 404)
  { block: 'P', num: '1', x: 380.8, y: 809.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30, plotType: 'Corner' },
  { block: 'P', num: '2', x: 380.8, y: 838.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'P', num: '3', x: 380.8, y: 867.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'P', num: '4', x: 380.8, y: 896.2, w: 38, h: 27.6, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'P', num: '5', x: 380.8, y: 925, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'P', num: '6', x: 380.8, y: 953.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'P', num: '7', x: 380.8, y: 982.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'West', roadWidthFt: 30 },
  { block: 'P', num: '9', x: 419.8, y: 809.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20, plotType: 'Corner' },
  { block: 'P', num: '10', x: 419.8, y: 838.5, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'P', num: '11', x: 419.8, y: 867.2, w: 38, h: 27.8, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'P', num: '12', x: 419.8, y: 896.2, w: 38, h: 27.6, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'P', num: '13', x: 419.8, y: 925, w: 38, h: 27.5, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'P', num: '14', x: 419.8, y: 953.8, w: 38, h: 27.7, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
  { block: 'P', num: '15', x: 419.8, y: 982.8, w: 38, h: 27.4, decimal: 5.0, dimensionsFt: `54'-5" × 40'`, dimensionsMm: '16580 × 12205', facing: 'East', roadWidthFt: 20 },
];

export function buildFlagshipCadPlots(): Plot[] {
  return PLOT_SPECS.map(makePlot);
}

// ---------------------------------------------------------------------------
// STATIC LAYERS (roads, entry plaza, markets, expansion zones, labels)
// ---------------------------------------------------------------------------
export const FLAGSHIP_STATIC_LAYERS: StaticLayoutLayer[] = [
  // Outer survey perimeter (dashed perimeter on the CAD)
  { id: 'boundary-outer', kind: 'boundary', shape: 'polygon', points: '69,192 780,192 780,1000 69,1000' },

  // ---- Main approach road outside the gate
  { id: 'road-top-approach', kind: 'road', label: 'MAIN APPROACH ROAD', shape: 'rect', x: 343, y: 231, width: 154, height: 18.5 },

  // ---- Entry neck, roundabout and spine head (30' concrete road)
  {
    id: 'road-entry-roundabout',
    kind: 'road',
    shape: 'polygon',
    points:
      '367,249.5 414,249.5 408,254 404,262 404,280 410,290 412,300 412,310 408,320 400,328 392,334 390.7,341 358.7,345 366,335 370,325 370,300 372,292 378,284 381,280 381,262 377,254',
  },
  { id: 'roundabout-main', kind: 'landmark', label: 'KANGAROO SCULPTURE', shape: 'circle', cx: 391, cy: 307, r: 9 },

  // ---- Landscape / parking / market front axis
  { id: 'front-axis-plaza', kind: 'market', label: 'LANDSCAPE, PARKING AND MARKET AREA FRONT AXIS', shape: 'rect', x: 402.5, y: 249.5, width: 60, height: 30 },
  { id: 'check-post-west', kind: 'gate', label: "CHECK POST 5'-0\" X 5'-0\"", shape: 'rect', x: 372.5, y: 279.5, width: 5.5, height: 6 },
  { id: 'check-post-east', kind: 'gate', label: "CHECK POST 5'-0\" X 5'-0\"", shape: 'rect', x: 405.8, y: 279.5, width: 5.5, height: 6 },
  { id: 'market-block-1', kind: 'market', label: 'KANGAROO MARKET BLOCK 1', shape: 'rect', x: 411, y: 280, width: 50, height: 17 },
  { id: 'kangaroo-tower', kind: 'landmark', label: 'KANGAROO TOWER', shape: 'rect', x: 437, y: 305, width: 15.5, height: 17.5 },
  { id: 'market-block-2', kind: 'market', label: 'KANGAROO MARKET BLOCK 2', shape: 'rect', x: 397, y: 330, width: 54, height: 20 },

  // ---- Concrete roads (20' and 30' with drain lines). Rect = exact CAD road fill.
  { id: 'road-01', kind: 'road', shape: 'rect', x: 80.3, y: 888.6, width: 299.7, height: 14.3 },
  { id: 'road-02', kind: 'road', shape: 'rect', x: 81, y: 605.3, width: 391.8, height: 14 },
  { id: 'road-03', kind: 'road', shape: 'rect', x: 113.5, y: 906.6, width: 14.4, height: 71 },
  { id: 'road-04', kind: 'road', shape: 'rect', x: 113.5, y: 981.2, width: 245.1, height: 10.8 },
  { id: 'road-05', kind: 'road', shape: 'rect', x: 173, y: 319.9, width: 14.4, height: 52.6 },
  { id: 'road-06', kind: 'road', shape: 'rect', x: 173, y: 376.1, width: 14.4, height: 71 },
  { id: 'road-07', kind: 'road', shape: 'rect', x: 173, y: 450.7, width: 154.8, height: 14.4 },
  { id: 'road-08', kind: 'road', shape: 'rect', x: 173, y: 468.2, width: 14.4, height: 32.6 },
  { id: 'road-09', kind: 'road', shape: 'rect', x: 173, y: 504.4, width: 207.2, height: 14.4 },
  { id: 'road-10', kind: 'road', shape: 'rect', x: 173, y: 522.4, width: 14.4, height: 79.2 },
  { id: 'road-11', kind: 'road', shape: 'rect', x: 173, y: 623.2, width: 14.4, height: 261.8 },
  { id: 'road-12', kind: 'road', shape: 'rect', x: 187.4, y: 359.9, width: 141.6, height: 12.6 },
  { id: 'road-13', kind: 'road', shape: 'rect', x: 265.8, y: 623.2, width: 14.4, height: 261.8 },
  { id: 'road-14', kind: 'road', shape: 'rect', x: 358.6, y: 623.2, width: 21.6, height: 168 },
  { id: 'road-15', kind: 'road', shape: 'rect', x: 358.6, y: 794.8, width: 408.6, height: 14.4 },
  { id: 'road-16', kind: 'road', shape: 'rect', x: 358.6, y: 906.6, width: 21.4, height: 71 },
  { id: 'road-17', kind: 'road', shape: 'rect', x: 358.6, y: 977.6, width: 21.4, height: 14.4 },
  { id: 'road-18', kind: 'road', shape: 'rect', x: 358.6, y: 992, width: 21.4, height: 27.2 },
  { id: 'road-19', kind: 'road', shape: 'rect', x: 358.7, y: 339, width: 32, height: 118.8 },
  { id: 'road-20', kind: 'road', shape: 'rect', x: 381.1, y: 263.4, width: 21.6, height: 15.2 },
  { id: 'road-21', kind: 'road', shape: 'rect', x: 458.4, y: 408.8, width: 14.4, height: 193 },
  { id: 'road-22', kind: 'road', shape: 'rect', x: 458.4, y: 622.9, width: 14.4, height: 32.3 },
  { id: 'road-23', kind: 'road', shape: 'rect', x: 458.4, y: 655.2, width: 14.4, height: 66.2 },
  { id: 'road-24', kind: 'road', shape: 'rect', x: 458.4, y: 655.9, width: 308.8, height: 13.8 },
  { id: 'road-25', kind: 'road', shape: 'rect', x: 458.4, y: 725, width: 308.8, height: 14.3 },
  { id: 'road-26', kind: 'road', shape: 'rect', x: 458.4, y: 742.9, width: 14.4, height: 48.3 },
  { id: 'road-27', kind: 'road', shape: 'rect', x: 458.4, y: 812.9, width: 14.4, height: 48 },
  { id: 'road-28', kind: 'road', shape: 'rect', x: 458.4, y: 864.5, width: 308.8, height: 14.4 },
  { id: 'road-29', kind: 'road', shape: 'rect', x: 458.4, y: 882.5, width: 14.4, height: 48.2 },
  { id: 'road-30', kind: 'road', shape: 'rect', x: 458.4, y: 934.3, width: 308.8, height: 14.4 },
  { id: 'road-31', kind: 'road', shape: 'rect', x: 458.4, y: 948.7, width: 14.4, height: 70.5 },
  { id: 'road-32', kind: 'road', shape: 'rect', x: 551.2, y: 408.8, width: 14.4, height: 247.1 },

  // Drawn AFTER the roads: the expansion zones sit on top of the 30' spine head in the CAD.
  {
    id: 'commercial-expansion-1',
    kind: 'expansion',
    label: 'FUTURE EXPANSION FOR THE COMMERCIAL MARKET - 1',
    shape: 'polygon',
    points: '367,349.5 357.8,459.5 334,455.2 328.5,451.8 329.8,359.8 332.8,355',
  },
  {
    id: 'commercial-expansion-2',
    kind: 'expansion',
    label: 'FUTURE EXPANSION FOR THE COMMERCIAL MARKET - 2',
    sublabel: 'AREA = 6147.99 sq.m (66176.42 sq.ft) • Mouza 398',
    shape: 'polygon',
    points: '390.5,348.5 452.2,349.5 458.2,354.8 462.8,374.5 454.5,455 445,481.2 380.8,467.8',
  },

  // ---- Block labels (exact PDF positions)
  { id: 'lbl-i', kind: 'label', label: 'BLOCK "I"', shape: 'text', x: 202.5, y: 445 },
  { id: 'lbl-g', kind: 'label', label: 'BLOCK "G"', shape: 'text', x: 163.3, y: 456.5 },
  { id: 'lbl-h', kind: 'label', label: 'BLOCK "H"', shape: 'text', x: 203.5, y: 501 },
  { id: 'lbl-j', kind: 'label', label: 'BLOCK "J"', shape: 'text', x: 395, y: 462 },
  { id: 'lbl-a', kind: 'label', label: 'BLOCK "A"', shape: 'text', x: 336.5, y: 600 },
  { id: 'lbl-b', kind: 'label', label: 'BLOCK "B"', shape: 'text', x: 395, y: 600 },
  { id: 'lbl-f', kind: 'label', label: 'BLOCK "F"', shape: 'text', x: 151, y: 624 },
  { id: 'lbl-e', kind: 'label', label: 'BLOCK "E"', shape: 'text', x: 243.5, y: 624 },
  { id: 'lbl-d', kind: 'label', label: 'BLOCK "D"', shape: 'text', x: 336.5, y: 624 },
  { id: 'lbl-c', kind: 'label', label: 'BLOCK "C"', shape: 'text', x: 395.5, y: 624 },
  { id: 'lbl-k', kind: 'label', label: 'BLOCK "K"', shape: 'text', x: 490, y: 651 },
  { id: 'lbl-l', kind: 'label', label: 'BLOCK "L"', shape: 'text', x: 490, y: 674 },
  { id: 'lbl-m', kind: 'label', label: 'BLOCK "M"', shape: 'text', x: 490, y: 744 },
  { id: 'lbl-n', kind: 'label', label: 'BLOCK "N"', shape: 'text', x: 490, y: 814 },
  { id: 'lbl-o', kind: 'label', label: 'BLOCK "O"', shape: 'text', x: 490, y: 884 },
  { id: 'lbl-p', kind: 'label', label: 'BLOCK "P"', shape: 'text', x: 394, y: 814 },
  { id: 'lbl-q', kind: 'label', label: 'BLOCK "Q"', shape: 'text', x: 343, y: 906 },
  { id: 'lbl-north', kind: 'label', label: 'NORTH', shape: 'text', x: 738, y: 214 },
];

export const SEED_PROJECTS: Project[] = [
  {
    id: FLAGSHIP_PROJECT_ID,
    slug: 'kangroos-estate-flagship',
    name: 'Kangroos Estate',
    tagline: 'A premium gated residential development in Kharagpur.',
    location: 'Near Changuail, Digra, Kharagpur, West Bengal 721301',
    latitude: 22.3203091,
    longitude: 87.369895,
    total_area_label: 'Blocks A–Q • 1:1200 Master Layout Plan',
    price_range_label: 'Contact for Current Pricing',
    description:
      'Kangroos Estate is a gated residential community located near Changuail, Digra, Kharagpur. Planned on a 1:1200 scale layout featuring 30-ft and 20-ft concrete roads with drain lines, twin entrance check posts, Kangaroo Market commercial hub, underground drainage and electric lines, clubhouse, 24×7 CCTV security, pharmacy access, and a society temple area.',
    amenities: [
      'Gated Society Layout with Twin 5\'×5\' Check Posts',
      '30-ft and 20-ft Concrete Roads with Drain Lines',
      'Underground Drainage & Electric Lines',
      'Commercial Market Hub (Kangaroo Market Blocks 1 & 2)',
      'Clubhouse & Amenities',
      '24×7 CCTV Security & 24×7 Pharmacy Availability',
      'Temple Area for the Society',
    ],
    landmarks: [
      { name: 'Schools (KV / St Agnes / Sacred Heart / Griffins)', distance: '~5 km', drive_time: 'Approx. 10 mins' },
      { name: 'Kharagpur Railway Station', distance: '~6 km', drive_time: 'Approx. 15 mins' },
      { name: 'Railway Main Hospital / Chandmari Hospital', distance: '~6 km', drive_time: 'Approx. 15 mins' },
      { name: 'IIT Kharagpur / Hijli Station', distance: '~8 km', drive_time: 'Approx. 20 mins' },
    ],
    status: 'published',
    is_demo: false,
    cover_image_url: '/images/cad-blueprint-hero.svg',
    images: [
      {
        id: 'img-1',
        project_id: FLAGSHIP_PROJECT_ID,
        image_url: '/images/cad-blueprint-hero.svg',
        caption: '1:1200 Master Layout Plan — Blocks A through Q',
        sort_order: 1,
      },
      {
        id: 'img-2',
        project_id: FLAGSHIP_PROJECT_ID,
        image_url: '/images/infrastructure-study.svg',
        caption: '30-ft & 20-ft Concrete Roads with Underground Drainage & Electric Lines',
        sort_order: 2,
      },
      {
        id: 'img-3',
        project_id: FLAGSHIP_PROJECT_ID,
        image_url: '/images/elevation-study.svg',
        caption: 'House Construction, Elevations & Design Coordination',
        sort_order: 3,
      },
    ],
    created_at: '2026-01-15T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  },
];

export const SEED_LAYOUTS: PlotLayout[] = [
  {
    id: FLAGSHIP_LAYOUT_ID,
    project_id: FLAGSHIP_PROJECT_ID,
    title: 'Kangroos Estate — Master Layout Plan (Blocks A–Q)',
    scale_label: '1:1200',
    viewbox: VIEWBOX,
    background_image_url: null,
    static_layers: FLAGSHIP_STATIC_LAYERS,
    version: 3,
    updated_at: '2026-12-07T00:00:00.000Z',
  },
];
