/**
 * cat.js — hand-drawn SVG art in the app palette.
 *
 * Three exports:
 *   createCatBank()  — Practice 1: a cat beside a piggy bank that fills with coins
 *   createCatHouse() — Practice 2: a six-stage house the cat builds
 *   createRunnerCat()— Learn 4: a small running cat for the obstacle game
 */

import { svg, el } from '../lib/dom.js';

const INK = '#092328';
const DEEP = '#12544F';
const GREEN = '#2A835F';
const MINT = '#8BBB92';
const CREAM = '#F4F7F2';
const GOLD = '#E8B84B';

/* ------------------------------------------------------------------ *
 * Shared cat body
 * ------------------------------------------------------------------ */

/**
 * A sitting cat. Returns the <g> plus references to the parts we animate.
 */
function sittingCat({ x = 0, y = 0, scale = 1 } = {}) {
  const leftPupil = svg('circle', { cx: 40, cy: 40, r: 3.4, fill: INK });
  const rightPupil = svg('circle', { cx: 60, cy: 40, r: 3.4, fill: INK });
  const mouth = svg('path', {
    d: 'M50 48 q-4 5 -8 1 M50 48 q4 5 8 1',
    fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round',
  });

  const tail = svg('path', {
    d: 'M74 82 q18 -4 14 -22 q-3 -13 -14 -10',
    fill: 'none', stroke: GREEN, 'stroke-width': 7, 'stroke-linecap': 'round',
  });

  const group = svg('g', { transform: `translate(${x} ${y}) scale(${scale})` }, [
    tail,
    // body
    svg('path', {
      d: 'M50 30 c-16 0 -26 12 -26 30 c0 16 8 26 26 26 c18 0 26 -10 26 -26 c0 -18 -10 -30 -26 -30 z',
      fill: GREEN,
    }),
    // belly
    svg('ellipse', { cx: 50, cy: 68, rx: 14, ry: 15, fill: MINT, opacity: 0.55 }),
    // ears
    svg('path', { d: 'M30 33 l-4 -18 l17 9 z', fill: GREEN }),
    svg('path', { d: 'M70 33 l4 -18 l-17 9 z', fill: GREEN }),
    svg('path', { d: 'M32 30 l-2 -10 l9 5 z', fill: MINT, opacity: 0.7 }),
    svg('path', { d: 'M68 30 l2 -10 l-9 5 z', fill: MINT, opacity: 0.7 }),
    // eyes
    svg('ellipse', { cx: 40, cy: 40, rx: 6, ry: 6.6, fill: CREAM }),
    svg('ellipse', { cx: 60, cy: 40, rx: 6, ry: 6.6, fill: CREAM }),
    leftPupil,
    rightPupil,
    svg('circle', { cx: 41.4, cy: 38.4, r: 1.2, fill: CREAM }),
    svg('circle', { cx: 61.4, cy: 38.4, r: 1.2, fill: CREAM }),
    // nose + mouth
    svg('path', { d: 'M50 46 l-3.4 -3 h6.8 z', fill: GOLD }),
    mouth,
    // whiskers
    svg('path', {
      d: 'M28 45 h-10 M28 50 h-11 M72 45 h10 M72 50 h11',
      stroke: MINT, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.75,
    }),
    // paws
    svg('ellipse', { cx: 40, cy: 84, rx: 8, ry: 5, fill: MINT }),
    svg('ellipse', { cx: 60, cy: 84, rx: 8, ry: 5, fill: MINT }),
  ]);

  return { group, leftPupil, rightPupil, mouth, tail };
}

/* ------------------------------------------------------------------ *
 * Practice 1 — cat + piggy bank
 * ------------------------------------------------------------------ */

/**
 * Cat standing next to a jar that fills with coins.
 * @param {{total: number}} options total coins possible (sets jar capacity)
 * @returns {{node, addCoin(index), setCount(n), celebrate(), disappoint()}}
 */
export function createCatBank({ total = 5 } = {}) {
  const cat = sittingCat({ x: 6, y: 24, scale: 0.92 });
  const coinLayer = svg('g', {});
  const sparkleLayer = svg('g', {});

  // Coin resting spots inside the jar, filling bottom-up.
  const slots = [];
  const jarLeft = 118;
  const jarWidth = 62;
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / 2);
    const isOdd = i % 2 === 1;
    const inRow = total - row * 2 === 1 ? 1 : 2;
    slots.push({
      x: inRow === 1
        ? jarLeft + jarWidth / 2
        : jarLeft + jarWidth / 2 + (isOdd ? 13 : -13),
      y: 116 - row * 17,
    });
  }

  const jarBody = svg('path', {
    d: `M${jarLeft} 62 h${jarWidth} v50 q0 14 -14 14 h-34 q-14 0 -14 -14 z`,
    fill: DEEP, stroke: MINT, 'stroke-width': 2.4, opacity: 0.92,
  });

  const node = svg('svg', {
    viewBox: '0 0 200 140',
    width: '100%',
    role: 'img',
    'aria-label': 'A cat beside a coin jar',
    style: 'max-width: 320px; margin: 0 auto;',
  }, [
    // ground shadow
    svg('ellipse', { cx: 100, cy: 130, rx: 84, ry: 7, fill: INK, opacity: 0.45 }),
    cat.group,
    jarBody,
    // jar rim
    svg('rect', { x: jarLeft - 5, y: 54, width: jarWidth + 10, height: 11, rx: 5, fill: MINT }),
    // jar highlight
    svg('path', {
      d: `M${jarLeft + 9} 72 v34`, stroke: CREAM, 'stroke-width': 3,
      'stroke-linecap': 'round', opacity: 0.22,
    }),
    coinLayer,
    sparkleLayer,
  ]);

  let count = 0;

  function makeCoin(slot, animate) {
    const coin = svg('g', { opacity: animate ? 0 : 1 }, [
      svg('ellipse', { cx: 0, cy: 0, rx: 11, ry: 10, fill: GOLD }),
      svg('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 6.6, fill: 'none', stroke: INK, 'stroke-width': 1.4, opacity: 0.45 }),
      svg('text', {
        x: 0, y: 3.6, 'text-anchor': 'middle',
        'font-size': 9, 'font-weight': 'bold', fill: INK,
        'font-family': '"Noto Sans SC", sans-serif',
      }, '元'),
    ]);
    coin.setAttribute('transform', `translate(${slot.x} ${animate ? -20 : slot.y})`);
    coinLayer.appendChild(coin);

    if (animate) {
      // Drop the coin into the jar.
      requestAnimationFrame(() => {
        coin.setAttribute('opacity', '1');
        coin.style.transition = 'transform 0.55s cubic-bezier(0.5, 0, 0.75, 0.3)';
        coin.setAttribute('transform', `translate(${slot.x} ${slot.y})`);
      });
    }
    return coin;
  }

  function sparkle() {
    const star = svg('path', {
      d: 'M150 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z',
      fill: GOLD, opacity: 0,
    });
    sparkleLayer.appendChild(star);
    star.style.transition = 'opacity 0.3s ease, transform 0.6s ease';
    requestAnimationFrame(() => {
      star.setAttribute('opacity', '1');
      star.style.transform = 'translateY(-18px) scale(1.3)';
    });
    setTimeout(() => {
      star.setAttribute('opacity', '0');
      setTimeout(() => star.remove(), 320);
    }, 460);
  }

  return {
    node,

    /** Drop one coin in, with animation. */
    addCoin() {
      if (count >= total) return;
      makeCoin(slots[count], true);
      count += 1;
      sparkle();
      // Happy blink.
      cat.leftPupil.setAttribute('r', '4.2');
      cat.rightPupil.setAttribute('r', '4.2');
      setTimeout(() => {
        cat.leftPupil.setAttribute('r', '3.4');
        cat.rightPupil.setAttribute('r', '3.4');
      }, 420);
    },

    /** Set the coin count with no animation (used when restoring a view). */
    setCount(n) {
      while (coinLayer.firstChild) coinLayer.removeChild(coinLayer.firstChild);
      count = Math.max(0, Math.min(total, n));
      for (let i = 0; i < count; i++) makeCoin(slots[i], false);
    },

    /** A missed question: the cat's tail droops briefly. */
    disappoint() {
      cat.tail.setAttribute('d', 'M74 82 q16 6 20 -4');
      cat.mouth.setAttribute('d', 'M46 52 q4 -4 8 0');
      setTimeout(() => {
        cat.tail.setAttribute('d', 'M74 82 q18 -4 14 -22 q-3 -13 -14 -10');
        cat.mouth.setAttribute('d', 'M50 48 q-4 5 -8 1 M50 48 q4 5 8 1');
      }, 900);
    },

    get count() { return count; },
  };
}

/* ------------------------------------------------------------------ *
 * Practice 2 — cat house, six build stages
 * ------------------------------------------------------------------ */

/**
 * A house that gains one piece per correct answer and loses one per mistake.
 * @param {{stages?: number}} options
 * @returns {{node, setStage(n, opts), shake(), stage}}
 */
export function createCatHouse({ stages = 6 } = {}) {
  // Each stage is a group revealed in order.
  const foundation = svg('g', {}, [
    svg('rect', { x: 42, y: 116, width: 116, height: 12, rx: 3, fill: DEEP, stroke: MINT, 'stroke-width': 2 }),
    svg('path', {
      d: 'M52 122 h12 M76 122 h12 M100 122 h12 M124 122 h12',
      stroke: MINT, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.6,
    }),
  ]);

  const walls = svg('g', {}, [
    svg('rect', { x: 52, y: 62, width: 96, height: 56, rx: 4, fill: DEEP, stroke: MINT, 'stroke-width': 2.4 }),
    svg('path', { d: 'M52 78 h96 M52 96 h96', stroke: MINT, 'stroke-width': 1.4, opacity: 0.32 }),
  ]);

  const roof = svg('g', {}, [
    svg('path', {
      d: 'M44 64 L100 26 L156 64 z',
      fill: GREEN, stroke: MINT, 'stroke-width': 2.4, 'stroke-linejoin': 'round',
    }),
    svg('path', { d: 'M100 26 L100 64', stroke: MINT, 'stroke-width': 1.6, opacity: 0.4 }),
  ]);

  const door = svg('g', {}, [
    svg('path', {
      d: 'M84 118 v-28 a16 16 0 0 1 32 0 v28 z',
      fill: INK, stroke: MINT, 'stroke-width': 2.2,
    }),
    svg('circle', { cx: 110, cy: 104, r: 2.6, fill: GOLD }),
  ]);

  const windowPiece = svg('g', {}, [
    svg('rect', { x: 58, y: 74, width: 20, height: 20, rx: 3, fill: GOLD, opacity: 0.85, stroke: MINT, 'stroke-width': 2 }),
    svg('path', { d: 'M68 74 v20 M58 84 h20', stroke: DEEP, 'stroke-width': 1.8 }),
    svg('rect', { x: 122, y: 74, width: 20, height: 20, rx: 3, fill: GOLD, opacity: 0.85, stroke: MINT, 'stroke-width': 2 }),
    svg('path', { d: 'M132 74 v20 M122 84 h20', stroke: DEEP, 'stroke-width': 1.8 }),
  ]);

  const chimney = svg('g', {}, [
    svg('rect', { x: 124, y: 34, width: 16, height: 24, rx: 2, fill: DEEP, stroke: MINT, 'stroke-width': 2 }),
    svg('rect', { x: 121, y: 30, width: 22, height: 7, rx: 2, fill: MINT }),
    svg('path', {
      d: 'M132 28 q6 -8 0 -14 q-6 -7 2 -12',
      fill: 'none', stroke: MINT, 'stroke-width': 3,
      'stroke-linecap': 'round', opacity: 0.55,
    }),
  ]);

  const pieces = [foundation, walls, roof, door, windowPiece, chimney].slice(0, stages);
  const labels = ['foundation', 'walls', 'roof', 'door', 'windows', 'chimney'].slice(0, stages);

  for (const piece of pieces) {
    piece.style.transition = 'opacity 0.4s ease, transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)';
    piece.style.transformOrigin = '100px 120px';
    piece.setAttribute('opacity', '0');
    piece.style.transform = 'translateY(-18px) scale(0.9)';
  }

  const cat = sittingCat({ x: 148, y: 62, scale: 0.52 });
  const rubble = svg('g', { opacity: 0 }, [
    svg('path', { d: 'M64 112 l10 -8 l8 8 z', fill: MINT, opacity: 0.6 }),
    svg('path', { d: 'M118 114 l9 -7 l7 7 z', fill: MINT, opacity: 0.45 }),
    svg('circle', { cx: 92, cy: 110, r: 4, fill: MINT, opacity: 0.5 }),
  ]);

  const houseGroup = svg('g', {}, [...pieces, rubble]);

  const node = svg('svg', {
    viewBox: '0 0 200 140',
    width: '100%',
    role: 'img',
    'aria-label': 'A house being built for the cat',
    style: 'max-width: 340px; margin: 0 auto;',
  }, [
    svg('ellipse', { cx: 100, cy: 132, rx: 82, ry: 6, fill: INK, opacity: 0.5 }),
    houseGroup,
    cat.group,
  ]);

  let stage = 0;

  function render() {
    pieces.forEach((piece, i) => {
      const visible = i < stage;
      piece.setAttribute('opacity', visible ? '1' : '0');
      piece.style.transform = visible ? 'translateY(0) scale(1)' : 'translateY(-18px) scale(0.9)';
    });
    node.setAttribute(
      'aria-label',
      stage === 0
        ? 'Empty plot — no part of the house is built yet'
        : `House built up to the ${labels[stage - 1]} (${stage} of ${stages} parts)`,
    );
  }

  render();

  return {
    node,

    /** Move to an absolute stage. `collapse: true` plays the rubble flash. */
    setStage(next, { collapse = false } = {}) {
      const clamped = Math.max(0, Math.min(stages, next));
      const wentDown = clamped < stage;
      stage = clamped;
      render();

      if (collapse || wentDown) {
        rubble.setAttribute('opacity', '1');
        houseGroup.classList.add('is-collapsing');
        setTimeout(() => {
          rubble.setAttribute('opacity', '0');
          houseGroup.classList.remove('is-collapsing');
        }, 620);
      }
    },

    /** Shake without changing the stage. */
    shake() {
      houseGroup.classList.remove('is-collapsing');
      void houseGroup.getBoundingClientRect();
      houseGroup.classList.add('is-collapsing');
      setTimeout(() => houseGroup.classList.remove('is-collapsing'), 620);
    },

    get stage() { return stage; },
    get stages() { return stages; },
    stageLabel: (n) => labels[n - 1] || '',
  };
}

/* ------------------------------------------------------------------ *
 * Learn 4 — running cat for the obstacle game
 * ------------------------------------------------------------------ */

/**
 * A compact side-view cat for the runner. The wrapper div is positioned by the
 * game loop; the SVG only handles the pose.
 */
export function createRunnerCat() {
  const frontLeg = svg('path', {
    d: 'M36 46 v12', stroke: GREEN, 'stroke-width': 7, 'stroke-linecap': 'round',
  });
  const backLeg = svg('path', {
    d: 'M18 46 v12', stroke: GREEN, 'stroke-width': 7, 'stroke-linecap': 'round',
  });
  const tail = svg('path', {
    d: 'M8 34 q-8 -4 -6 -14',
    fill: 'none', stroke: GREEN, 'stroke-width': 5, 'stroke-linecap': 'round',
  });

  const art = svg('svg', {
    viewBox: '0 0 56 62',
    width: 56, height: 62,
    'aria-hidden': 'true',
  }, [
    tail,
    backLeg,
    frontLeg,
    // body
    svg('ellipse', { cx: 24, cy: 38, rx: 18, ry: 11, fill: GREEN }),
    svg('ellipse', { cx: 24, cy: 41, rx: 12, ry: 6, fill: MINT, opacity: 0.5 }),
    // head
    svg('circle', { cx: 41, cy: 26, r: 11, fill: GREEN }),
    svg('path', { d: 'M33 19 l-2 -10 l9 5 z', fill: GREEN }),
    svg('path', { d: 'M47 18 l4 -9 l-8 3 z', fill: GREEN }),
    // face
    svg('circle', { cx: 45, cy: 25, r: 2.6, fill: CREAM }),
    svg('circle', { cx: 45.6, cy: 25, r: 1.5, fill: INK }),
    svg('path', { d: 'M51 28 l-3.5 -2.4 v4.8 z', fill: GOLD }),
    svg('path', {
      d: 'M50 33 h6 M50 30 h6', stroke: MINT, 'stroke-width': 1.2,
      'stroke-linecap': 'round', opacity: 0.7,
    }),
  ]);

  const node = el('div.runner-cat', art);

  return {
    node,
    /** Tuck the legs for a jump. */
    setJumping(jumping) {
      node.classList.toggle('is-jumping', jumping);
      frontLeg.setAttribute('d', jumping ? 'M36 46 l6 6' : 'M36 46 v12');
      backLeg.setAttribute('d', jumping ? 'M18 46 l-6 6' : 'M18 46 v12');
    },
    /** Flash red on a hit. */
    flashHit() {
      node.classList.remove('is-hit');
      void node.offsetWidth;
      node.classList.add('is-hit');
      setTimeout(() => node.classList.remove('is-hit'), 500);
    },
  };
}
