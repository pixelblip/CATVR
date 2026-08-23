/* global AFRAME, THREE */

(function () {
  const TMP_V1 = new THREE.Vector3();
  const TMP_V2 = new THREE.Vector3();
  const TMP_V3 = new THREE.Vector3();
  const TMP_M4 = new THREE.Matrix4();
  const BOX = new THREE.Box3();

  const AudioBus = {
    ctx: null,
    unlock: function () {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
  };
  window.addEventListener('pointerdown', function () { AudioBus.unlock(); }, true);
  window.addEventListener('keydown', function () { AudioBus.unlock(); }, true);

  function furTexture(kind) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const black = kind === 'black';
    g.fillStyle = black ? '#1a1614' : '#8e99a4';
    g.fillRect(0, 0, 512, 512);
    const img = g.getImageData(0, 0, 512, 512);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * (black ? 14 : 18);
      if (black) {
        d[i] = Math.max(0, Math.min(255, 26 + n));
        d[i + 1] = Math.max(0, Math.min(255, 22 + n));
        d[i + 2] = Math.max(0, Math.min(255, 20 + n));
      } else {
        d[i] = Math.max(0, Math.min(255, 142 + n));
        d[i + 1] = Math.max(0, Math.min(255, 153 + n));
        d[i + 2] = Math.max(0, Math.min(255, 164 + n + 6));
      }
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function mat(color, extras) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: color,
      roughness: 0.78,
      metalness: 0.02
    }, extras || {}));
  }

  const SPOTS = {
    box: new THREE.Vector3(1.55, 0, -1.55),
    sun: new THREE.Vector3(-1.45, 0, -2.15),
    yarn: new THREE.Vector3(0.85, 0, -1.15),
    rug: new THREE.Vector3(0.15, 0, -1.2),
    postA: new THREE.Vector3(-2.45, 0, -0.15),
    postB: new THREE.Vector3(2.6, 0, -1.85),
    climb: new THREE.Vector3(-3.25, 0, -2.45),
    hole: new THREE.Vector3(-3.55, 0, -2.7),
    food: new THREE.Vector3(-0.95, 0, -2.25),
    water: new THREE.Vector3(-0.62, 0, -2.25),
    nip: new THREE.Vector3(1.15, 0, -2.05),
    fish: new THREE.Vector3(0.05, 0, -2.55)
  };

  const CLIMB_PATH = [
    // Feet on each platform / shelf (tops of tree pads + wall ledge)
    new THREE.Vector3(-3.4, 0.64, -2.52),
    new THREE.Vector3(-3.4, 1.34, -2.72),
    new THREE.Vector3(-3.4, 1.96, -2.84),
    new THREE.Vector3(-3.35, 2.61, -3.02),
    new THREE.Vector3(-1.85, 2.61, -3.08),
    new THREE.Vector3(0.0, 2.61, -3.08),
    new THREE.Vector3(1.85, 2.61, -3.08),
    new THREE.Vector3(3.35, 2.61, -3.08),
    new THREE.Vector3(3.55, 2.61, -1.35)
  ];

  const CUSHION_SPOTS = [
    new THREE.Vector3(-0.26, 0.6, 0.1),
    new THREE.Vector3(0.28, 0.6, 0.06)
  ];

  const EYE_POS = new THREE.Vector3(0, 0.96, 0.1);

  const TRICK_LINES = {
    loaf: 'Loaf mode. She is bread now.',
    stretch: 'The long stretch. Yoga, but with murder mittens.',
    groom: 'Washing her face. You do not exist.',
    flop: 'Dramatic flop. The floor personally offended her.',
    stare: 'Staring at nothing. Or a ghost. You will never know.',
    zoom: 'ZOOMIES',
    pounce: 'Pouncing an invisible bug. It had it coming.',
    sleep: 'Illegal nap in a sunbeam.',
    birdwatch: 'Bird tax. Paying it through the window.',
    knead: 'Making biscuits. You are the dough.',
    headbutt: 'Boop tax. Pay up.',
    box: 'If I fits, I sits.',
    scratch: 'Sharpening the murder mittens.',
    roll: 'Belly on display. This is a trap.',
    sunloaf: 'Claiming the warm patch. Mine.',
    yarn: 'The ball moved. This is war.',
    climb: 'Parkour. The wall is a personal highway.',
    post: 'The official scratch post. For once.',
    chase: 'MOUSE. This is not a drill.',
    eyecontact: 'Hello. I have chosen your face.',
    liplick: 'A thoughtful lick. Plans are forming.',
    eat: 'Crunch crunch. Very serious business.',
    drink: 'Lap lap lap. Hydration, but make it cute.',
    wand: 'The fluff lives. It must die.',
    belly: 'Belly up. Tickle at your own risk.',
    catnip: 'The green stuff. She has left the atmosphere.',
    slowblink: 'Slow blink. That is I love you in cat.',
    tilt: 'Head tilt. Recalculating your entire existence.',
    blep: 'Blep. Brain: optional.',
    sniff: 'Sniffing the air. News, probably.',
    fishwatch: 'Fish. In a bowl. This is unacceptable.',
    carpetpaw: 'Murder mittens on the carpet. Something must die.',
    chasebuddy: 'Tag. You are it. Run.',
    flee: 'Being chased. Dignity optional.',
    wrestle: 'Wrestle club. No rules. All fluff.',
    groombuddy: 'Allogrooming. Friendship tax paid in spit.',
    starebuddy: 'Staring contest. First blink loses the couch.',
    batbuddy: 'Bat-bat. Soft paws, loud opinions.',
    fight: 'HISS. Swipe. That was NOT for you.',
    cushionnap: 'Sofa claim. Eyes closed. Tail still talking.',
    tummyup: 'Legs in the air. Staring at you. Pay the tummy tax.',
    tailflap: 'Sitting. Staring. Tail thumping the carpet. Judging.',
    loaf: 'Loaf mode. She is bread now.',
    stretch: 'The long stretch. Yoga, but with murder mittens.',
    groom: 'Washing her face. You do not exist.',
    flop: 'Dramatic flop. The floor personally offended her.',
    stare: 'Staring at nothing. Or a ghost. You will never know.',
    zoom: 'ZOOMIES',
    pounce: 'Pouncing an invisible bug. It had it coming.',
    birdwatch: 'Bird tax. Paying it through the window.',
    knead: 'Making biscuits. You are the dough.',
    headbutt: 'Boop tax. Pay up.',
    sunloaf: 'Claiming the warm patch. Mine.',
    liplick: 'A thoughtful lick. Plans are forming.',
    slowblink: 'Slow blink. That is I love you in cat.'
  };

  function makeCanvasTex(draw, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size || 512;
    draw(c.getContext('2d'), c.width);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  AFRAME.registerComponent('proc-tex', {
    schema: { kind: { type: 'string', default: 'wood' } },
    init: function () {
      const kind = this.data.kind;
      let tex = null;
      let repeat = new THREE.Vector2(1, 1);
      if (kind === 'wood') {
        tex = makeCanvasTex(function (g, n) {
          const planks = 10;
          const pw = n / planks;
          for (let i = 0; i < planks; i++) {
            const light = 46 + ((i * 17) % 9);
            g.fillStyle = 'hsl(28, 36%, ' + light + '%)';
            g.fillRect(i * pw, 0, pw - 3, n);
            g.fillStyle = 'rgba(70, 40, 20, 0.18)';
            g.fillRect((i + 1) * pw - 3, 0, 3, n);
            for (let y = 0; y < n; y += 7) {
              g.fillStyle = 'rgba(90, 50, 25, ' + (0.04 + ((i * y) % 5) * 0.01) + ')';
              g.fillRect(i * pw + 4, y, pw - 10, 2);
            }
          }
        }, 1024);
        repeat.set(2, 2);
      } else if (kind === 'plaster') {
        tex = makeCanvasTex(function (g, n) {
          g.fillStyle = '#f5f5f5';
          g.fillRect(0, 0, n, n);
          const img = g.getImageData(0, 0, n, n);
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            const v = (Math.random() - 0.5) * 8;
            d[i] += v; d[i + 1] += v; d[i + 2] += v;
          }
          g.putImageData(img, 0, 0);
        }, 256);
        repeat.set(2, 1);
      } else if (kind === 'sisal') {
        tex = makeCanvasTex(function (g, n) {
          g.fillStyle = '#c4a06a';
          g.fillRect(0, 0, n, n);
          for (let x = 0; x < n; x += 3) {
            g.fillStyle = x % 6 === 0 ? '#a88850' : '#d4b07a';
            g.fillRect(x, 0, 2, n);
          }
        }, 256);
        repeat.set(1, 2);
      } else if (kind === 'rug') {
        tex = makeCanvasTex(function (g, n) {
          g.fillStyle = '#c4b49a';
          g.fillRect(0, 0, n, n);
          const img = g.getImageData(0, 0, n, n);
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            const nse = (Math.random() - 0.5) * 16;
            d[i] = Math.max(0, Math.min(255, 196 + nse));
            d[i + 1] = Math.max(0, Math.min(255, 180 + nse));
            d[i + 2] = Math.max(0, Math.min(255, 154 + nse));
          }
          g.putImageData(img, 0, 0);
        }, 256);
      }
      if (!tex) return;
      tex.repeat.copy(repeat);
      const apply = function () {
        const mesh = this.el.getObject3D('mesh');
        if (!mesh || !mesh.material) return;
        mesh.material.map = tex;
        mesh.material.needsUpdate = true;
      }.bind(this);
      if (this.el.getObject3D('mesh')) apply();
      else this.el.addEventListener('object3dset', apply);
    }
  });

  AFRAME.registerComponent('outdoor-tree', {
    init: function () {
      const root = this.el.object3D;
      const bark = new THREE.MeshStandardMaterial({ color: 0x6a4328, roughness: 0.92 });
      const leafA = new THREE.MeshStandardMaterial({ color: 0x3d8a3a, roughness: 0.86 });
      const leafB = new THREE.MeshStandardMaterial({ color: 0x54a34c, roughness: 0.86 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 2.3, 8), bark);
      trunk.position.y = 1.15;
      trunk.castShadow = true;
      root.add(trunk);
      [[0, 2.45, 0, 1.2], [-0.75, 2.15, 0.25, 0.78], [0.7, 2.2, -0.2, 0.72], [0.1, 2.95, 0.15, 0.82], [-0.35, 2.6, -0.55, 0.68], [0.45, 2.55, 0.5, 0.62]].forEach(function (c, i) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(c[3], 10, 8), i % 2 ? leafB : leafA);
        s.position.set(c[0], c[1], c[2]);
        s.castShadow = true;
        root.add(s);
      });
    }
  });

  AFRAME.registerComponent('house-plant', {
    schema: { kind: { type: 'string', default: 'monstera' } },
    init: function () {
      const g = new THREE.Group();
      const kind = this.data.kind;
      this.addPot(g, kind);
      if (kind === 'snake') this.addSnake(g);
      else if (kind === 'fern') this.addFern(g);
      else if (kind === 'succulent') this.addSucculent(g);
      else this.addMonstera(g);
      this.el.setObject3D('mesh', g);
    },
    addPot: function (g, kind) {
      const tall = kind === 'succulent' ? 0.09 : (kind === 'snake' ? 0.14 : 0.15);
      const r = kind === 'succulent' ? 0.075 : (kind === 'snake' ? 0.11 : 0.13);
      const glaze = {
        monstera: 0xc45a4a,
        snake: 0x3a3a3c,
        fern: 0x8a5a38,
        succulent: 0xd8c4a0
      }[kind] || 0x8a5a38;
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 1.06, r * 0.82, tall, 14),
        new THREE.MeshStandardMaterial({ color: glaze, roughness: 0.42 })
      );
      pot.position.y = tall * 0.5;
      pot.castShadow = true;
      pot.receiveShadow = true;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.02, 0.008, 8, 16),
        new THREE.MeshStandardMaterial({ color: glaze, roughness: 0.4 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = tall - 0.004;
      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.02, 12),
        new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 })
      );
      soil.position.y = tall - 0.012;
      g.add(pot, rim, soil);
      g.userData.soilY = tall;
    },
    addMonstera: function (g) {
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3d6b38, roughness: 0.8 });
      const leafA = new THREE.MeshStandardMaterial({ color: 0x2f7a3a, roughness: 0.72, side: THREE.DoubleSide });
      const leafB = new THREE.MeshStandardMaterial({ color: 0x4a9a4e, roughness: 0.72, side: THREE.DoubleSide });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.38, 6), stemMat);
      stem.position.y = g.userData.soilY + 0.16;
      stem.castShadow = true;
      g.add(stem);
      [[0.1, 0.48, 0.02, 0.22, 0.4], [-0.12, 0.42, -0.04, -0.5, 0.18], [0.02, 0.58, -0.1, 0.15, 0.2], [-0.08, 0.34, 0.08, -0.9, -0.15]].forEach(function (L, i) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), i % 2 ? leafB : leafA);
        leaf.scale.set(1.15, 0.12, 0.72);
        leaf.position.set(L[0], L[1], L[2]);
        leaf.rotation.set(L[4], L[3], 0.15 * (i - 1));
        leaf.castShadow = true;
        g.add(leaf);
      });
    },
    addSnake: function (g) {
      const dark = new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.78, side: THREE.DoubleSide });
      const stripe = new THREE.MeshStandardMaterial({ color: 0xc8d48a, roughness: 0.7, side: THREE.DoubleSide });
      for (let i = 0; i < 8; i++) {
        const h = 0.42 + (i % 3) * 0.1;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.008), i % 2 ? stripe : dark);
        const a = (i / 8) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.045, g.userData.soilY + h * 0.5 - 0.02, Math.sin(a) * 0.045);
        blade.rotation.z = Math.cos(a) * 0.12;
        blade.rotation.x = Math.sin(a) * 0.1;
        blade.rotation.y = a;
        blade.castShadow = true;
        g.add(blade);
      }
    },
    addFern: function (g) {
      const frond = new THREE.MeshStandardMaterial({ color: 0x3f8a44, roughness: 0.86, side: THREE.DoubleSide });
      const frondB = new THREE.MeshStandardMaterial({ color: 0x2a6a32, roughness: 0.86, side: THREE.DoubleSide });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const len = 0.22 + (i % 4) * 0.04;
        const arm = new THREE.Group();
        arm.position.set(Math.cos(a) * 0.02, g.userData.soilY + 0.02, Math.sin(a) * 0.02);
        arm.rotation.set(0.55 + (i % 3) * 0.12, a, 0);
        for (let k = 0; k < 5; k++) {
          const bit = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), k % 2 ? frondB : frond);
          bit.scale.set(1.4, 0.22, 0.7);
          bit.position.set(0, 0.04 + k * 0.045, k * 0.02);
          bit.castShadow = true;
          arm.add(bit);
        }
        g.add(arm);
      }
    },
    addSucculent: function (g) {
      const jade = new THREE.MeshStandardMaterial({ color: 0x5a8a4a, roughness: 0.45 });
      const tip = new THREE.MeshStandardMaterial({ color: 0x8aaa5a, roughness: 0.5 });
      for (let ring = 0; ring < 3; ring++) {
        const n = 6 + ring * 2;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.3;
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), ring === 0 ? tip : jade);
          leaf.scale.set(0.7, 0.35, 1.15);
          leaf.position.set(
            Math.cos(a) * (0.02 + ring * 0.028),
            g.userData.soilY + 0.02 + ring * 0.012,
            Math.sin(a) * (0.02 + ring * 0.028)
          );
          leaf.lookAt(leaf.position.x * 2, leaf.position.y - 0.2, leaf.position.z * 2);
          leaf.castShadow = true;
          g.add(leaf);
        }
      }
    }
  });

  AFRAME.registerComponent('garden-birds', {
    init: function () {
      this.flock = [];
      const colors = [0xc45c3a, 0x3a5a8a, 0xe8d36a, 0x5a5a5a];
      for (let i = 0; i < 4; i++) {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.55 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat);
        body.scale.set(1.15, 0.75, 1.55);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), mat);
        head.position.set(0, 0.018, 0.048);
        const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), mat);
        wingL.scale.set(1.7, 0.22, 0.75);
        wingL.position.set(-0.04, 0.01, 0);
        const wingR = wingL.clone();
        wingR.position.x = 0.04;
        g.add(body, head, wingL, wingR);
        this.el.object3D.add(g);
        this.flock.push({
          group: g, wingL: wingL, wingR: wingR,
          phase: i * 1.4, radius: 1.15 + i * 0.32,
          cx: -0.3 + (i - 1.5) * 0.85, cz: -6.15,
          y: 1.75 + (i % 2) * 0.4, speed: 0.5 + i * 0.11
        });
      }
    },
    tick: function (time) {
      const t = time / 1000;
      this.flock.forEach(function (b) {
        const a = t * b.speed + b.phase;
        b.group.position.set(b.cx + Math.cos(a) * b.radius, b.y + Math.sin(a * 2.1) * 0.16, b.cz + Math.sin(a) * 0.65);
        b.group.rotation.y = a + Math.PI / 2;
        const flap = Math.sin(t * 16 + b.phase) * 0.75;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = -flap;
      });
    },
    nearest: function (from) {
      let best = null;
      let d = Infinity;
      this.flock.forEach(function (b) {
        const dist = from.distanceToSquared(b.group.position);
        if (dist < d) {
          d = dist;
          best = b.group.position;
        }
      });
      return best;
    }
  });

  function createSqueak() {
    return {
      play: function () {
        const ctx = AudioBus.unlock();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2100, now);
        osc.frequency.exponentialRampToValueAtTime(3400, now + 0.04);
        osc.frequency.exponentialRampToValueAtTime(1600, now + 0.12);
        filt.type = 'bandpass';
        filt.frequency.value = 2800;
        filt.Q.value = 4;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(filt);
        filt.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      }
    };
  }

  AFRAME.registerComponent('house-mouse', {
    init: function () {
      this.hole = new THREE.Vector3(-3.72, 0.06, -2.85);
      this.pos = this.hole.clone();
      this.state = 'hide';
      this.stateTime = 0;
      this.nextOut = 6 + Math.random() * 5;
      this.waypoints = [
        new THREE.Vector3(-2.4, 0.04, -2.2),
        new THREE.Vector3(-0.8, 0.04, -1.15),
        new THREE.Vector3(0.5, 0.04, -0.95),
        new THREE.Vector3(1.6, 0.04, -1.55),
        new THREE.Vector3(0.2, 0.04, -2.15)
      ];
      this.wp = 0;
      this.squeak = createSqueak();
      this.build();
      this.hide();
    },
    build: function () {
      const g = new THREE.Group();
      const fur = new THREE.MeshStandardMaterial({ color: 0x6a5344, roughness: 0.85 });
      const pink = new THREE.MeshStandardMaterial({ color: 0xe7a39a, roughness: 0.5 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), fur);
      body.scale.set(1.15, 0.75, 1.45);
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), fur);
      head.castShadow = true;
      head.position.set(0, 0.012, 0.055);
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), pink);
      earL.position.set(-0.02, 0.03, 0.048);
      const earR = earL.clone();
      earR.position.x = 0.02;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.12, 5), pink);
      tail.rotation.x = 1.2;
      tail.position.set(0, 0, -0.07);
      g.add(body, head, earL, earR, tail);
      this.el.setObject3D('mesh', g);
      this.root = g;
    },
    hide: function () {
      this.state = 'hide';
      this.stateTime = 0;
      this.pos.copy(this.hole);
      this.root.visible = false;
      this.el.sceneEl.emit('mouse-home', null, false);
    },
    dash: function () {
      this.state = 'run';
      this.stateTime = 0;
      this.wp = 0;
      this.pos.copy(this.hole);
      this.pos.x += 0.18;
      this.root.visible = true;
      this.squeak.play();
      this.el.sceneEl.emit('mouse-dash', { point: this.pos.clone() }, false);
    },
    tick: function (time, delta) {
      const dt = Math.min(delta / 1000, 0.05);
      this.stateTime += dt;
      if (this.state === 'hide') {
        if (this.stateTime > this.nextOut) this.dash();
        return;
      }
      const home = this.stateTime > 6.5;
      const target = home ? this.hole : this.waypoints[Math.min(this.wp, this.waypoints.length - 1)];
      TMP_V1.copy(target).sub(this.pos);
      const dist = TMP_V1.length();
      if (dist < 0.1) {
        if (home) {
          this.nextOut = 7 + Math.random() * 6;
          this.hide();
          return;
        }
        this.wp += 1;
        if (this.wp === 1) this.squeak.play();
      } else {
        const burst = 3.4 + Math.abs(Math.sin(this.stateTime * 14)) * 1.8;
        TMP_V1.multiplyScalar(Math.min(1, (burst * dt) / dist));
        this.pos.add(TMP_V1);
        this.pos.x += Math.sin(this.stateTime * 28) * 0.012;
        this.root.rotation.y = Math.atan2(target.x - this.pos.x, target.z - this.pos.z);
      }
      this.pos.y = 0.03;
      this.root.position.copy(this.pos);
      this.root.rotation.z = Math.sin(this.stateTime * 36) * 0.18;
    },
    getPos: function () {
      return this.pos;
    }
  });

  AFRAME.registerComponent('cat-bowl', {
    schema: { kind: { type: 'string', default: 'food' } },
    init: function () {
      this.amount = 1;
      const food = this.data.kind === 'food';
      const root = new THREE.Group();
      const ceramic = new THREE.MeshStandardMaterial({
        color: food ? 0xc45a4a : 0x6a8aaa,
        roughness: 0.28
      });
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.035, 18), ceramic);
      dish.position.y = 0.02;
      dish.castShadow = true;
      const inner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.06, 0.012, 16),
        new THREE.MeshStandardMaterial({ color: 0xf2e6d4, roughness: 0.7 })
      );
      inner.position.y = 0.03;
      root.add(dish, inner);
      if (food) {
        this.kibble = new THREE.Group();
        const kibbleMat = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.9 });
        for (let i = 0; i < 14; i++) {
          const bit = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), kibbleMat);
          bit.position.set((Math.random() - 0.5) * 0.08, 0.036, (Math.random() - 0.5) * 0.08);
          this.kibble.add(bit);
        }
        root.add(this.kibble);
      } else {
        this.water = new THREE.Mesh(
          new THREE.CircleGeometry(0.068, 18),
          new THREE.MeshStandardMaterial({
            color: 0x7ec8e8,
            roughness: 0.08,
            metalness: 0.35,
            transparent: true,
            opacity: 0.72
          })
        );
        this.water.rotation.x = -Math.PI / 2;
        this.water.position.y = 0.034;
        root.add(this.water);
      }
      this.el.setObject3D('mesh', root);
    },
    nibble: function (dt) {
      this.amount = Math.max(0.18, this.amount - (dt || 0.016) * 0.08);
      if (this.kibble) this.kibble.scale.setScalar(0.55 + this.amount * 0.45);
      if (this.water) this.water.scale.setScalar(0.65 + this.amount * 0.35);
    }
  });

  AFRAME.registerComponent('catnip-bag', {
    init: function () {
      this.tipped = false;
      this.spill = null;
      const root = new THREE.Group();
      this.root = root;
      const paper = new THREE.MeshStandardMaterial({ color: 0x3d6b38, roughness: 0.86 });
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), paper);
      bag.position.y = 0.1;
      bag.rotation.z = 0.08;
      bag.castShadow = true;
      this.bag = bag;
      const fold = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.085), paper);
      fold.position.set(0.01, 0.2, 0);
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, 0.08),
        new THREE.MeshBasicMaterial({ map: this.makeLabel(), toneMapped: false })
      );
      label.position.set(0, 0.1, 0.042);
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x6aaa4a, roughness: 0.95 })
      );
      leaf.scale.set(1, 0.35, 0.7);
      leaf.position.set(0.02, 0.02, 0.03);
      root.add(bag, fold, label, leaf);
      this.el.setObject3D('mesh', root);
    },
    tipOver: function () {
      if (this.tipped || !this.root) return;
      this.tipped = true;
      this.root.rotation.z = 1.25;
      this.root.position.y = 0.02;
      this.root.position.x = 0.08;
      this.spill = new THREE.Group();
      const green = new THREE.MeshStandardMaterial({ color: 0x5a9a3a, roughness: 0.95 });
      for (let i = 0; i < 18; i++) {
        const bit = new THREE.Mesh(new THREE.SphereGeometry(0.01 + Math.random() * 0.008, 6, 5), green);
        bit.position.set((Math.random() - 0.2) * 0.22, 0.01, (Math.random() - 0.5) * 0.16);
        bit.scale.set(1, 0.35, 0.8);
        this.spill.add(bit);
      }
      this.root.add(this.spill);
      // Stand the bag back up after a bit so the next visit is ready
      const self = this;
      if (this._resetTimer) clearTimeout(this._resetTimer);
      this._resetTimer = setTimeout(function () { self.resetBag(); }, 16000);
    },
    resetBag: function () {
      if (this._resetTimer) {
        clearTimeout(this._resetTimer);
        this._resetTimer = null;
      }
      this.tipped = false;
      if (this.root) {
        this.root.rotation.z = 0;
        this.root.position.set(0, 0, 0);
        if (this.spill) {
          this.root.remove(this.spill);
          this.spill = null;
        }
      }
    },
    makeLabel: function () {
      return makeCanvasTex(function (g, n) {
        g.fillStyle = '#f4efe0';
        g.fillRect(0, 0, n, n);
        g.fillStyle = '#2d5a28';
        g.font = 'bold 72px sans-serif';
        g.textAlign = 'center';
        g.fillText("BETTER'S", n / 2, n * 0.42);
        g.font = 'bold 64px sans-serif';
        g.fillText('CATNIP', n / 2, n * 0.68);
        g.fillStyle = '#6aaa4a';
        g.beginPath();
        g.ellipse(n / 2, n * 0.84, 48, 18, 0, 0, Math.PI * 2);
        g.fill();
      }, 256);
    }
  });


  AFRAME.registerComponent('goldfish-bowl', {
    init: function () {
      const root = new THREE.Group();
      const glass = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 24, 18),
        new THREE.MeshPhysicalMaterial({
          color: 0xb8d8e8,
          roughness: 0.08,
          metalness: 0.05,
          transmission: 0.65,
          transparent: true,
          opacity: 0.55,
          thickness: 0.2
        })
      );
      glass.scale.set(1, 1.05, 1);
      glass.position.y = 0.14;
      glass.castShadow = true;
      const water = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 14),
        new THREE.MeshStandardMaterial({
          color: 0x4aa8c8,
          roughness: 0.15,
          metalness: 0.2,
          transparent: true,
          opacity: 0.45
        })
      );
      water.scale.set(1, 0.72, 1);
      water.position.y = 0.12;
      const gravel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.03, 18),
        new THREE.MeshStandardMaterial({ color: 0xc4a06a, roughness: 0.95 })
      );
      gravel.position.y = 0.04;
      const plant = new THREE.Mesh(
        new THREE.ConeGeometry(0.02, 0.08, 6),
        new THREE.MeshStandardMaterial({ color: 0x3a8a4a, roughness: 0.8 })
      );
      plant.position.set(-0.04, 0.09, 0.02);
      this.fish = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.45, emissive: 0x662200, emissiveIntensity: 0.15 })
      );
      body.scale.set(1.4, 0.85, 0.7);
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.016, 0.03, 6),
        new THREE.MeshStandardMaterial({ color: 0xff6a18, roughness: 0.5 })
      );
      tail.rotation.z = Math.PI / 2;
      tail.position.x = -0.03;
      this.fish.add(body, tail);
      this.fish.position.set(0.03, 0.14, 0);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.125, 0.012, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0xd8e8f0, roughness: 0.25, metalness: 0.2 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.24;
      root.add(glass, water, gravel, plant, this.fish, rim);
      this.el.setObject3D('mesh', root);
      this.t = 0;
    },
    tick: function (time, delta) {
      this.t += delta / 1000;
      if (!this.fish) return;
      this.fish.position.x = Math.sin(this.t * 1.4) * 0.05;
      this.fish.position.z = Math.cos(this.t * 1.1) * 0.04;
      this.fish.position.y = 0.13 + Math.sin(this.t * 2.2) * 0.015;
      this.fish.rotation.y = Math.atan2(
        Math.cos(this.t * 1.4) * 0.05,
        -Math.sin(this.t * 1.1) * 0.04
      );
    }
  });

  AFRAME.registerComponent('wall-art', {
    schema: {
      kind: { type: 'string', default: 'cat' },
      w: { type: 'number', default: 0.42 },
      h: { type: 'number', default: 0.32 }
    },
    init: function () {
      const w = this.data.w;
      const h = this.data.h;
      const root = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.55 })
      );
      const mat = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.016, h + 0.016, 0.008),
        new THREE.MeshStandardMaterial({ color: 0xf2e6d4, roughness: 0.4 })
      );
      mat.position.z = 0.012;
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: this.paint(), toneMapped: false })
      );
      art.position.z = 0.02;
      root.add(frame, mat, art);
      this.el.setObject3D('mesh', root);
    },
    paint: function () {
      const kind = this.data.kind;
      return makeCanvasTex(function (g, n) {
        if (kind === 'cat') {
          g.fillStyle = '#d8c4a8';
          g.fillRect(0, 0, n, n);
          g.fillStyle = '#9aa5af';
          g.beginPath();
          g.ellipse(n * 0.5, n * 0.62, n * 0.22, n * 0.18, 0, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.ellipse(n * 0.5, n * 0.4, n * 0.16, n * 0.15, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#7d8894';
          g.beginPath();
          g.moveTo(n * 0.38, n * 0.32);
          g.lineTo(n * 0.34, n * 0.16);
          g.lineTo(n * 0.46, n * 0.3);
          g.fill();
          g.beginPath();
          g.moveTo(n * 0.62, n * 0.32);
          g.lineTo(n * 0.66, n * 0.16);
          g.lineTo(n * 0.54, n * 0.3);
          g.fill();
          g.fillStyle = '#e07828';
          g.beginPath();
          g.ellipse(n * 0.44, n * 0.4, 10, 16, 0, 0, Math.PI * 2);
          g.ellipse(n * 0.56, n * 0.4, 10, 16, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#d7787a';
          g.beginPath();
          g.ellipse(n * 0.5, n * 0.46, 8, 6, 0, 0, Math.PI * 2);
          g.fill();
        } else if (kind === 'sun') {
          g.fillStyle = '#f2d2a0';
          g.fillRect(0, 0, n, n);
          g.fillStyle = '#6aaa4a';
          g.fillRect(0, n * 0.62, n, n * 0.38);
          g.fillStyle = '#e89a62';
          g.beginPath();
          g.arc(n * 0.72, n * 0.28, n * 0.16, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#4a7a38';
          g.beginPath();
          g.moveTo(n * 0.2, n * 0.7);
          g.lineTo(n * 0.32, n * 0.4);
          g.lineTo(n * 0.44, n * 0.7);
          g.fill();
        } else if (kind === 'fish') {
          g.fillStyle = '#7ec8e8';
          g.fillRect(0, 0, n, n);
          g.fillStyle = '#e07828';
          g.beginPath();
          g.ellipse(n * 0.48, n * 0.5, n * 0.22, n * 0.12, 0, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.moveTo(n * 0.7, n * 0.5);
          g.lineTo(n * 0.88, n * 0.36);
          g.lineTo(n * 0.88, n * 0.64);
          g.fill();
          g.fillStyle = '#1a1612';
          g.beginPath();
          g.arc(n * 0.38, n * 0.46, 8, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillStyle = '#eee6dc';
          g.fillRect(0, 0, n, n);
          g.fillStyle = '#c45a4a';
          g.fillRect(n * 0.12, n * 0.18, n * 0.3, n * 0.64);
          g.fillStyle = '#2c4a7a';
          g.beginPath();
          g.arc(n * 0.68, n * 0.42, n * 0.16, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#e8a050';
          g.fillRect(n * 0.52, n * 0.62, n * 0.32, n * 0.2);
        }
      }, 256);
    }
  });

  AFRAME.registerComponent('rig-move', {
    schema: {
      speed: { type: 'number', default: 1.7 },
      turn: { type: 'number', default: 1.7 },
      vert: { type: 'number', default: 1.25 }
    },
    init: function () {
      this.left = { x: 0, y: 0 };
      this.right = { x: 0, y: 0 };
      this.sawLeft = false;
      this.forward = new THREE.Vector3();
      this.side = new THREE.Vector3();
      this.onLeft = this.onStick.bind(this, 'left');
      this.onRight = this.onStick.bind(this, 'right');
      this.onLeftUp = this.onStickUp.bind(this, 'left');
      this.onRightUp = this.onStickUp.bind(this, 'right');
      this.bindHands = this.bindHands.bind(this);
      if (this.el.sceneEl.hasLoaded) this.bindHands();
      this.el.sceneEl.addEventListener('loaded', this.bindHands);
      this.el.sceneEl.addEventListener('enter-vr', this.bindHands);
    },
    remove: function () {
      this.unbindHands();
      this.el.sceneEl.removeEventListener('loaded', this.bindHands);
      this.el.sceneEl.removeEventListener('enter-vr', this.bindHands);
    },
    bindHands: function () {
      this.unbindHands();
      this.leftEl = document.querySelector('#leftHand');
      this.rightEl = document.querySelector('#rightHand');
      if (this.leftEl) {
        this.leftEl.addEventListener('thumbstickmoved', this.onLeft);
        this.leftEl.addEventListener('thumbstickup', this.onLeftUp);
      }
      if (this.rightEl) {
        this.rightEl.addEventListener('thumbstickmoved', this.onRight);
        this.rightEl.addEventListener('thumbstickup', this.onRightUp);
      }
    },
    unbindHands: function () {
      if (this.leftEl) {
        this.leftEl.removeEventListener('thumbstickmoved', this.onLeft);
        this.leftEl.removeEventListener('thumbstickup', this.onLeftUp);
      }
      if (this.rightEl) {
        this.rightEl.removeEventListener('thumbstickmoved', this.onRight);
        this.rightEl.removeEventListener('thumbstickup', this.onRightUp);
      }
    },
    onStickUp: function (side) {
      this[side].x = 0;
      this[side].y = 0;
    },
    onStick: function (side, evt) {
      const stick = this[side];
      stick.x = evt.detail.x || 0;
      stick.y = evt.detail.y || 0;
      if (Math.abs(stick.x) < 0.12) stick.x = 0;
      if (Math.abs(stick.y) < 0.12) stick.y = 0;
    },
    tick: function (time, delta) {
      if (!this.el.sceneEl.is('vr-mode')) return;
      const dt = Math.min(delta / 1000, 0.05);
      const cam = this.el.sceneEl.camera;
      if (!cam) return;
      cam.getWorldDirection(this.forward);
      this.forward.y = 0;
      if (this.forward.lengthSq() < 1e-6) this.forward.set(0, 0, -1);
      this.forward.normalize();
      this.side.set(this.forward.z, 0, -this.forward.x);
      if (this.left.x || this.left.y) this.sawLeft = true;
      const twoStick = this.sawLeft;
      const moveX = twoStick ? this.left.x : this.right.x;
      const moveY = twoStick ? this.left.y : this.right.y;
      const pos = this.el.object3D.position;
      pos.addScaledVector(this.forward, -moveY * this.data.speed * dt);
      pos.addScaledVector(this.side, moveX * this.data.speed * dt);
      if (twoStick) {
        pos.y += -this.right.y * this.data.vert * dt;
        this.el.object3D.rotation.y -= this.right.x * this.data.turn * dt;
      }
      pos.x = THREE.MathUtils.clamp(pos.x, -3.35, 3.35);
      pos.y = THREE.MathUtils.clamp(pos.y, -0.15, 2.15);
      pos.z = THREE.MathUtils.clamp(pos.z, -3.05, 2.85);
    }
  });

  AFRAME.registerComponent('right-look', {
    init: function () {
      this.el.setAttribute('look-controls', 'enabled', false);
      this.onDown = this.onDown.bind(this);
      this.onUp = this.onUp.bind(this);
      this.blockMenu = function (evt) { evt.preventDefault(); };
      window.addEventListener('pointerdown', this.onDown, true);
      window.addEventListener('pointerup', this.onUp, true);
      window.addEventListener('contextmenu', this.blockMenu);
    },
    remove: function () {
      window.removeEventListener('pointerdown', this.onDown, true);
      window.removeEventListener('pointerup', this.onUp, true);
      window.removeEventListener('contextmenu', this.blockMenu);
    },
    onDown: function (evt) {
      if (this.el.sceneEl.is('vr-mode') || evt.button !== 2) return;
      this.el.setAttribute('look-controls', 'enabled', true);
    },
    onUp: function () {
      if (this.el.sceneEl.is('vr-mode')) return;
      this.el.setAttribute('look-controls', 'enabled', false);
    }
  });

  AFRAME.registerComponent('wand-toy', {
    init: function () {
      this.playing = false;
      this.playTime = 0;
      this.dragging = false;
      this.awaitDrag = false;
      this.followMouse = false;
      this.held = false;
      this.home = new THREE.Vector3(0.05, 0, -0.95);
      this.dropYaw = 0;
      this.fluffPos = new THREE.Vector3(0.22, 0.06, -0.88);
      this.pointer = new THREE.Vector2();
      this.raycaster = new THREE.Raycaster();
      this.floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this.holdPos = new THREE.Vector3();
      this.aimX = 0;
      this.aimY = 0;
      this.stringLen = 0.5;
      this.lureWorld = new THREE.Vector3(0.22, 0.06, -0.88);
      this.lureVel = new THREE.Vector3();
      this.tipWorld = new THREE.Vector3();
      this.prevTip = new THREE.Vector3();
      this.lureReady = false;
      this.playTarget = new THREE.Vector3(0.2, 0.55, -1.1);
      this.xrHand = null;
      this.onXrGrab = this.onXrGrab.bind(this);
      this.onXrRelease = this.onXrRelease.bind(this);
      this.onEnterVr = this.onEnterVr.bind(this);
      this.onExitVr = this.onExitVr.bind(this);
      this._bindXr = this.bindXr.bind(this);
      if (this.el.sceneEl.hasLoaded) this.bindXr();
      else this.el.sceneEl.addEventListener('loaded', this._bindXr);
      this.el.sceneEl.addEventListener('enter-vr', this.onEnterVr);
      this.el.sceneEl.addEventListener('exit-vr', this.onExitVr);
      const root = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.55 });
      this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.82, 8), wood);
      this.rod.position.set(0, 0.016, 0.32);
      this.rod.rotation.set(Math.PI / 2, 0, 0);
      this.rod.castShadow = true;
      this.restRodPos = this.rod.position.clone();
      this.restRodRot = this.rod.rotation.clone();
      this.restTip = new THREE.Vector3(0, 0.016, 0.72);
      this.tipLocal = this.restTip.clone();
      this.gripHit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.9, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.01, depthWrite: false })
      );
      this.gripHit.position.copy(this.rod.position);
      this.gripHit.rotation.copy(this.rod.rotation);
      const stringMat = new THREE.LineBasicMaterial({ color: 0x3a2a18 });
      this.stringGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(), new THREE.Vector3()
      ]);
      this.string = new THREE.Line(this.stringGeo, stringMat);
      const fluffMat = new THREE.MeshStandardMaterial({ color: 0xe8a050, roughness: 0.95 });
      this.fluff = new THREE.Group();
      const lureCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), fluffMat);
      lureCore.scale.set(1.2, 0.7, 1.35);
      lureCore.castShadow = true;
      this.fluff.add(lureCore);
      for (let i = 0; i < 4; i++) {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.024 + i * 0.004, 8, 6), fluffMat);
        tuft.scale.set(1.15, 0.55, 1.05);
        tuft.position.set(0.018 + i * 0.026, 0.006 + i * 0.004, 0);
        tuft.rotation.z = 0.4;
        tuft.castShadow = true;
        this.fluff.add(tuft);
      }
      this.grab = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.12, depthWrite: false })
      );
      this.fluff.add(this.grab);
      this.ring = new THREE.Mesh(
        new THREE.RingGeometry(0.07, 0.11, 20),
        new THREE.MeshBasicMaterial({ color: 0xe8a050, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
      );
      this.ring.rotation.x = -Math.PI / 2;
      root.add(this.rod, this.gripHit, this.string, this.fluff, this.ring);
      this.el.setObject3D('mesh', root);
      this.root = root;
      this.onDown = this.onDown.bind(this);
      this.onMove = this.onMove.bind(this);
      this.onUp = this.onUp.bind(this);
      this.onButton = this.onButton.bind(this);
      window.addEventListener('pointerdown', this.onDown, true);
      window.addEventListener('pointermove', this.onMove);
      window.addEventListener('pointerup', this.onUp);
      const btn = document.getElementById('play-wand');
      if (btn) btn.addEventListener('click', this.onButton);
      this.onKey = this.onKey.bind(this);
      window.addEventListener('keydown', this.onKey);
    },
    onKey: function (evt) {
      if (evt.code !== 'KeyH' && evt.key !== 'h' && evt.key !== 'H') return;
      if (evt.repeat || evt.metaKey || evt.ctrlKey || evt.altKey) return;
      if (evt.target && (evt.target.tagName === 'INPUT' || evt.target.tagName === 'TEXTAREA')) return;
      evt.preventDefault();
      this.onButton(evt);
    },
    remove: function () {
      window.removeEventListener('pointerdown', this.onDown, true);
      window.removeEventListener('pointermove', this.onMove);
      window.removeEventListener('pointerup', this.onUp);
      window.removeEventListener('keydown', this.onKey);
      const btn = document.getElementById('play-wand');
      if (btn) btn.removeEventListener('click', this.onButton);
      this.unbindXr();
      this.el.sceneEl.removeEventListener('loaded', this._bindXr);
      this.el.sceneEl.removeEventListener('enter-vr', this.onEnterVr);
      this.el.sceneEl.removeEventListener('exit-vr', this.onExitVr);
    },
    bindXr: function () {
      this.xrHands = [document.querySelector('#leftHand'), document.querySelector('#rightHand')];
      this.xrHands.forEach(function (hand) {
        if (!hand) return;
        hand.addEventListener('triggerdown', this.onXrGrab);
        hand.addEventListener('gripdown', this.onXrGrab);
        hand.addEventListener('pinchstarted', this.onXrGrab);
        hand.addEventListener('triggerup', this.onXrRelease);
        hand.addEventListener('gripup', this.onXrRelease);
        hand.addEventListener('pinchended', this.onXrRelease);
      }, this);
    },
    unbindXr: function () {
      (this.xrHands || []).forEach(function (hand) {
        if (!hand) return;
        hand.removeEventListener('triggerdown', this.onXrGrab);
        hand.removeEventListener('gripdown', this.onXrGrab);
        hand.removeEventListener('pinchstarted', this.onXrGrab);
        hand.removeEventListener('triggerup', this.onXrRelease);
        hand.removeEventListener('gripup', this.onXrRelease);
        hand.removeEventListener('pinchended', this.onXrRelease);
      }, this);
    },
    onEnterVr: function () {
      this.bindXr();
      if (this.held && !this.xrHand) this.putDown();
    },
    pollXrPinch: function () {
      if (!this.el.sceneEl.is('vr-mode')) return;
      const hands = this.xrHands || [];
      for (let i = 0; i < hands.length; i++) {
        const hand = hands[i];
        const tracking = hand && hand.components['hand-tracking-controls'];
        if (!tracking || !tracking.hasPoses) continue;
        const pinched = !!(tracking.isPinched || tracking.pinched);
        if (pinched && this.xrHand !== hand) this.onXrGrab({ currentTarget: hand });
        else if (!pinched && this.xrHand === hand) this.onXrRelease({ currentTarget: hand });
      }
    },
    onExitVr: function () {
      if (this.xrHand) this.putDown();
    },
    onXrGrab: function (evt) {
      const hand = evt.currentTarget;
      if (!hand) return;
      this.xrHand = hand;
      if (!this.held) this.pickUp();
      this.followMouse = false;
    },
    onXrRelease: function (evt) {
      if (evt.currentTarget !== this.xrHand) return;
      this.putDown();
    },
    followXr: function (obj) {
      const hand = this.xrHand;
      if (!hand || !hand.object3D || !hand.object3D.visible) return false;
      hand.object3D.updateMatrixWorld(true);
      const tracking = hand.components['hand-tracking-controls'];
      if (tracking && tracking.hasPoses && tracking.jointPoses) {
        TMP_V1.setFromMatrixPosition(TMP_M4.fromArray(tracking.jointPoses, 9 * 16));
        TMP_V2.setFromMatrixPosition(TMP_M4.fromArray(tracking.jointPoses, 4 * 16));
        obj.position.lerpVectors(TMP_V1, TMP_V2, 0.45);
        obj.quaternion.copy(hand.object3D.quaternion);
        obj.rotateY(Math.PI);
        return true;
      }
      this.holdPos.set(0, -0.02, -0.05);
      hand.object3D.localToWorld(this.holdPos);
      obj.position.copy(this.holdPos);
      obj.quaternion.copy(hand.object3D.quaternion);
      obj.rotateY(Math.PI);
      return true;
    },
    aim: function (evt) {
      const canvas = this.el.sceneEl.canvas;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      this.pointer.set(
        ((evt.clientX - rect.left) / rect.width) * 2 - 1,
        -((evt.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(this.pointer, this.el.sceneEl.camera);
      return this.raycaster;
    },
    floorHit: function (evt) {
      if (!this.aim(evt)) return null;
      const hit = new THREE.Vector3();
      if (!this.raycaster.ray.intersectPlane(this.floor, hit)) return null;
      return hit;
    },
    hitSelf: function (evt) {
      if (!this.aim(evt) || !this.el.object3D) return false;
      if (this.raycaster.intersectObject(this.el.object3D, true).length) return true;
      const floor = this.floorHit(evt);
      return !!(floor && floor.distanceTo(this.fluffPos) < 0.55);
    },
    hitRod: function (evt) {
      if (!this.aim(evt) || !this.el.object3D) return false;
      const hits = this.raycaster.intersectObject(this.el.object3D, true);
      for (let i = 0; i < hits.length; i++) {
        if (hits[i].object === this.rod || hits[i].object === this.gripHit) return true;
        if (hits[i].object !== this.fluff && hits[i].object !== this.ring && hits[i].object !== this.grab) return true;
      }
      return false;
    },
    pickUp: function () {
      AudioBus.unlock();
      this.held = true;
      this.followMouse = true;
      this.aimX = 0;
      this.aimY = 0;
      this.lureVel.set(0, 0, 0);
      this.rod.position.set(0, 0, 0.36);
      this.rod.rotation.set(Math.PI / 2, 0, 0);
      this.gripHit.position.copy(this.rod.position);
      this.gripHit.rotation.copy(this.rod.rotation);
      this.tipLocal.set(0, 0, 0.76);
      this.lureReady = false;
      this.updateAim();
      this.startPlay();
      this.callCat();
      this.setButton('Click here to put the wand down');
      const cat = document.querySelector('#cat');
      if (cat && cat.components['sitting-cat'] && cat.components['sitting-cat'].meow) {
        cat.components['sitting-cat'].meow.play();
      }
    },
    layFlat: function () {
      this.rod.position.set(0, 0.016, 0.32);
      this.rod.rotation.set(Math.PI / 2, 0, 0);
      this.gripHit.position.copy(this.rod.position);
      this.gripHit.rotation.copy(this.rod.rotation);
      this.tipLocal.set(0, 0.016, 0.72);
      this.restRodPos.copy(this.rod.position);
      this.restRodRot.copy(this.rod.rotation);
      this.restTip.copy(this.tipLocal);
    },
    putDown: function () {
      const obj = this.el.object3D;
      if (this.held && obj) {
        this.home.set(
          THREE.MathUtils.clamp(obj.position.x, -3.2, 3.2),
          0,
          THREE.MathUtils.clamp(obj.position.z, -3.1, 2.6)
        );
        obj.getWorldDirection(TMP_V2);
        this.dropYaw = Math.atan2(TMP_V2.x, TMP_V2.z);
      }
      this.held = false;
      this.followMouse = false;
      this.dragging = false;
      this.playing = false;
      this.layFlat();
      obj.position.copy(this.home);
      obj.rotation.set(0, this.dropYaw, 0);
      this.fluffPos.set(this.home.x + 0.08, 0.055, this.home.z + 0.55);
      this.lureWorld.copy(this.fluffPos);
      this.lureVel.set(0, 0, 0);
      this.lureReady = false;
      this.xrHand = null;
      this.setButton('Play with the wand');
    },
    tug: function (caught) {
      if (!this.held || !this.lureReady) return;
      this.lureVel.x += (Math.random() - 0.5) * (caught ? 4.2 : 2.6);
      this.lureVel.y += caught ? 2.4 : 1.2;
      this.lureVel.z += (Math.random() - 0.5) * (caught ? 4.2 : 2.6);
      if (caught) this.lureWorld.y += 0.05;
    },
    callCat: function () {
      const nodes = document.querySelectorAll('[sitting-cat]');
      for (let i = 0; i < nodes.length; i++) {
        const body = nodes[i].components['sitting-cat'];
        if (!body) continue;
        // Don't yank a mid-air leap
        if (body.trick === 'wand' && body.state === 'trick' && body._wandPhase === 'leap') continue;
        body.startNamedTrick('wand');
      }
    },
    setButton: function (label) {
      const btn = document.getElementById('play-wand');
      if (btn) btn.textContent = label;
    },
    onButton: function (evt) {
      if (evt) {
        evt.preventDefault();
        evt.stopPropagation();
      }
      if (this.held) this.putDown();
      else this.pickUp();
    },
    updateAim: function () {
      const cam = this.el.sceneEl.camera;
      if (!cam) return;
      cam.updateMatrixWorld(true);
      this.playTarget.set(
        0.1 + this.aimX * 1.15,
        0.12 + this.aimY * 0.95,
        -1.2
      );
      cam.localToWorld(this.playTarget);
      this.playTarget.x = THREE.MathUtils.clamp(this.playTarget.x, -3.4, 3.4);
      this.playTarget.y = THREE.MathUtils.clamp(this.playTarget.y, 0.18, 2.5);
      this.playTarget.z = THREE.MathUtils.clamp(this.playTarget.z, -3.2, 2.8);
    },
    onDown: function (evt) {
      // Desktop: pick up only via H / the wand button — not by clicking the wand
      if (this.el.sceneEl.is('vr-mode') || evt.button !== 0) return;
    },
    startPlay: function () {
      this.playing = true;
      this.playTime = 0;
      this.dragging = true;
    },
    onMove: function (evt) {
      if (this.el.sceneEl.is('vr-mode')) return;
      const canvas = this.el.sceneEl.canvas;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      this.pointer.set(
        ((evt.clientX - rect.left) / rect.width) * 2 - 1,
        -((evt.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.aimX = this.pointer.x;
      this.aimY = this.pointer.y;
      if (!this.held) return;
      this.updateAim();
    },
    onUp: function () {
      if (!this.followMouse) this.dragging = false;
    },
    tick: function (time, delta) {
      const dt = Math.min(delta / 1000, 0.05);
      const obj = this.el.object3D;
      this.pollXrPinch();
      if (this.held) {
        if (!this.followXr(obj)) {
          const cam = this.el.sceneEl.camera;
          if (cam) {
            cam.updateMatrixWorld(true);
            this.holdPos.set(0.22, -0.08 + this.aimY * 0.28, -0.26);
            cam.localToWorld(this.holdPos);
            obj.position.copy(this.holdPos);
            obj.lookAt(this.playTarget);
          }
        }
        this.playTime += dt;
        if (this.playTime > 90 && !this.xrHand) this.putDown();
      } else {
        obj.position.copy(this.home);
        obj.rotation.set(0, this.dropYaw, 0);
        this.lureReady = false;
      }
      obj.updateWorldMatrix(true, true);
      obj.localToWorld(this.tipWorld.copy(this.tipLocal));
      if (this.held) {
        if (!this.lureReady) {
          this.lureWorld.copy(this.tipWorld);
          this.lureWorld.y -= this.stringLen;
          this.lureVel.set(0, 0, 0);
          this.prevTip.copy(this.tipWorld);
          this.lureReady = true;
        } else {
          TMP_V1.copy(this.tipWorld).sub(this.prevTip);
          this.lureWorld.add(TMP_V1);
          this.lureVel.y -= 14 * dt;
          this.lureVel.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
          this.lureWorld.addScaledVector(this.lureVel, dt);
          TMP_V2.copy(this.lureWorld).sub(this.tipWorld);
          if (TMP_V2.length() > this.stringLen) {
            TMP_V2.setLength(this.stringLen);
            this.lureWorld.copy(this.tipWorld).add(TMP_V2);
          }
          if (this.lureWorld.y < 0.05) {
            this.lureWorld.y = 0.05;
            this.lureVel.y = Math.max(0, this.lureVel.y);
          }
          this.prevTip.copy(this.tipWorld);
        }
      } else {
        this.lureWorld.copy(this.tipWorld);
        this.lureWorld.y = 0.055;
        this.lureWorld.x += 0.08;
      }
      this.fluffPos.copy(this.lureWorld);
      obj.worldToLocal(TMP_V3.copy(this.lureWorld));
      this.fluff.position.copy(TMP_V3);
      this.fluff.rotation.y += dt * 10;
      if (this.ring) {
        this.ring.position.set(TMP_V3.x, 0.012, TMP_V3.z);
        this.ring.visible = !this.held;
      }
      const positions = this.stringGeo.attributes.position;
      positions.setXYZ(0, this.tipLocal.x, this.tipLocal.y, this.tipLocal.z);
      positions.setXYZ(1, TMP_V3.x, TMP_V3.y, TMP_V3.z);
      positions.needsUpdate = true;
    }
  });

  AFRAME.registerComponent('news-tv', {
    schema: { wall: { type: 'boolean', default: true } },
    init: function () {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 960;
      this.canvas.height = 540;
      this.g = this.canvas.getContext('2d');
      this.tex = new THREE.CanvasTexture(this.canvas);
      this.tex.colorSpace = THREE.SRGBColorSpace;
      this.headlines = [
        'BREAKING: Local cat refuses £80 bed, chooses cardboard',
        'WEATHER: Sunbeam moving west. Claim it now.',
        'SPORT: Zoomies league enters sudden-death',
        'SCIENCE: Box is both occupied and empty',
        'CULTURE: Slow blink voted most romantic gesture',
        'TRAFFIC: Hallway blocked by loaf. Use other route.'
      ];
      this.line = 0;
      this.scroll = 0;
      const root = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.64, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.4 })
      );
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.54),
        new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })
      );
      screen.position.z = 0.024;
      root.add(frame, screen);
      if (!this.data.wall) {
        const stand = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.08, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5 })
        );
        stand.position.set(0, -0.36, 0);
        root.add(stand);
      }
      this.el.setObject3D('mesh', root);
    },
    tick: function (time) {
      const g = this.g;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const t = time / 1000;
      const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, '#2a3d58');
      sky.addColorStop(1, '#6a5344');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1a2433';
      g.fillRect(0, h * 0.55, w, h * 0.45);
      g.fillStyle = '#2c241c';
      g.fillRect(0, h * 0.68, w, 28);
      const headX = 250 + Math.sin(t * 0.4) * 3;
      const headY = 230;
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.beginPath();
      g.ellipse(headX + 8, 390, 90, 22, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1e3a5c';
      g.beginPath();
      g.moveTo(headX - 78, 310);
      g.quadraticCurveTo(headX, 500, headX + 82, 310);
      g.lineTo(headX + 70, 268);
      g.lineTo(headX - 68, 268);
      g.fill();
      g.fillStyle = '#f0c4a0';
      g.fillRect(headX - 22, 250, 44, 28);
      g.beginPath();
      g.ellipse(headX, headY, 52, 64, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a2a22';
      g.beginPath();
      g.ellipse(headX, headY - 28, 54, 38, 0, Math.PI, Math.PI * 2);
      g.fill();
      g.fillRect(headX - 52, headY - 20, 18, 50);
      g.fillRect(headX + 34, headY - 20, 18, 50);
      g.fillStyle = '#fff8f0';
      g.beginPath();
      g.ellipse(headX - 16, headY - 4, 8, 6, 0, 0, Math.PI * 2);
      g.ellipse(headX + 16, headY - 4, 8, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a5a38';
      g.beginPath();
      g.arc(headX - 16, headY - 3, 3.2, 0, Math.PI * 2);
      g.arc(headX + 16, headY - 3, 3.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c47a6a';
      g.beginPath();
      g.ellipse(headX, headY + 22, 11, 5 + Math.abs(Math.sin(t * 5.5)) * 4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#e8d2b0';
      g.fillRect(0, 0, w, 54);
      g.fillStyle = '#8a1c1c';
      g.fillRect(w - 128, 14, 104, 26);
      g.fillStyle = '#fff';
      g.font = 'bold 16px sans-serif';
      g.fillText('LIVE', w - 94, 33);
      g.fillStyle = '#2a2a2a';
      g.font = 'bold 20px sans-serif';
      g.fillText('CHANNEL 9', 22, 34);
      g.fillStyle = '#666';
      g.font = '16px sans-serif';
      const clock = new Date();
      g.fillText(('0' + clock.getHours()).slice(-2) + ':' + ('0' + clock.getMinutes()).slice(-2), 168, 34);
      g.fillStyle = '#c9a227';
      g.fillRect(0, 400, 8, 52);
      g.fillStyle = '#111';
      g.fillRect(8, 400, 420, 52);
      g.fillStyle = '#fff';
      g.font = 'bold 22px sans-serif';
      g.fillText('JORDAN PAW', 22, 424);
      g.font = '16px sans-serif';
      g.fillStyle = '#e8d36a';
      g.fillText('City desk  ·  Evening bulletin', 22, 444);
      g.fillStyle = '#163048';
      g.fillRect(560, 86, 370, 220);
      const pip = g.createLinearGradient(560, 86, 930, 306);
      pip.addColorStop(0, '#4a7aaa');
      pip.addColorStop(0.55, '#8eb56a');
      pip.addColorStop(1, '#6a8a4a');
      g.fillStyle = pip;
      g.fillRect(568, 94, 354, 172);
      g.fillStyle = '#d8c48a';
      g.fillRect(620, 200, 80, 50);
      g.fillRect(740, 188, 60, 62);
      g.fillStyle = '#fff';
      g.font = 'bold 15px sans-serif';
      g.fillText('SUNBEAM WATCH', 580, 292);
      this.scroll += 1.8;
      if (this.scroll > 1100) {
        this.scroll = 0;
        this.line = (this.line + 1) % this.headlines.length;
      }
      g.fillStyle = '#8a1c1c';
      g.fillRect(0, h - 52, w, 52);
      g.fillStyle = '#fff';
      g.font = 'bold 22px sans-serif';
      g.fillText(this.headlines[this.line], 28 - this.scroll, h - 18);
      g.fillStyle = 'rgba(255,255,255,0.04)';
      for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
      this.tex.needsUpdate = true;
    }
  });

  AFRAME.registerComponent('day-cycle', {
    init: function () {
      this.phase = 1;
      this.hold = 0;
      this.blend = 1;
      this.from = 1;
      this.brightness = 0.95;
      this.phases = [
        {
          name: 'Morning', sky: '#8fd0f2', amb: 0.52, hemi: 0.4, sun: 1.2, key: 0.32,
          sunColor: '#ffe2b0', ambColor: '#fff1dc', lamp: 0.55, fill: 0.28,
          overhead: 0.4, spot: 0.7, exposure: 1.22, ground: '#6aaa4a', bright: 0.72
        },
        {
          name: 'Afternoon', sky: '#4aa6e8', amb: 0.55, hemi: 0.42, sun: 1.65, key: 0.42,
          sunColor: '#fff3cc', ambColor: '#fff6ea', lamp: 0.45, fill: 0.28,
          overhead: 0.38, spot: 0.55, exposure: 1.32, ground: '#6aaa4a', bright: 1
        },
        {
          name: 'Golden hour', sky: '#e89a62', amb: 0.38, hemi: 0.28, sun: 1.15, key: 0.58,
          sunColor: '#ff9a4a', ambColor: '#ffd2a8', lamp: 1.7, fill: 0.42,
          overhead: 0.7, spot: 2.4, exposure: 1.28, ground: '#5a9a42', bright: 0.55
        },
        {
          name: 'Dusk', sky: '#3a2a58', amb: 0.22, hemi: 0.14, sun: 0.28, key: 0.72,
          sunColor: '#c45a4a', ambColor: '#4a3858', lamp: 2.2, fill: 0.38,
          overhead: 0.85, spot: 3.2, exposure: 1.18, ground: '#2a4a28', bright: 0.22
        },
        {
          name: 'Night', sky: '#0b1220', amb: 0.16, hemi: 0.08, sun: 0.04, key: 0.82,
          sunColor: '#9aa8c4', ambColor: '#243044', lamp: 2.5, fill: 0.32,
          overhead: 0.95, spot: 3.6, exposure: 1.12, ground: '#16301a', bright: 0.08
        }
      ];
      this.onKey = this.onKey.bind(this);
      window.addEventListener('keydown', this.onKey);
      const start = function () {
        const scene = this.el.sceneEl || this.el;
        if (scene.renderer) {
          scene.renderer.shadowMap.enabled = true;
          scene.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }
        this.apply(this.phases[this.phase], this.phases[this.phase], 1);
      }.bind(this);
      if (this.el.hasLoaded) start();
      else this.el.addEventListener('loaded', start);
    },
    remove: function () {
      window.removeEventListener('keydown', this.onKey);
    },
    onKey: function (evt) {
      if (evt.code !== 'KeyT' && evt.key !== 't' && evt.key !== 'T') return;
      if (evt.repeat) return;
      this.advance();
    },
    advance: function () {
      this.from = this.phase;
      this.phase = (this.phase + 1) % this.phases.length;
      this.blend = 0;
      this.hold = 0;
    },
    mixColor: function (a, b, t) {
      const ca = new THREE.Color(a);
      const cb = new THREE.Color(b);
      return '#' + ca.lerp(cb, t).getHexString();
    },
    apply: function (a, b, t) {
      const sky = document.querySelector('#sky');
      const sun = document.querySelector('#sun-light');
      const amb = document.querySelector('#ambient-light');
      const hemi = document.querySelector('#hemi-light');
      const lamp = document.querySelector('#lamp-light');
      const lampSpot = document.querySelector('#lamp-spot');
      const overhead = document.querySelector('#overhead-light');
      const ceilingSpot = document.querySelector('#ceiling-spot');
      const roomKey = document.querySelector('#room-key');
      const fill = document.querySelector('#room-fill');
      const bulb = document.querySelector('#lamp-bulb');
      const ceilingBulb = document.querySelector('#ceiling-bulb');
      const sunBall = document.querySelector('#sun-ball');
      const moonBall = document.querySelector('#moon-ball');
      const grass = document.querySelector('#garden');
      if (sky) sky.setAttribute('color', this.mixColor(a.sky, b.sky, t));
      if (sun) {
        sun.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.sun, b.sun, t));
        sun.setAttribute('light', 'color', this.mixColor(a.sunColor, b.sunColor, t));
      }
      if (amb) {
        amb.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.amb, b.amb, t));
        amb.setAttribute('light', 'color', this.mixColor(a.ambColor, b.ambColor, t));
      }
      if (hemi) hemi.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.hemi, b.hemi, t));
      if (lamp) lamp.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.lamp, b.lamp, t));
      const rugSpot = document.querySelector('#rug-spot');
      if (lampSpot) lampSpot.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.spot, b.spot, t));
      if (overhead) overhead.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.overhead, b.overhead, t));
      if (ceilingSpot) ceilingSpot.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.spot * 1.05, b.spot * 1.05, t));
      if (rugSpot) rugSpot.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.spot * 0.45, b.spot * 0.45, t));
      if (roomKey) roomKey.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.key, b.key, t));
      if (fill) fill.setAttribute('light', 'intensity', THREE.MathUtils.lerp(a.fill, b.fill, t));
      if (bulb) {
        const glow = 0.7 + THREE.MathUtils.lerp(a.lamp, b.lamp, t) * 0.45;
        bulb.setAttribute('material', 'emissiveIntensity', glow);
      }
      if (ceilingBulb) {
        ceilingBulb.setAttribute('material', 'emissiveIntensity', 0.7 + THREE.MathUtils.lerp(a.overhead, b.overhead, t) * 0.4);
      }
      if (sunBall) sunBall.setAttribute('visible', THREE.MathUtils.lerp(a.bright, b.bright, t) > 0.3);
      if (moonBall) moonBall.setAttribute('visible', THREE.MathUtils.lerp(a.bright, b.bright, t) < 0.28);
      if (grass) grass.setAttribute('material', 'color', this.mixColor(a.ground, b.ground, t));
      const scene = this.el.sceneEl || this.el;
      if (scene.renderer) {
        scene.renderer.toneMappingExposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
      }
      if (scene.setAttribute) {
        scene.setAttribute('background', 'color', this.mixColor(a.sky, b.sky, t));
      }
      this.brightness = THREE.MathUtils.lerp(a.bright, b.bright, t);
      const label = document.getElementById('time-name');
      if (label) label.textContent = 'Time: ' + (t < 0.5 ? a.name : b.name) + '  ·  T to change';
    },
    tick: function (time, delta) {
      const dt = Math.min(delta / 1000, 0.05);
      if (this.blend < 1) {
        this.blend = Math.min(1, this.blend + dt / 6);
        this.apply(this.phases[this.from], this.phases[this.phase], this.blend);
        return;
      }
      this.hold += dt;
      if (this.hold > 28) this.advance();
    }
  });

  function mesh(geo, material, x, y, z, sx, sy, sz) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    if (sx) m.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  AFRAME.registerComponent('sitting-cat', {
    schema: {
      coat: { type: 'string', default: 'grey' },
      personality: { type: 'string', default: 'diva' },
      name: { type: 'string', default: 'Mist' },
      primary: { type: 'boolean', default: true }
    },

    init: function () {
      this.isTuxedo = this.data.coat === 'tuxedo';
      this.isClown = this.data.personality === 'clown';
      this.traits = this.buildTraits();
      this.affection = 0.4;
      this.playUrge = 0.35 + Math.random() * 0.3;
      this.napUrge = 0.2 + Math.random() * 0.3;
      this.huntUrge = 0.3;
      this.socialUrge = 0.25;
      this.fur = furTexture(this.isTuxedo ? 'black' : 'grey');
      if (this.isTuxedo) {
        this.furMat = mat('#1c1816', { map: this.fur, roughness: 0.94 });
        this.whiteMat = mat('#f7f4ef', { roughness: 0.84 });
        this.pinkMat = mat('#f08a9a', { roughness: 0.48 });
        this.noseMat = mat('#2a2220', { roughness: 0.38 });
        this.eyeWhite = mat('#fffaf2', { roughness: 0.22 });
        // Brighter jade so the black pupils read clearly
        this.irisMat = mat('#7adf6a', { roughness: 0.18, metalness: 0.04, emissive: '#3cb05a', emissiveIntensity: 0.55 });
        this.irisInner = mat('#2f9a48', { roughness: 0.24, emissive: '#1f7a38', emissiveIntensity: 0.22 });
        this.earMat = mat('#14110f', { roughness: 0.92 });
        this.collarMat = mat('#5a2040', { roughness: 0.45 });
        this.whiskerMat = mat('#ffffff', { roughness: 0.32 });
        this.pupilMat = mat('#050403', { roughness: 0.08 });
      } else {
        this.furMat = mat('#b7c0c8', { map: this.fur, roughness: 0.92 });
        this.whiteMat = mat('#f4f1ea', { roughness: 0.86 });
        this.pinkMat = mat('#f08a9a', { roughness: 0.48 });
        this.noseMat = mat('#4a3a38', { roughness: 0.4 });
        this.eyeWhite = mat('#f7f0e4', { roughness: 0.28 });
        this.irisMat = mat('#e07a1c', { roughness: 0.2, metalness: 0.06, emissive: '#c45410', emissiveIntensity: 0.42 });
        this.irisInner = mat('#b84a0c', { roughness: 0.28, emissive: '#8a3008', emissiveIntensity: 0.2 });
        this.earMat = mat('#7d8894', { roughness: 0.9 });
        this.collarMat = mat('#2c4a7a', { roughness: 0.45 });
        this.whiskerMat = mat('#f4efe6', { roughness: 0.4 });
        this.pupilMat = mat('#0a0806', { roughness: 0.12 });
      }
      this.shineMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.05,
        emissive: '#ffffff',
        emissiveIntensity: this.isTuxedo ? 1.15 : 0.95
      });
      this.padMat = mat('#c98986', { roughness: 0.6 });
      this.tagMat = mat('#e6c25a', { roughness: 0.25, metalness: 0.65 });

      this.root = new THREE.Group();
      this.body = new THREE.Group();
      this.head = new THREE.Group();
      this.legs = [];
      this.tail = [];
      this.lids = [];
      this.ears = [];
      this.whiskers = [];
      this.pupils = [];
      this.build();
      this.el.setObject3D('mesh', this.root);

      this.state = 'wander';
      this.stateTime = 0;
      this.sitBlend = 0;
      this.walkPhase = 0;
      this.yaw = 0;
      this.pos = this.el.object3D.position.clone();
      this.pos.y = 0;
      this.jumpFrom = new THREE.Vector3();
      this.seatLift = this.isTuxedo ? 0.1 : 0.06;
      this.lapPos = new THREE.Vector3(0, 0.58 + this.seatLift, -0.18);
      this._napping = false;
      this._climbHop = false;
      this._hopT = 0;
      this._buddy = null;
      this._playRole = '';
      this.wanderPhase = this.isTuxedo ? 1.85 : 0;
      this.wanderBiasX = this.isTuxedo ? 0.55 : -0.15;
      this.happiness = 0;
      this.petting = false;
      this.strokeEnergy = 0;
      this.lean = 0;
      this.blink = 0;
      this.blinkHold = 0;
      this.nextBlink = 1.2 + Math.random() * 1.8;
      this.purr = createPurr();
      this.meow = createMeow();
      this.growl = createGrowl();
      this.eatSound = createEat();
      this.nipSound = createNipRustle();
      this.mood = 'sweet';
      this.moodTimer = 8 + Math.random() * 6;
      this.temper = 0.35;
      this.tailFlap = 0;
      this.pawPlay = 0;
      this.lookUp = 0;
      this.walkTarget = new THREE.Vector3();
      this.jumpLand = new THREE.Vector3();
      this.clickMarker = null;
      this.hearts = [];
      this.trick = '';
      this.userWalk = false;
      this.gait = 'walk';
      this.walkSpeed = 0.75;
      this.poseMix = { loaf: 0, stretch: 0, flop: 0, groom: 0, crouch: 0, roll: 0, sleep: 0, belly: 0 };
      this.bellyTickle = 0;
      this.chinTickle = 0;
      this.strokeHold = 0;
      this.headPush = 0;
      this.petZone = 'none';
      this.petPoint = new THREE.Vector3();
      this.nipPhase = 0;
      this.trickTarget = new THREE.Vector3();
      this.zoomNext = 0;
      this.leftLap = false;
      this.lick = 0;
      this.blepHold = false;
      this.nextLick = 14 + Math.random() * 12;
      this.doubleBlink = 0;
      this.climbIndex = 0;
      this.wantChase = false;
      this.mouseCool = 1 + Math.random() * 2;
      this.mouseCheck = 0;
      this._wandPhase = '';
      this._wandTimer = 0;
      this._wandStalk = 0.3;
      this._wandLeapH = 0.35;
      this._wandLeapDur = 0.48;
      this._wandGrab = 0;
      this._wandDidGrab = false;
      this.calledToLap = false;
      this.waveHist = [];
      this.waveCool = 0;
      this.wavePos = new THREE.Vector3();
      this.awayTime = 0;
      this.eyePos = EYE_POS.clone();
      this.makeHearts();
      this.nameTag = null;
      this.nameArrow = null;
      this.nameSprite = null;
      this.nameTagAge = 0;
      this.nameTagDelay = 5;
      this.nameTagDone = false;
      this.onPet = this.onPet.bind(this);
      this.onFloorClick = this.onFloorClick.bind(this);
      this.onMouseDash = this.onMouseDash.bind(this);
      this.el.addEventListener('cat-pet', this.onPet);
      if (this.data.primary) window.addEventListener('pointerdown', this.onFloorClick);
      this.el.sceneEl.addEventListener('mouse-dash', this.onMouseDash);
      this.el.object3D.position.copy(this.pos);
      this.el.object3D.rotation.set(0, 0, 0);
    },

    remove: function () {
      this.el.removeEventListener('cat-pet', this.onPet);
      if (this.data.primary) window.removeEventListener('pointerdown', this.onFloorClick);
      this.el.sceneEl.removeEventListener('mouse-dash', this.onMouseDash);
      this.purr.stop();
      if (this.eatSound) this.eatSound.stop();
      this.el.removeObject3D('mesh');
    },

    build: function () {
      const fur = this.furMat;
      const white = this.whiteMat;
      const sphere = new THREE.SphereGeometry(1, 22, 16);
      const cap = new THREE.CapsuleGeometry(1, 1.2, 6, 12);

      this.body.position.set(0, this.isTuxedo ? 0.012 : 0.032, 0);
      this.root.add(this.body);

      if (this.isTuxedo) {
        this.haunch = mesh(sphere, fur, 0, 0.045, -0.075, 0.115, 0.09, 0.1);
        this.chest = mesh(sphere, fur, 0, 0.055, 0.075, 0.095, 0.082, 0.09);
        this.body.add(this.haunch);
        this.body.add(this.chest);
        // Flat tuxedo bib — wide/shallow, tucked into chest (not a hanging ball)
        this.body.add(mesh(sphere, white, 0, 0.04, 0.09, 0.052, 0.05, 0.032));
      } else {
        this.haunch = mesh(sphere, fur, 0, 0.04, -0.07, 0.09, 0.07, 0.08);
        this.chest = mesh(sphere, fur, 0, 0.05, 0.07, 0.075, 0.065, 0.07);
        this.body.add(this.haunch);
        this.body.add(this.chest);
        // Short wide tummy blaze — shallow depth so it doesn’t read as a hanging egg
        this.body.add(mesh(sphere, white, 0, 0.03, 0.078, 0.056, 0.022, 0.02));
      }

      const legSpecs = [
        { x: -0.04, z: 0.08, front: true },
        { x: 0.04, z: 0.08, front: true },
        { x: -0.045, z: -0.07, front: false },
        { x: 0.045, z: -0.07, front: false }
      ];
      legSpecs.forEach(function (spec) {
        const leg = new THREE.Group();
        leg.position.set(spec.x, 0.02, spec.z);
        leg.userData.front = spec.front;
        leg.userData.side = spec.x < 0 ? -1 : 1;
        leg.userData.restY = 0.02;
        leg.userData.restZ = spec.z;
        const bone = mesh(cap, fur, 0, this.isTuxedo ? -0.038 : -0.028, 0, this.isTuxedo ? 0.02 : 0.018, this.isTuxedo ? 0.032 : 0.022, this.isTuxedo ? 0.02 : 0.018);
        const pawMat = this.isTuxedo ? white : fur;
        const paw = mesh(sphere, pawMat, 0, this.isTuxedo ? -0.078 : -0.058, 0.008, this.isTuxedo ? 0.023 : 0.02, this.isTuxedo ? 0.014 : 0.012, this.isTuxedo ? 0.025 : 0.022);
        paw.add(mesh(sphere, this.padMat, 0, -0.006, 0.002, 0.7, 0.4, 0.7));
        leg.add(bone);
        leg.add(paw);
        this.body.add(leg);
        this.legs.push(leg);
      }, this);

      this.head.position.set(0, 0.1, 0.13);
      this.body.add(this.head);
      this.head.add(mesh(sphere, fur, 0, 0.018, 0.0, 0.062, 0.056, 0.058));
      this.head.add(mesh(sphere, fur, -0.036, 0.004, 0.028, 0.022, 0.02, 0.02));
      this.head.add(mesh(sphere, fur, 0.036, 0.004, 0.028, 0.022, 0.02, 0.02));
      if (this.isTuxedo) this.head.add(mesh(sphere, white, 0, 0.0, 0.046, 0.034, 0.026, 0.028));
      else this.head.add(mesh(sphere, white, 0, 0.002, 0.044, 0.028, 0.02, 0.022));
      if (this.isTuxedo) {
        // Pink tuxedo nose — larger so it reads on the white muzzle
        this.head.add(mesh(sphere, this.pinkMat, 0, 0.0, 0.068, 0.014, 0.01, 0.012));
      } else {
        this.head.add(mesh(sphere, this.noseMat, 0, 0.001, 0.064, 0.008, 0.006, 0.008));
      }
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 18), this.collarMat);
      collar.rotation.x = 1.25;
      collar.position.set(0, -0.004, 0.016);
      collar.castShadow = true;
      this.head.add(collar);
      const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.002, 16), this.tagMat);
      tag.rotation.x = 1.15;
      tag.position.set(0.026, -0.01, 0.028);
      this.head.add(tag);
      this.tongue = mesh(sphere, this.pinkMat, 0, -0.01, 0.052, 0.011, 0.006, 0.016);
      this.tongue.visible = false;
      this.tongue.renderOrder = 2;
      this.head.add(this.tongue);
      this.makeWhiskers();

      const earL = this.makeEar(-1);
      const earR = this.makeEar(1);
      this.head.add(earL, earR);
      this.ears.push(earL, earR);

      [-0.023, 0.023].forEach(function (x) {
        const eye = new THREE.Group();
        eye.position.set(x, 0.021, 0.047);
        const cute = this.isTuxedo;
        const ew = cute ? 0.02 : 0.017;
        const irisR = cute ? 0.018 : 0.0155;
        // Tubby: thicker oval pupils so they don't vanish into the green
        const px = cute ? 0.0055 : 0.002;
        const py = cute ? 0.0135 : 0.0125;
        const pz = cute ? 0.005 : 0.0035;
        const white = mesh(sphere, this.eyeWhite, 0, 0, 0, ew, ew, cute ? 0.012 : 0.01);
        const iris = mesh(sphere, this.irisMat, 0, 0, 0.004, irisR, irisR, cute ? 0.013 : 0.011);
        const inner = mesh(sphere, this.irisInner, 0, 0, 0.008, cute ? 0.01 : 0.008, cute ? 0.01 : 0.008, cute ? 0.006 : 0.005);
        const pupil = mesh(sphere, this.pupilMat, 0, 0, cute ? 0.012 : 0.011, px, py, pz);
        pupil.userData.pupilScale = { x: px, y: py, z: pz };
        const shine = new THREE.Mesh(sphere, this.shineMat);
        shine.position.set(x < 0 ? 0.0045 : -0.0045, cute ? 0.006 : 0.005, cute ? 0.0145 : 0.013);
        shine.scale.set(cute ? 0.005 : 0.0036, cute ? 0.0044 : 0.0032, cute ? 0.0026 : 0.002);
        shine.castShadow = false;
        shine.receiveShadow = false;
        const lid = mesh(sphere, fur, 0, 0.012, 0.006, cute ? 0.023 : 0.02, cute ? 0.004 : 0.0035, cute ? 0.016 : 0.014);
        lid.userData.lidScale = { x: cute ? 0.023 : 0.02, y: cute ? 0.02 : 0.017, z: cute ? 0.016 : 0.014 };
        lid.userData.lidY = 0.012;
        lid.userData.openY = cute ? 0.004 : 0.0035;
        lid.renderOrder = 1;
        eye.add(white, iris, inner, pupil, shine, lid);
        this.head.add(eye);
        this.pupils.push(pupil);
        this.lids.push(lid);
      }, this);

      this.tailRoot = new THREE.Group();
      this.tailRoot.position.set(0.02, 0.04, -0.1);
      this.body.add(this.tailRoot);
      for (let i = 0; i < 6; i++) {
        const seg = mesh(new THREE.SphereGeometry(0.016 - i * 0.0015, 10, 8), fur, 0, 0, -0.028 * i);
        this.tailRoot.add(seg);
        this.tail.push(seg);
      }
    },

    makeWhiskers: function () {
      const rows = [
        { y: 0.008, pitch: 0.2 },
        { y: 0.002, pitch: 0.02 },
        { y: -0.004, pitch: -0.18 }
      ];
      const len = this.isTuxedo ? 0.068 : 0.04;
      const thick = this.isTuxedo ? 0.0016 : 0.001;
      [-1, 1].forEach(function (side) {
        rows.forEach(function (row) {
          const hair = new THREE.Mesh(new THREE.BoxGeometry(len, thick, thick), this.whiskerMat);
          hair.position.set(side * (this.isTuxedo ? 0.05 : 0.042), row.y + 0.004, this.isTuxedo ? 0.055 : 0.052);
          hair.rotation.set(0, side * -0.22, side * row.pitch);
          hair.castShadow = false;
          this.head.add(hair);
          this.whiskers.push(hair);
        }, this);
      }, this);
    },

    makeEar: function (side) {
      const ear = new THREE.Group();
      ear.position.set(side * 0.046, 0.068, -0.004);
      ear.rotation.set(0.2, side * -0.22, side * 0.4);
      const outer = mesh(new THREE.CylinderGeometry(0.0016, 0.016, 0.042, 8), this.earMat, 0, 0.022, 0, 1, 1, 0.38);
      const inner = mesh(new THREE.CylinderGeometry(0.001, 0.01, 0.03, 8), this.pinkMat, 0, 0.017, 0.004, 0.9, 1, 0.22);
      ear.add(outer, inner);
      ear.userData.baseZ = side * 0.4;
      return ear;
    },

    makeHearts: function () {
      for (let i = 0; i < 5; i++) {
        const heart = document.createElement('a-entity');
        heart.setAttribute('geometry', 'primitive: sphere; radius: 0.01');
        heart.setAttribute('material', 'color: #ff8aa0; shader: flat; opacity: 0; transparent: true');
        this.el.appendChild(heart);
        this.hearts.push({ el: heart, age: 9, x: 0, y: 0 });
      }
    },

    makeNameIntro: function () {
      const name = this.data.name || (this.isTuxedo ? 'Oreo' : 'Mist');
      const group = new THREE.Group();
      group.position.set(0, this.isTuxedo ? 0.34 : 0.3, 0);
      group.renderOrder = 10;

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 72;
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, 256, 72);
      g.font = '700 34px Trebuchet MS, Segoe UI, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const label = name;
      const tw = Math.max(96, g.measureText(label).width + 36);
      const x0 = 128 - tw * 0.5;
      g.fillStyle = 'rgba(18, 12, 8, 0.72)';
      g.beginPath();
      const r = 14;
      g.moveTo(x0 + r, 10);
      g.arcTo(x0 + tw, 10, x0 + tw, 58, r);
      g.arcTo(x0 + tw, 58, x0, 58, r);
      g.arcTo(x0, 58, x0, 10, r);
      g.arcTo(x0, 10, x0 + tw, 10, r);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff6e8';
      g.fillText(label, 128, 34);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
        depthWrite: false
      }));
      sprite.scale.set(0.5, 0.14, 1);
      sprite.position.set(0, 0.1, 0);
      sprite.renderOrder = 11;
      group.add(sprite);

      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.028, 0.055, 3),
        new THREE.MeshBasicMaterial({ color: 0xffe7b0, depthTest: false, transparent: true, opacity: 1 })
      );
      arrow.rotation.z = Math.PI;
      arrow.position.set(0, 0.01, 0);
      arrow.renderOrder = 11;
      group.add(arrow);

      this.root.add(group);
      this.nameTag = group;
      this.nameSprite = sprite;
      this.nameArrow = arrow;
      this.nameTagAge = 0;
    },

    onPet: function (evt) {
      AudioBus.unlock();
      this.petting = !!evt.detail.active;
      if (evt.detail.point) this.petPoint.copy(evt.detail.point);
      if (evt.detail.forceZone === 'chin' || evt.detail.forceZone === 'head' || evt.detail.forceZone === 'back') {
        this.petZone = evt.detail.forceZone;
        if (this.petting && this.petZone === 'chin') this.chinTickle = 1;
      } else this.classifyPet(this.petting ? evt.detail.point : null);
      if (!this.petting) return;
      if (evt.detail.stroke > 0.0015) {
        this.happiness = Math.min(1, this.happiness + evt.detail.stroke * 2.4);
        this.strokeEnergy = Math.min(1, this.strokeEnergy + evt.detail.stroke * 6);
        this.strokeHold = Math.min(1, this.strokeHold + 0.35);
        if (evt.detail.stroke > 0.01) this.burstHeart();
        if (this.petZone === 'belly') this.bellyTickle = 1;
        if (this.petZone === 'chin') this.chinTickle = 1;
        // Head push is for crown scritches only — chin gets its own lift
        if (this.petZone === 'head') {
          this.headPush = Math.min(1, this.headPush + evt.detail.stroke * 5);
        }
      }
    },

    classifyPet: function (point) {
      if (!point || !this.head || !this.body) {
        this.petZone = 'none';
        return;
      }
      this.head.updateWorldMatrix(true, false);
      this.body.updateWorldMatrix(true, false);
      TMP_V1.copy(point);
      this.head.worldToLocal(TMP_V1);
      if (TMP_V1.y < 0.012 && TMP_V1.y > -0.055 && TMP_V1.z > 0.018 && Math.abs(TMP_V1.x) < 0.06) {
        this.petZone = 'chin';
        return;
      }
      if (TMP_V1.length() < 0.095) {
        this.petZone = 'head';
        return;
      }
      TMP_V2.copy(point);
      this.body.worldToLocal(TMP_V2);
      if (TMP_V2.y < 0.025 && Math.abs(TMP_V2.z) < 0.11) {
        this.petZone = 'belly';
        return;
      }
      this.petZone = 'back';
    },

    buddyOnLap: function () {
      const buddy = this.getBuddy();
      if (!buddy) return false;
      if (buddy.calledToLap) return true;
      if (buddy.state === 'sit' || buddy.state === 'approach' || buddy.state === 'jump') return true;
      if (buddy.state === 'trick' && !buddy.leftLap && buddy.pos && buddy.pos.y > 0.28) return true;
      return false;
    },

    comeToLap: function () {
      if (this.buddyOnLap()) return;
      const cam = this.el.sceneEl.camera;
      if (this.el.sceneEl.is('vr-mode') && cam) {
        cam.updateMatrixWorld(true);
        cam.getWorldPosition(this.lapPos);
        cam.getWorldDirection(TMP_V1);
        TMP_V1.y = 0;
        if (TMP_V1.lengthSq() < 1e-6) TMP_V1.set(0, 0, -1);
        TMP_V1.normalize();
        this.lapPos.addScaledVector(TMP_V1, 0.34);
        this.lapPos.y = THREE.MathUtils.clamp(this.lapPos.y - 0.82, 0.52, 0.98) + this.seatLift;
        this.lapPos.x = THREE.MathUtils.clamp(this.lapPos.x, -3.2, 3.2);
        this.lapPos.z = THREE.MathUtils.clamp(this.lapPos.z, -3.0, 2.6);
      } else {
        this.lapPos.set(0, 0.58 + this.seatLift, -0.18);
      }
      this.calledToLap = true;
      this.trick = '';
      this.userWalk = false;
      this.leftLap = false;
      this.wantChase = false;
      if (this.state === 'jump') return;
      if (this.state === 'sit' && this.pos.distanceTo(this.lapPos) < 0.28) return;
      if (this.pos.y > 0.3) {
        this.leaveLap(TMP_V2.set(this.lapPos.x, 0, this.lapPos.z));
        this.calledToLap = true;
        return;
      }
      this.setState('approach');
      if (this.meow) this.meow.play();
    },

    detectWave: function (dt) {
      this.waveCool = Math.max(0, this.waveCool - dt);
      if (!this.data.primary) return;
      if (!this.el.sceneEl.is('vr-mode')) return;
      const toy = document.querySelector('#wand-toy');
      const wand = toy && toy.components['wand-toy'];
      if (wand && wand.held) return;
      const hand = document.querySelector('#rightHand');
      const tracking = hand && hand.components['hand-tracking-controls'];
      if (!tracking || !tracking.hasPoses || !tracking.jointPoses) return;
      this.wavePos.setFromMatrixPosition(TMP_M4.fromArray(tracking.jointPoses, 0));
      if (this.wavePos.y < 0.8) {
        this.waveHist.length = 0;
        return;
      }
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      this.waveHist.push({ t: now, x: this.wavePos.x, z: this.wavePos.z });
      while (this.waveHist.length && now - this.waveHist[0].t > 1.25) this.waveHist.shift();
      if (this.waveCool > 0 || this.waveHist.length < 8) return;
      let reversals = 0;
      let last = 0;
      let travel = 0;
      for (let i = 1; i < this.waveHist.length; i++) {
        const dx = this.waveHist[i].x - this.waveHist[i - 1].x;
        const dz = this.waveHist[i].z - this.waveHist[i - 1].z;
        travel += Math.hypot(dx, dz);
        const along = Math.abs(dx) > Math.abs(dz) ? dx : dz;
        if (last !== 0 && along * last < 0 && Math.abs(along) > 0.006) reversals += 1;
        if (Math.abs(along) > 0.004) last = along;
      }
      if (reversals >= 3 && travel > 0.32) {
        this.waveCool = 5;
        this.waveHist.length = 0;
        this.comeToLap();
      }
    },



    buildTraits: function () {
      // Mist = regal loft queen. Oreo = tubby chaos goblin.
      if (this.isClown) {
        return {
          id: 'clown',
          label: 'Oreo',
          lapLove: 0.22,
          lapPatience: 0.28,
          playDrive: 0.94,
          huntDrive: 0.9,
          climbDrive: 0.48,
          napDrive: 0.58,
          socialDrive: 0.95,
          dignity: 0.18,
          stareDrive: 0.22,
          groomDrive: 0.28,
          watchDrive: 0.3,
          foodDrive: 0.72,
          spiceLeave: 0.78,
          chaosBurst: 0.9,
          affectionNeed: 0.55,
          wanderSpeed: 0.78,
          walkMul: 1.12,
          voice: 'clown'
        };
      }
      return {
        id: 'diva',
        label: 'Mist',
        lapLove: 0.45,
        lapPatience: 0.5,
        playDrive: 0.48,
        huntDrive: 0.55,
        climbDrive: 0.78,
        napDrive: 0.65,
        socialDrive: 0.62,
        dignity: 0.92,
        stareDrive: 0.9,
        groomDrive: 0.86,
        watchDrive: 0.85,
        foodDrive: 0.4,
        spiceLeave: 0.5,
        chaosBurst: 0.38,
        affectionNeed: 0.82,
        wanderSpeed: 0.52,
        walkMul: 0.9,
        voice: 'diva'
      };
    },

    weightedPick: function (bags) {
      let total = 0;
      for (let i = 0; i < bags.length; i++) total += Math.max(0, bags[i].w);
      if (total <= 0) return bags[0].items[0];
      let r = Math.random() * total;
      for (let i = 0; i < bags.length; i++) {
        r -= Math.max(0, bags[i].w);
        if (r <= 0) {
          const items = bags[i].items;
          return items[Math.floor(Math.random() * items.length)];
        }
      }
      return bags[bags.length - 1].items[0];
    },

    thinkCat: function (dt) {
      const T = this.traits || this.buildTraits();
      if (this.petting || this.strokeHold > 0.35) {
        this.affection = Math.min(1, this.affection + dt * 0.4);
        this.playUrge = Math.max(0, this.playUrge - dt * 0.05);
      } else {
        this.affection = Math.max(0, this.affection - dt * 0.035 * T.affectionNeed);
        this.playUrge = Math.min(1, this.playUrge + dt * 0.028 * T.playDrive);
        this.napUrge = Math.min(1, this.napUrge + dt * 0.018 * T.napDrive);
        this.socialUrge = Math.min(1, this.socialUrge + dt * 0.02 * T.socialDrive);
        this.huntUrge = Math.min(1, this.huntUrge + dt * 0.022 * T.huntDrive);
      }
      if (this.state === 'trick') {
        const busy = this.trick === 'zoom' || this.trick === 'wrestle' || this.trick === 'chasebuddy' || this.trick === 'chase' || this.trick === 'wand';
        if (busy) {
          this.playUrge = Math.max(0, this.playUrge - dt * 0.18);
          this.napUrge = Math.min(1, this.napUrge + dt * 0.12);
          this.huntUrge = Math.max(0, this.huntUrge - dt * 0.1);
        }
        if (this.trick === 'cushionnap' || this.trick === 'sleep' || this.trick === 'loaf') {
          this.napUrge = Math.max(0, this.napUrge - dt * 0.15);
          this.playUrge = Math.min(1, this.playUrge + dt * 0.04 * T.playDrive);
        }
      }
      if (this.state === 'sit' && this.petting) this.napUrge = Math.min(1, this.napUrge + dt * 0.05);
    },

    voiceLine: function (key) {
      const diva = {
        wander: 'Gliding. Judging the furniture arrangement.',
        approach: 'You may host me. Briefly.',
        sit: 'Claiming the lap. Do not squirm.',
        idle: 'Considering which of you is worthy.',
        ignore: 'Ahem. The chin exists. Use it.',
        spicy: 'I am not amused. Do better.',
        chaos: 'Royalty has entered her villain era.',
        sweet: 'Slow blink. You are… acceptable.',
        hunt: 'Prey detected. Dignity paused.',
        play: 'A single elegant bat. That is all.',
        nap: 'Throne secured. Eyes closing. Do not move.'
      };
      const clown = {
        wander: 'Tubby patrol. Looking for trouble.',
        approach: 'Coming in hot. Prepare the pets.',
        sit: 'Lap claimed! Squish protocol engaged.',
        idle: 'Brain cell loading… loading… ZOOM?',
        ignore: 'Hello?? The void demands scritches.',
        spicy: 'Tail thumping. Someone will pay.',
        chaos: 'THE FLOOR IS LAVA AND ALSO A TOY.',
        sweet: 'Blep. Love you. Also your sleeve.',
        hunt: 'MOUSE. ALL PAWS. NO BRAKES.',
        play: 'Wrestle club is now in session.',
        nap: 'Crash nap. Wake me for snacks or chaos.'
      };
      const pack = (this.traits && this.traits.voice === 'clown') ? clown : diva;
      return pack[key] || pack.idle;
    },

    tickTemper: function (dt) {
      this.thinkCat(dt);
      const T = this.traits || this.buildTraits();
      this.moodTimer -= dt;
      if (this.moodTimer <= 0) {
        // Personality-skewed mood rolls
        const roll = Math.random();
        let sweetW = 0.34 + T.affectionNeed * 0.12 - T.chaosBurst * 0.08;
        let spicyW = 0.33 + T.dignity * 0.1;
        // normalize
        const chaosW = Math.max(0.15, 1 - sweetW - spicyW);
        const total = sweetW + spicyW + chaosW;
        const a = sweetW / total;
        const b = (sweetW + spicyW) / total;
        if (roll < a) this.mood = 'sweet';
        else if (roll < b) this.mood = 'spicy';
        else this.mood = 'chaos';
        this.temper = this.mood === 'sweet' ? 0.22 : (this.mood === 'spicy' ? 0.58 : 0.88);
        this.moodTimer = (this.mood === 'chaos' ? 5 + T.chaosBurst * 3 : 9) + Math.random() * 7;

        const free = this.state !== 'sit' && this.state !== 'approach' && this.state !== 'jump' && this.state !== 'jumpdown';
        const onLap = this.state === 'sit';

        if (this.mood === 'chaos') {
          if (onLap && !this.petting && Math.random() < (0.45 + T.chaosBurst * 0.4)) {
            const burst = this.weightedPick([
              { w: T.playDrive, items: ['zoom', 'zoom', 'carpetpaw'] },
              { w: T.climbDrive, items: ['climb', 'post'] },
              { w: T.socialDrive, items: ['chasebuddy', 'wrestle', 'batbuddy'] },
              { w: T.huntDrive * 0.5, items: ['yarn', 'pounce'] }
            ]);
            this.startNamedTrick(burst, true);
          } else if (free && Math.random() < (0.4 + T.chaosBurst * 0.45)) {
            const burst = this.weightedPick([
              { w: T.playDrive, items: ['zoom', 'zoom', 'pounce', 'yarn'] },
              { w: T.socialDrive, items: ['chasebuddy', 'wrestle', 'batbuddy', 'fight'] },
              { w: T.climbDrive, items: ['climb', 'climb', 'post'] },
              { w: T.huntDrive, items: ['yarn', 'carpetpaw'] }
            ]);
            this.startNamedTrick(burst, false);
          }
        } else if (this.mood === 'sweet') {
          if (free && this.affection < T.affectionNeed * 0.55 && Math.random() < T.lapLove * 0.22) {
            if (!this.buddyOnLap()) this.comeToLap();
          } else if (free && Math.random() < 0.55) {
            // Prefer floor life over the lap
            this.startNamedTrick(this.weightedPick([
              { w: T.playDrive, items: ['yarn', 'carpetpaw', 'zoom'] },
              { w: T.socialDrive, items: ['chasebuddy', 'wrestle', 'batbuddy', 'groombuddy'] },
              { w: T.groomDrive, items: ['groom', 'slowblink', 'loaf'] },
              { w: T.watchDrive, items: ['fishwatch', 'birdwatch'] },
              { w: T.climbDrive, items: ['climb', 'post', 'box'] }
            ]), false);
          } else if (free && Math.random() < T.groomDrive * 0.35) {
            this.startNamedTrick(this.weightedPick([
              { w: T.groomDrive, items: ['groom', 'slowblink', 'eyecontact', 'loaf'] },
              { w: T.socialDrive * 0.5, items: ['groombuddy', 'starebuddy'] },
              { w: T.watchDrive, items: ['fishwatch', 'birdwatch'] }
            ]), false);
          }
        } else if (this.mood === 'spicy') {
          if (onLap && !this.petting && Math.random() < T.spiceLeave * 0.55) {
            this.startNamedTrick(this.weightedPick([
              { w: T.stareDrive, items: ['stare', 'tailflap', 'fishwatch'] },
              { w: T.climbDrive, items: ['climb', 'post'] },
              { w: T.playDrive * 0.6, items: ['zoom', 'scratch'] }
            ]), true);
          } else if (free && Math.random() < 0.4) {
            this.startNamedTrick(this.weightedPick([
              { w: T.stareDrive, items: ['stare', 'tailflap', 'starebuddy'] },
              { w: T.climbDrive, items: ['post', 'scratch', 'climb'] },
              { w: T.watchDrive, items: ['fishwatch', 'birdwatch'] }
            ]), false);
          }
        }
      }

      // Lap patience: divas stay; clowns get antsy
      if (this.state === 'sit' && !this.petting && this.strokeHold < 0.25) {
        const patience = 8 + this.traits.lapPatience * 22;
        if (this.stateTime > patience && Math.random() < 0.01 + (1 - this.traits.lapPatience) * 0.02) {
          this.startNamedTrick(this.weightedPick([
            { w: this.traits.playDrive, items: ['zoom', 'yarn', 'carpetpaw'] },
            { w: this.traits.napDrive, items: ['cushionnap', 'loaf', 'sunloaf'] },
            { w: this.traits.watchDrive, items: ['fishwatch', 'birdwatch', 'stare'] },
            { w: this.traits.climbDrive, items: ['climb', 'post'] }
          ]), true);
        }
      }

      // Affection hunger — come demand pets
      if (this.affection < 0.18 && this.state === 'wander' && Math.random() < dt * 0.15 * this.traits.affectionNeed) {
        if (!this.buddyOnLap()) this.comeToLap();
      }

      // Oreo crashes after play; Mist loft-naps when serene
      if (this.napUrge > 0.82 && this.state === 'idle' && Math.random() < dt * 0.8) {
        this.napUrge = 0.2;
        this.startNamedTrick(this.traits.id === 'clown' ? 'cushionnap' : (Math.random() < 0.5 ? 'loaf' : 'cushionnap'), false);
      }
    },

    maybeGoSit: function (dt) {
      const T = this.traits || this.buildTraits();
      // Rare lap visits — they should mostly entertain themselves
      const interval = 55 + (1 - T.lapLove) * 95 + (this.data.primary ? 0 : 12);
      const heading = this.state === 'approach' || this.state === 'jump';
      const onSeat = this.state === 'sit' || (this.state === 'trick' && !this.leftLap && this.pos.distanceTo(this.lapPos) < 0.3);
      if (onSeat || heading) {
        this.awayTime = 0;
        return;
      }
      const toy = document.querySelector('#wand-toy');
      if (toy && toy.components['wand-toy'] && toy.components['wand-toy'].held) return;
      // Soft affection craving — don't rush the lap
      const accel = 1 + Math.max(0, T.affectionNeed - this.affection) * 0.25;
      this.awayTime += dt * accel;
      if (this.awayTime >= interval) {
        if (this.buddyOnLap()) {
          this.awayTime = interval - 18;
          return;
        }
        // Often pick a floor activity instead of the lap
        if (Math.random() < 0.55) {
          this.awayTime = interval * 0.35;
          if (this.state === 'idle' || this.state === 'wander') this.pickTrick(false);
          return;
        }
        this.awayTime = 0;
        this.comeToLap();
      }
    },

    soakPets: function (dt) {
      if (this.strokeHold < 0.3) return false;
      if (this.state === 'approach' || this.state === 'jump' || this.state === 'jumpdown') return false;
      if (this.trick === 'climb' || this.trick === 'chase' || this.trick === 'zoom' || this.trick === 'flee' || this.trick === 'chasebuddy' || this.trick === 'wrestle' || this.trick === 'batbuddy') return false;
      if (this.calledToLap) return false;
      if (this.trick === 'wand' && this._wandPhase === 'leap') return false;
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.88, 5, dt);
      if (this.pos.y < 0.3) this.pos.y = 0;
      return true;
    },

    // Nearest free-ish cat for a click job (Mist or Oreo)
    pickCatForJob: function (point) {
      const nodes = document.querySelectorAll('[sitting-cat]');
      let best = null;
      let bestScore = Infinity;
      const px = point ? point.x : 0;
      const pz = point ? point.z : 0;
      for (let i = 0; i < nodes.length; i++) {
        const c = nodes[i].components['sitting-cat'];
        if (!c || !c.pos) continue;
        let score = (c.pos.x - px) * (c.pos.x - px) + (c.pos.z - pz) * (c.pos.z - pz);
        if (c.state === 'jump' || c.state === 'jumpdown' || c.state === 'eyejump') score += 80;
        if (c.trick === 'wand' && c._wandPhase === 'leap') score += 120;
        if (c.trick === 'chase') score += 14;
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
      return best || this;
    },

    sendCatJob: function (trick, point, spot) {
      const cat = this.pickCatForJob(point || spot || this.pos);
      if (!cat) return;
      if (trick === 'chase') {
        const mouseEl = document.querySelector('#house-mouse') || document.querySelector('[house-mouse]');
        const mouse = mouseEl && mouseEl.components['house-mouse'];
        if (mouse && mouse.state === 'hide' && mouse.dash) mouse.dash();
        cat.startChase();
        return;
      }
      if (trick === 'walk') {
        cat.goTo(point);
        return;
      }
      cat.startNamedTrick(trick);
      if (spot) cat.trickTarget.copy(spot);
    },

    onFloorClick: function (evt) {
      if (this.el.sceneEl.is('vr-mode')) return;
      if (evt.target && evt.target.closest && evt.target.closest('#hud, #credits')) return;
      const canvas = this.el.sceneEl.canvas;
      const rect = canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((evt.clientX - rect.left) / rect.width) * 2 - 1,
        -((evt.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, this.el.sceneEl.camera);

      // Don't steal clicks on either cat mesh
      const catNodes = document.querySelectorAll('[sitting-cat]');
      for (let i = 0; i < catNodes.length; i++) {
        const mesh = catNodes[i].getObject3D('mesh');
        if (mesh && raycaster.intersectObject(mesh, true).length) return;
      }

      // Closest interactive object wins
      const jobs = [
        { sel: '#food-bowl', trick: 'eat' },
        { sel: '#food-tray', trick: 'eat' },
        { sel: '#water-bowl', trick: 'drink' },
        { sel: '#catnip-bag', trick: 'catnip' },
        { sel: '#yarn', trick: 'yarn' },
        { sel: '#cat-box', trick: 'box' },
        { sel: '#cat-tree', trick: 'climb' },
        { sel: '#scratch-post-a', trick: 'scratch', spot: SPOTS.postA },
        { sel: '#scratch-post-b', trick: 'scratch', spot: SPOTS.postB },
        { sel: '#goldfish-bowl', trick: 'fishwatch' },
        { sel: '#fish-table', trick: 'fishwatch' },
        { sel: '#play-rug', trick: 'carpetpaw' },
        { sel: '#sofa-cushions', trick: 'cushionnap' },
        { sel: '#house-mouse', trick: 'chase' },
        { sel: '#mouse-hole', trick: 'chase' },
        { sel: '#window-left', trick: 'birdwatch' },
        { sel: '#window-right', trick: 'sunloaf' }
      ];
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i];
        const el = document.querySelector(job.sel);
        if (!el || !el.object3D) continue;
        const hits = raycaster.intersectObject(el.object3D, true);
        if (hits.length && hits[0].distance < bestDist) {
          bestDist = hits[0].distance;
          best = { job: job, point: hits[0].point };
        }
      }
      if (best) {
        const spot = best.job.spot || null;
        const aim = spot ? spot.clone() : best.point.clone();
        aim.y = 0;
        this.sendCatJob(best.job.trick, aim, spot);
        return;
      }

      // Wand is H / button only
      const wand = document.querySelector('#wand-toy');
      if (wand && wand.object3D && raycaster.intersectObject(wand.object3D, true).length) return;
      const tv = document.querySelector('#news-tv');
      if (tv && tv.object3D && raycaster.intersectObject(tv.object3D, true).length) return;

      const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(floor, hit)) return;
      hit.x = THREE.MathUtils.clamp(hit.x, -3.4, 3.4);
      hit.z = THREE.MathUtils.clamp(hit.z, -3.2, 3.1);
      hit.y = 0;
      this.sendCatJob('walk', hit, null);
    },

    goTo: function (target) {
      this.walkTarget.copy(target);
      this.walkTarget.y = 0;
      this.showMarker(this.walkTarget);
      this.petting = false;
      this.userWalk = true;
      this.trick = '';
      this.gait = 'trot';
      if (this.pos.y > 0.3) {
        this.jumpFrom.copy(this.pos);
        this.jumpLand.set(this.pos.x * 0.7, 0, this.pos.z * 0.7);
        this.setState('jumpdown');
        return;
      }
      if (this.state === 'sit' || this.state === 'jump' || this.state === 'eyejump') {
        const dir = TMP_V1.copy(this.walkTarget).sub(this.pos);
        dir.y = 0;
        if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1);
        dir.normalize();
        this.jumpFrom.copy(this.pos);
        this.jumpLand.copy(this.pos).addScaledVector(dir, 0.5);
        this.jumpLand.y = 0;
        this.jumpLand.x = THREE.MathUtils.clamp(this.jumpLand.x, -3.4, 3.4);
        this.jumpLand.z = THREE.MathUtils.clamp(this.jumpLand.z, -3.2, 3.1);
        this.setState('jumpdown');
      } else if (this.state !== 'jumpdown') {
        this.setState('walkto');
      }
    },

    showMarker: function (point) {
      if (!this.clickMarker) {
        const ring = document.createElement('a-ring');
        ring.setAttribute('radius-inner', 0.04);
        ring.setAttribute('radius-outer', 0.08);
        ring.setAttribute('rotation', '-90 0 0');
        ring.setAttribute('material', 'color: #f4d27a; opacity: 0.85; transparent: true; shader: flat');
        this.el.sceneEl.appendChild(ring);
        this.clickMarker = ring;
      }
      this.clickMarker.setAttribute('position', point.x + ' 0.01 ' + point.z);
    },

    burstHeart: function () {
      for (let i = 0; i < this.hearts.length; i++) {
        if (this.hearts[i].age > 0.9) {
          this.hearts[i].age = 0;
          this.hearts[i].x = (Math.random() - 0.5) * 0.12;
          this.hearts[i].y = 0.22;
          return;
        }
      }
    },

    tick: function (time, delta) {
      const dt = Math.min(delta / 1000, 0.05);
      const t = time / 1000;
      this.stateTime += dt;
      this.maybeChaseMouse(dt);
      this.maybeJoinWand(dt);
      this.detectWave(dt);
      this.tickTemper(dt);
      this.maybeGoSit(dt);
      this.updateState(dt, t);
      this.poseBody(t);
      this.animateLife(dt, t);
      this.updateNameIntro(dt);
      this.updateHud();
    },

    updateState: function (dt, t) {
      if (this.soakPets(dt) && (this.state === 'wander' || this.state === 'approach' || this.state === 'idle' || this.state === 'walkto')) {
        this.gait = 'walk';
      } else if (this.state === 'wander') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = 'walk';
        this.walkSpeed = 0.55 * ((this.traits && this.traits.walkMul) || 1);
        this.walkPhase += dt * 6.2;
        const x = Math.sin(t * 0.55 + this.wanderPhase) * 0.95 + this.wanderBiasX;
        const z = -1.2 + Math.cos(t * 0.28 + this.wanderPhase * 0.5) * 0.35 + (this.isTuxedo ? -0.25 : 0);
        this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z);
        this.pos.set(x, 0, z);
        this.nudgeOffBuddy(0.72);
        if (this.stateTime > (this.leftLap ? 2.2 : 4.5)) this.pickTrick(false);
      } else if (this.state === 'approach') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = 'trot';
        this.walkSpeed = 1.15;
        this.walkPhase += dt * 9;
        this.stepToward(TMP_V1.set(this.lapPos.x, 0, this.lapPos.z), 1.15, dt, function () {
          this.jumpFrom.copy(this.pos);
          this.setState('jump');
        }.bind(this));
      } else if (this.state === 'jump') {
        const u = Math.min(1, this.stateTime / 0.7);
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, u * 0.35, 8, dt);
        this.pos.lerpVectors(this.jumpFrom, this.lapPos, u);
        this.pos.y = THREE.MathUtils.lerp(this.jumpFrom.y, this.lapPos.y, u) + Math.sin(u * Math.PI) * 0.42;
        this.yaw = THREE.MathUtils.damp(this.yaw, 0, 8, dt);
        this.walkPhase += dt * 4;
        if (u >= 1) {
          this.leftLap = false;
          this.calledToLap = false;
          this.awayTime = 0;
          this.setState('sit');
        }
      } else if (this.state === 'jumpdown') {
        const u = Math.min(1, this.stateTime / 0.55);
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 8, dt);
        this.pos.lerpVectors(this.jumpFrom, this.jumpLand, u);
        this.pos.y = THREE.MathUtils.lerp(this.jumpFrom.y, 0, u) + Math.sin(u * Math.PI) * 0.28;
        this.yaw = Math.atan2(this.walkTarget.x - this.pos.x, this.walkTarget.z - this.pos.z);
        if (u >= 1) {
          if (this.calledToLap) this.setState('approach');
          else if (this.trick === 'chase' || this.trick === 'flee' || this.trick === 'chasebuddy' || this.trick === 'wrestle' || this.trick === 'batbuddy' || this.trick === 'groombuddy' || this.trick === 'starebuddy' || this.trick === 'fight') this.setState('trick');
          else this.setState('walkto');
        }
      } else if (this.state === 'walkto') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = this.userWalk ? 'trot' : 'walk';
        this.walkSpeed = this.userWalk ? 1.15 : 0.8;
        this.walkPhase += dt * (this.userWalk ? 9.5 : 7);
        this.stepToward(this.walkTarget, this.walkSpeed, dt, function () {
          if (this.userWalk) this.meow.play();
          this.userWalk = false;
          this.setState('idle');
        }.bind(this));
      } else if (this.state === 'idle') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.2, 3, dt);
        this.pos.y = 0;
        if (this.stateTime > 0.55) this.pickTrick(false);
      } else if (this.state === 'trick') {
        this.runTrick(dt, t);
      } else {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 1, 5, dt);
        this.pos.lerp(this.lapPos, 1 - Math.exp(-8 * dt));
        this.yaw = THREE.MathUtils.damp(this.yaw, 0, 6, dt);
        if (!this.petting && this.stateTime > 22) {
          if (Math.random() < 0.62) this.pickTrick(true);
          else { this.occupySpot(SPOTS.rug, TMP_V1); this.leaveLap(TMP_V1); }
        }
      }

      this.groundIfNeeded();
      this.separateFromBuddy();
      this.el.object3D.position.copy(this.pos);
      this.el.object3D.rotation.set(0, this.yaw, 0);
    },

    separateFromBuddy: function () {
      const buddy = this.getBuddy();
      if (!buddy || !buddy.pos) return;
      // Lap sits keep their seat; don't shove the floor cat out from under the lap XZ
      const meOnLap = this.state === 'sit' && this.pos.y > 0.35;
      const buddyOnLap = buddy.state === 'sit' && buddy.pos.y > 0.35;
      if (meOnLap || buddyOnLap) return;

      const closePlay = this.trick === 'wrestle' || this.trick === 'groombuddy' || this.trick === 'batbuddy'
        || this.trick === 'fight' || buddy.trick === 'wrestle' || buddy.trick === 'groombuddy'
        || buddy.trick === 'batbuddy' || buddy.trick === 'fight';
      // Room enough that chubby Oreo + Mist never read as one stacked cat
      const minDist = closePlay ? 0.32 : ((this.isTuxedo || buddy.isTuxedo) ? 0.72 : 0.62);
      this.nudgeOffBuddy(minDist);
    },

    // Push this cat away from buddy on XZ until at least minDist apart
    nudgeOffBuddy: function (minDist) {
      const buddy = this.getBuddy();
      if (!buddy || !buddy.pos) return false;
      TMP_V1.set(this.pos.x - buddy.pos.x, 0, this.pos.z - buddy.pos.z);
      let dist = TMP_V1.length();
      if (dist >= minDist) return false;
      if (dist < 1e-4) {
        // Stable opposite directions so they don't fight the same vector
        TMP_V1.set(this.data.primary ? 1 : -1, 0, this.data.primary ? 0.4 : -0.4);
        dist = TMP_V1.length();
      }
      TMP_V1.multiplyScalar(1 / dist);
      const push = minDist - dist;
      this.pos.x += TMP_V1.x * push;
      this.pos.z += TMP_V1.z * push;
      this.pos.x = THREE.MathUtils.clamp(this.pos.x, -3.4, 3.4);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z, -3.2, 3.05);
      if (this.pos.y < 0.25) this.pos.y = 0;
      return true;
    },

    // Shared toys/bowls: each cat gets a side offset so they don't stand in the same pixel
    occupySpot: function (base, out) {
      out.copy(base);
      const side = this.data.primary ? -1 : 1;
      out.x += side * 0.48;
      out.z += side * 0.22;
      const buddy = this.getBuddy();
      if (buddy && buddy.pos && buddy.pos.y < 0.35) {
        const dx = out.x - buddy.pos.x;
        const dz = out.z - buddy.pos.z;
        if (dx * dx + dz * dz < 0.4 * 0.4) {
          out.x += side * 0.45;
          out.z += side * 0.2;
        }
      }
      out.x = THREE.MathUtils.clamp(out.x, -3.4, 3.4);
      out.z = THREE.MathUtils.clamp(out.z, -3.2, 3.05);
      return out;
    },

    groundIfNeeded: function () {
      const aerial = this.state === 'jump' || this.state === 'jumpdown' || this.state === 'eyejump'
        || (this.state === 'trick' && (this.trick === 'climb' || this.trick === 'cushionnap' || (this.trick === 'wand' && this._wandPhase === 'leap') || this.trick === 'pounce' || this._climbHop));
      if (aerial) return;
      if (this.state === 'sit') {
        // Real lap sit stays up; fake/stranded sits get planted
        if (this.pos.distanceTo(this.lapPos) > 0.55) {
          this.pos.y = 0;
          if (this.stateTime > 0.2) this.setState('idle');
        }
        return;
      }
      // Always plant when not intentionally airborne (old <0.45 left Oreo floating at cushion/lap height)
      this.pos.y = 0;
    },

    stepToward: function (target, speed, dt, done) {
      // Aim at target, but never into the buddy's personal bubble
      TMP_V3.copy(target);
      TMP_V3.y = 0;
      const buddy = this.getBuddy();
      if (buddy && buddy.pos && buddy.pos.y < 0.35) {
        const bdx = TMP_V3.x - buddy.pos.x;
        const bdz = TMP_V3.z - buddy.pos.z;
        if (bdx * bdx + bdz * bdz < 0.55 * 0.55) {
          const side = this.data.primary ? -1 : 1;
          TMP_V3.x = buddy.pos.x + side * 0.65;
          TMP_V3.z = buddy.pos.z + side * 0.2;
        }
      }
      TMP_V2.copy(TMP_V3).sub(this.pos);
      TMP_V2.y = 0;
      const dist = TMP_V2.length();
      if (dist < 0.08) {
        this.pos.x = TMP_V3.x;
        this.pos.z = TMP_V3.z;
        this.pos.y = 0;
        this.nudgeOffBuddy(0.62);
        if (done) done();
        return true;
      }
      TMP_V2.multiplyScalar(Math.min(1, (speed * dt) / dist));
      this.pos.add(TMP_V2);
      this.pos.y = 0;
      this.yaw = Math.atan2(TMP_V3.x - this.pos.x, TMP_V3.z - this.pos.z);
      this.nudgeOffBuddy(0.55);
      return false;
    },

    stepToward3D: function (target, speed, dt, done) {
      // Walk on a surface: move horizontally at target height, hop vertically when needed.
      const dx = target.x - this.pos.x;
      const dz = target.z - this.pos.z;
      const horiz = Math.hypot(dx, dz);
      const dy = target.y - this.pos.y;

      if (this._climbHop) {
        this._hopT += dt;
        const dur = 0.32 + Math.min(0.35, Math.abs(this.jumpLand.y - this.jumpFrom.y) * 0.28);
        const u = Math.min(1, this._hopT / dur);
        this.pos.x = THREE.MathUtils.lerp(this.jumpFrom.x, this.jumpLand.x, u);
        this.pos.z = THREE.MathUtils.lerp(this.jumpFrom.z, this.jumpLand.z, u);
        this.pos.y = THREE.MathUtils.lerp(this.jumpFrom.y, this.jumpLand.y, u) + Math.sin(u * Math.PI) * Math.min(0.16, Math.abs(this.jumpLand.y - this.jumpFrom.y) * 0.4 + 0.04);
        this.yaw = Math.atan2(this.jumpLand.x - this.jumpFrom.x, this.jumpLand.z - this.jumpFrom.z);
        this.walkPhase += dt * 10;
        if (u >= 1) {
          this.pos.copy(this.jumpLand);
          this._climbHop = false;
          if (done) done();
          return true;
        }
        return false;
      }

      if (Math.abs(dy) > 0.1 && horiz < 0.22) {
        this._climbHop = true;
        this._hopT = 0;
        this.jumpFrom.copy(this.pos);
        this.jumpLand.copy(target);
        return false;
      }

      if (horiz < 0.08 && Math.abs(dy) < 0.1) {
        this.pos.copy(target);
        if (done) done();
        return true;
      }

      if (horiz >= 0.08) {
        const step = Math.min(1, (speed * dt) / horiz);
        this.pos.x += dx * step;
        this.pos.z += dz * step;
        this.pos.y = THREE.MathUtils.damp(this.pos.y, target.y, 12, dt);
        this.yaw = Math.atan2(dx, dz);
        this.walkPhase += dt * (8 + speed);
      } else if (Math.abs(dy) > 0.1) {
        this._climbHop = true;
        this._hopT = 0;
        this.jumpFrom.copy(this.pos);
        this.jumpLand.copy(target);
      }
      return false;
    },

    playgroundBusy: function () {
      const busy = ['climb', 'post', 'box', 'yarn', 'scratch', 'wand', 'catnip', 'eat', 'drink', 'chasebuddy', 'wrestle', 'flee', 'batbuddy', 'groombuddy', 'starebuddy', 'fishwatch'];
      return this.state === 'trick' && busy.indexOf(this.trick) !== -1;
    },

    maybeJoinWand: function (dt) {
      const toyEl = document.querySelector('#wand-toy');
      const toy = toyEl && toyEl.components['wand-toy'];
      if (!toy || !toy.held) return;
      if (this.trick === 'wand' && (this.state === 'trick' || this.state === 'jumpdown')) return;
      if (this.petting || this.strokeHold > 0.35) return;
      if (this.calledToLap || this.state === 'sit' || this.state === 'approach' || this.state === 'jump') return;
      if (this.trick === 'wand' && this._wandPhase === 'leap') return;
      this._wandNotice = (this._wandNotice || 0) + dt;
      const Tw = this.traits || this.buildTraits();
      if (this._wandNotice < (2.1 - Tw.huntDrive * 1.2)) return;
      if (Math.random() > 0.35 + Tw.huntDrive * 0.6) { this._wandNotice *= 0.5; return; }
      this._wandNotice = 0;
      // Both cats can hunt the fluff when the wand is out
      this.startNamedTrick('wand');
    },

    buddyChasingMouse: function () {
      const buddy = this.getBuddy();
      return !!(buddy && buddy.trick === 'chase' && (buddy.state === 'trick' || buddy.state === 'jumpdown' || buddy.wantChase));
    },

    canClaimMouse: function () {
      if (this.buddyChasingMouse()) return false;
      const scene = this.el.sceneEl;
      if (scene._mouseHunter && scene._mouseHunter !== this && scene._mouseHunter.trick === 'chase') return false;
      const buddy = this.getBuddy();
      const prey = this.mousePos();
      if (!buddy || !prey) return true;
      const d0 = this.pos.distanceToSquared(prey);
      const d1 = buddy.pos.distanceToSquared(prey);
      // Closer cat gets the hunt; Mist wins ties
      if (Math.abs(d0 - d1) < 0.04) return !!this.data.primary;
      return d0 <= d1;
    },

    onMouseDash: function () {
      if ((this.mouseCool || 0) > 0.5) return;
      if (this.petting || this.strokeHold > 0.35) return;
      if (this.calledToLap || this.state === 'sit' || this.state === 'approach' || this.state === 'jump') return;
      if (this.trick === 'wand' && this.state === 'trick' && this._wandPhase === 'leap') return;
      if (!this.canClaimMouse()) return;
      this.startChase();
    },

    maybeChaseMouse: function (dt) {
      this.mouseCool = Math.max(0, (this.mouseCool || 0) - dt);
      const prey = this.mousePos();
      if (!prey) {
        this.wantChase = false;
        if (this.el.sceneEl._mouseHunter === this) this.el.sceneEl._mouseHunter = null;
        return;
      }
      if (this.trick === 'chase' && (this.state === 'trick' || this.state === 'jumpdown')) return;
      if (this.trick === 'wand' && this.state === 'trick' && this._wandPhase === 'leap') return;
      if (this.petting || this.strokeHold > 0.35) return;
      if (this.calledToLap || this.state === 'sit' || this.state === 'approach') return;
      if (this.state === 'jump' || this.state === 'jumpdown') {
        if (this.wantChase) return;
        return;
      }
      if (this.wantChase) {
        if (!this.canClaimMouse() && this.el.sceneEl._mouseHunter !== this) {
          this.wantChase = false;
          return;
        }
        this.startChase();
        return;
      }
      this.mouseCheck = (this.mouseCheck || 0) + dt;
      const Th = this.traits || this.buildTraits();
      if (this.mouseCheck < (0.85 - Th.huntDrive * 0.4)) return;
      this.mouseCheck = 0;
      if ((this.mouseCool || 0) > 0) return;
      if (this.state === 'trick' && this.trick === 'chase') return;
      if (!this.canClaimMouse()) return;
      // Mist sometimes watches instead of committing; Oreo almost always goes
      if (Math.random() > 0.25 + Th.huntDrive * 0.7) {
        this.mouseCool = 1.2 + Math.random() * 1.5;
        return;
      }
      this.startChase();
    },

    startChase: function () {
      if (this.buddyChasingMouse() && this.el.sceneEl._mouseHunter !== this) return;
      const prey = this.mousePos() || SPOTS.hole;
      this.wantChase = false;
      this.userWalk = false;
      this.petting = false;
      this.trick = 'chase';
      this.el.sceneEl._mouseHunter = this;
      this.mouseCool = 5 + Math.random() * 4;
      if (this.state === 'jump' || this.state === 'jumpdown') {
        this.wantChase = true;
        return;
      }
      if (this.pos.y > 0.3 || this.state === 'sit') {
        this.leaveLap(prey);
        this.trick = 'chase';
        return;
      }
      this.setState('trick');
    },

    leaveLap: function (target) {
      this.walkTarget.copy(target);
      this.walkTarget.y = 0;
      this.userWalk = false;
      this.petting = false;
      this.leftLap = true;
      const dir = TMP_V1.copy(this.walkTarget).sub(this.pos);
      dir.y = 0;
      if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1);
      dir.normalize();
      this.jumpFrom.copy(this.pos);
      this.jumpLand.copy(this.pos).addScaledVector(dir, 0.5);
      this.jumpLand.y = 0;
      this.setState('jumpdown');
    },

    pickTrick: function (onLap) {
      const T = this.traits || this.buildTraits();
      const mood = this.mood || 'sweet';
      const buddy = this.getBuddy();
      const buddyNapping = !!(buddy && (buddy._napping || buddy.trick === 'cushionnap'));

      if (!onLap && buddyNapping && Math.random() < T.socialDrive * 0.7) {
        // Oreo pokes sleeping Mist; Mist may stare or groom a napping Oreo
        const poke = this.weightedPick([
          { w: T.playDrive, items: ['batbuddy', 'chasebuddy', 'wrestle', 'wrestle'] },
          { w: T.stareDrive, items: ['starebuddy', 'stare'] },
          { w: T.groomDrive, items: ['groombuddy', 'groom'] }
        ]);
        this.startNamedTrick(poke, false);
        return;
      }

      // Play together often when both are free on the floor
      if (!onLap && buddy && buddy.pos && buddy.pos.y < 0.35
          && (buddy.state === 'idle' || buddy.state === 'wander' || buddy.state === 'trick')
          && Math.random() < 0.18 + T.socialDrive * 0.28) {
        const duo = this.weightedPick([
          { w: T.playDrive + 0.4, items: ['chasebuddy', 'chasebuddy', 'wrestle', 'batbuddy'] },
          { w: T.groomDrive, items: ['groombuddy', 'starebuddy'] },
          { w: 0.25, items: ['fight'] }
        ]);
        this.startNamedTrick(duo, false);
        return;
      }

      if (!onLap && this.napUrge > 0.78 && Math.random() < T.napDrive * 0.4) {
        this.napUrge = 0.15;
        this.startNamedTrick(this.weightedPick([
          { w: T.napDrive, items: ['cushionnap', 'sleep', 'loaf'] },
          { w: T.watchDrive * 0.4, items: ['sunloaf', 'loaf'] }
        ]), false);
        return;
      }

      if (!onLap && this.playUrge > 0.55 && Math.random() < T.playDrive * 0.7) {
        this.startNamedTrick(this.weightedPick([
          { w: T.playDrive, items: ['zoom', 'pounce', 'yarn', 'carpetpaw', 'box'] },
          { w: T.socialDrive + 0.35, items: ['chasebuddy', 'wrestle', 'batbuddy', 'chasebuddy'] },
          { w: T.climbDrive, items: ['climb', 'post', 'box'] },
          { w: T.huntDrive, items: ['yarn', 'catnip', 'carpetpaw'] }
        ]), false);
        return;
      }

      if (!onLap && Math.random() < 0.04 + T.socialDrive * 0.06) {
        this.startNamedTrick('fight', false);
        return;
      }

      const calm = [
        { w: T.groomDrive, items: ['groom', 'groom', 'slowblink', 'liplick'] },
        { w: T.stareDrive, items: ['stare', 'eyecontact', 'tilt', 'tailflap'] },
        { w: T.watchDrive, items: ['fishwatch', 'fishwatch', 'birdwatch', 'sniff'] },
        { w: T.napDrive, items: ['loaf', 'sleep', 'sunloaf', 'belly'] },
        { w: T.foodDrive, items: ['eat', 'drink', 'sniff'] },
        { w: 0.35, items: ['stretch', 'flop', 'roll', 'tummyup'] }
      ];
      const lively = [
        { w: T.playDrive, items: ['zoom', 'pounce', 'yarn', 'carpetpaw', 'box'] },
        { w: T.climbDrive, items: ['climb', 'climb', 'post', 'scratch', 'box'] },
        { w: T.socialDrive, items: ['chasebuddy', 'wrestle', 'batbuddy', 'starebuddy', 'groombuddy'] },
        { w: T.huntDrive, items: ['yarn', 'pounce', 'carpetpaw', 'catnip'] }
      ];
      const lapCalm = [
        { w: T.groomDrive, items: ['knead', 'knead', 'groom', 'slowblink', 'headbutt'] },
        { w: T.stareDrive, items: ['eyecontact', 'tilt', 'tailflap'] },
        { w: T.napDrive, items: ['sleep', 'loaf', 'belly'] },
        { w: 0.4, items: ['stretch', 'tummyup'] }
      ];
      const lapLively = [
        { w: T.playDrive, items: ['tummyup', 'roll', 'belly', 'zoom'] },
        { w: T.climbDrive * 0.5, items: ['stretch', 'tailflap'] },
        { w: T.stareDrive, items: ['stare', 'tilt'] }
      ];

      let bags = onLap ? lapCalm.slice() : calm.slice();
      if (mood === 'chaos') bags = bags.concat(lively).concat(onLap ? lapLively : lively);
      else if (mood === 'spicy') {
        bags = bags.concat([
          { w: T.stareDrive * 1.4, items: ['stare', 'tailflap', 'tilt'] },
          { w: T.climbDrive, items: ['post', 'scratch', 'climb'] },
          { w: T.playDrive * 0.7, items: ['zoom', 'yarn'] }
        ]);
        if (onLap) bags = bags.concat(lapLively);
      } else {
        bags = bags.concat([
          { w: T.groomDrive * 1.2, items: ['groom', 'slowblink', 'eyecontact', 'knead'] },
          { w: T.watchDrive, items: ['fishwatch', 'birdwatch'] }
        ]);
      }

      // Playground pull — Mist prefers lookout posts; Oreo prefers yarn/box chaos
      if (!onLap && Math.random() < 0.28 + T.climbDrive * 0.25 + T.playDrive * 0.15) {
        const park = this.weightedPick([
          { w: T.climbDrive, items: ['climb', 'climb', 'post', 'post', 'scratch'] },
          { w: T.playDrive, items: ['box', 'yarn', 'yarn', 'carpetpaw'] },
          { w: T.watchDrive, items: ['post', 'birdwatch'] }
        ]);
        this.startNamedTrick(park, false);
        return;
      }

      if (onLap && Math.random() < 0.12 + T.playDrive * 0.12) {
        this.startNamedTrick(this.weightedPick(lapLively.concat(lapCalm)), true);
        return;
      }

      this.startNamedTrick(this.weightedPick(bags), onLap);
    },

    getBuddy: function () {
      const nodes = document.querySelectorAll('[sitting-cat]');
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i] !== this.el) {
          const c = nodes[i].components['sitting-cat'];
          if (c) return c;
        }
      }
      return null;
    },

    joinBuddyPlay: function (kind, lead) {
      if (this.state === 'jump' || this.state === 'approach' || this.state === 'eyejump') return false;
      if (this.state === 'sit' || this.pos.y > 0.3) {
        const away = TMP_V1.copy(this.pos);
        away.y = 0;
        away.x += (Math.random() - 0.5) * 0.4;
        this.leaveLap(away);
      }
      this._buddy = lead;
      this._playRole = 'react';
      if (kind === 'chasebuddy') this.trick = 'flee';
      else this.trick = kind;
      this.userWalk = false;
      this.calledToLap = false;
      this.setState('trick');
      return true;
    },

    startNamedTrick: function (name, onLap) {
      if (onLap == null) onLap = this.state === 'sit';
      this.trick = name;
      this.zoomNext = 0;
      this.climbIndex = 0;
      this._climbLook = false;
      this.nipPhase = 0;
      if (this.trick === 'box') this.occupySpot(SPOTS.box, this.trickTarget);
      else if (this.trick === 'sunloaf') this.occupySpot(SPOTS.sun, this.trickTarget);
      else if (this.trick === 'yarn' || this.trick === 'pounce') this.occupySpot(SPOTS.yarn, this.trickTarget);
      else if (this.trick === 'birdwatch') this.trickTarget.set(-1.65, 0, -2.55);
      else if (this.trick === 'zoom') this.randomFloor(this.trickTarget);
      else if (this.trick === 'climb') this.trickTarget.copy(SPOTS.climb);
      else if (this.trick === 'post' || this.trick === 'scratch') this.occupySpot(Math.random() < 0.5 ? SPOTS.postA : SPOTS.postB, this.trickTarget);
      else if (this.trick === 'eyecontact') this.trickTarget.set(0, 0, -0.55);
      else if (this.trick === 'eat') this.occupySpot(SPOTS.food, this.trickTarget);
      else if (this.trick === 'drink') this.occupySpot(SPOTS.water, this.trickTarget);
      else if (this.trick === 'catnip') {
        this.occupySpot(SPOTS.nip, this.trickTarget);
        this.nipPhase = 0;
        const bag = document.querySelector('#catnip-bag');
        const nip = bag && bag.components['catnip-bag'];
        if (nip && nip.resetBag) nip.resetBag();
      } else if (this.trick === 'fishwatch') this.occupySpot(SPOTS.fish, this.trickTarget);
      else if (this.trick === 'carpetpaw' || this.trick === 'tummyup' || this.trick === 'tailflap') this.occupySpot(SPOTS.rug, this.trickTarget);
      else if (this.trick === 'cushionnap' || (this.trick === 'sleep' && !onLap)) {
        let idx = Math.floor(Math.random() * CUSHION_SPOTS.length);
        const other = this.getBuddy();
        if (other && (other._napping || other.trick === 'cushionnap')) {
          const d0 = CUSHION_SPOTS[0].distanceTo(other.pos);
          const d1 = CUSHION_SPOTS[1].distanceTo(other.pos);
          idx = d0 < d1 ? 1 : 0;
        }
        this.trickTarget.copy(CUSHION_SPOTS[idx]);
        this._napping = true;
      } else if (this.trick === 'wand') {
        this.trickTarget.set(0.05, 0, -0.95);
        this._wandPhase = 'chase';
        this._wandTimer = 0;
        this._wandGrab = 0;
        this._wandDidGrab = false;
      }
      if (this.trick === 'pounce') this.jumpFrom.copy(this.pos);
      const duo = ['chasebuddy', 'wrestle', 'groombuddy', 'starebuddy', 'batbuddy', 'fight'];
      if (duo.indexOf(this.trick) !== -1) {
        const buddy = this.getBuddy();
        this._buddy = buddy;
        this._playRole = 'lead';
        if (buddy) buddy.joinBuddyPlay(this.trick, this);
        else {
          this.trick = this.isClown ? 'zoom' : 'stare';
        }
      }
      const leave = ['box', 'sunloaf', 'yarn', 'zoom', 'pounce', 'birdwatch', 'climb', 'post', 'scratch', 'chase', 'eat', 'drink', 'catnip', 'wand', 'fishwatch', 'carpetpaw', 'chasebuddy', 'wrestle', 'batbuddy', 'cushionnap', 'fight'];
      if (onLap && leave.indexOf(this.trick) !== -1) {
        this.leaveLap(this.trickTarget);
        return;
      }
      this.setState('trick');
    },

    randomFloor: function (out) {
      const buddy = this.getBuddy();
      for (let i = 0; i < 8; i++) {
        out.set((Math.random() - 0.5) * 3.2, 0, -0.6 - Math.random() * 2.2);
        if (!buddy || !buddy.pos) return;
        const dx = out.x - buddy.pos.x;
        const dz = out.z - buddy.pos.z;
        if (dx * dx + dz * dz > 0.75 * 0.75) return;
      }
      // Last resort: park beside buddy instead of on top
      const side = this.data.primary ? -1 : 1;
      out.set(buddy.pos.x + side * 0.8, 0, buddy.pos.z + side * 0.35);
    },

    mousePos: function () {
      const el = document.querySelector('[house-mouse]');
      const mouse = el && el.components['house-mouse'];
      return mouse && mouse.state !== 'hide' ? mouse.getPos() : null;
    },

    runTrick: function (dt, t) {
      const name = this.trick;
      if (name === 'climb') {
        this.runClimb(dt);
        return;
      }
      if (name === 'chase') {
        this.runChase(dt);
        return;
      }
      if (name === 'eyecontact') {
        this.runEyeContact(dt, t);
        return;
      }
      if (name === 'wand') {
        this.runWand(dt, t);
        return;
      }
      if (name === 'catnip') {
        this.runCatnip(dt);
        return;
      }
      if (name === 'fishwatch') {
        this.runFishWatch(dt, t);
        return;
      }
      if (name === 'carpetpaw' || name === 'tummyup' || name === 'tailflap') {
        this.runCarpetManner(dt, t, name);
        return;
      }
      if (name === 'cushionnap') {
        this.runCushionNap(dt, t);
        return;
      }
      if (name === 'chasebuddy' || name === 'flee' || name === 'wrestle' || name === 'groombuddy' || name === 'starebuddy' || name === 'batbuddy' || name === 'fight') {
        this.runBuddyPlay(dt, t, name);
        return;
      }
      const moving = name === 'zoom' || name === 'box' || name === 'sunloaf' || name === 'yarn' || name === 'birdwatch' || name === 'post' || name === 'scratch' || name === 'eat' || name === 'drink';
      const arrived = this.pos.distanceTo(this.trickTarget) < 0.12;
      if (name === 'zoom') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 8, dt);
        this.gait = 'trot';
        this.walkSpeed = 2.15;
        this.walkPhase += dt * 14;
        if (arrived || this.stateTime > this.zoomNext) {
          this.randomFloor(this.trickTarget);
          this.zoomNext = this.stateTime + 0.5 + Math.random() * 0.35;
        }
        this.stepToward(this.trickTarget, this.walkSpeed, dt);
        if (this.stateTime > 3.4) this.finishTrick();
        return;
      }
      if (moving && !arrived) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = 'walk';
        this.walkSpeed = 0.85;
        this.walkPhase += dt * 7.2;
        this.stepToward(this.trickTarget, this.walkSpeed, dt);
        return;
      }

      if (name === 'pounce') {
        if (this.stateTime < 0.45) {
          this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.15, 8, dt);
        } else if (this.stateTime < 0.85) {
          const u = Math.min(1, (this.stateTime - 0.45) / 0.4);
          this.pos.lerpVectors(this.jumpFrom, this.trickTarget, u);
          this.pos.y = Math.sin(u * Math.PI) * 0.28;
          this.yaw = Math.atan2(this.trickTarget.x - this.jumpFrom.x, this.trickTarget.z - this.jumpFrom.z);
        } else {
          this.pos.y = 0;
          if (this.stateTime > 1.6) this.finishTrick();
        }
        return;
      }

      const sitish = name === 'loaf' || name === 'groom' || name === 'sleep' || name === 'stare' || name === 'birdwatch' || name === 'scratch' || name === 'box' || name === 'sunloaf' || name === 'knead' || name === 'headbutt' || name === 'post' || name === 'liplick' || name === 'eat' || name === 'drink' || name === 'slowblink' || name === 'tilt' || name === 'blep' || name === 'sniff';
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, name === 'belly' || name === 'roll' ? 0.35 : (sitish ? 0.92 : 0.2), 5, dt);
      if (name === 'box') this.pos.y = 0.08;
      else if (this.state !== 'sit') this.pos.y = 0;
      if (name === 'liplick' && this.stateTime > 0.4 && this.stateTime < 1.6) this.lick = 1;
      if (name === 'blep') this.lick = 0.7;
      if ((name === 'eat' || name === 'drink') && arrived) {
        this.lick = 0.8;
        const bowlEl = document.querySelector(name === 'eat' ? '#food-bowl' : '#water-bowl');
        const bowl = bowlEl && bowlEl.components['cat-bowl'];
        if (bowl) bowl.nibble(dt);
        if (this.eatSound) this.eatSound.setLevel(name === 'eat');
      } else if (this.eatSound && name !== 'eat') {
        this.eatSound.setLevel(false);
      }
      if (name === 'birdwatch') {
        const bird = this.lookAtBird();
        const tx = bird ? bird.x : -1.85;
        const tz = bird ? bird.z : -6.2;
        this.yaw = THREE.MathUtils.damp(this.yaw, Math.atan2(tx - this.pos.x, tz - this.pos.z), 4, dt);
      }
      if (name === 'stare') this.yaw = THREE.MathUtils.damp(this.yaw, this.yaw + Math.sin(t * 0.2) * 0.002, 2, dt);

      const hold = name === 'sleep' || name === 'sunloaf' || name === 'belly' ? 6.5 : name === 'eat' || name === 'drink' ? 4.5 : name === 'box' || name === 'birdwatch' ? 5.8 : name === 'post' || name === 'scratch' ? 4.6 : name === 'climb' ? 0 : name === 'stare' ? 4.2 : 3.2;
      if (this.stateTime > hold) this.finishTrick();
    },

    runClimb: function (dt) {
      this.gait = 'walk';
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, this._climbLook ? 0.7 : 0.05, 6, dt);
      if (this.climbIndex === 0) {
        // Walk on the floor to the tree base, then hop onto the first pad
        TMP_V1.set(-3.4, 0, -2.55);
        this.walkPhase += dt * 7;
        if (this.stepToward(TMP_V1, 0.95, dt)) {
          this.climbIndex = 1;
          this._climbHop = false;
          this.stateTime = 0;
        }
        return;
      }
      if (this.climbIndex >= 1 && this.climbIndex <= CLIMB_PATH.length) {
        const dest = CLIMB_PATH[this.climbIndex - 1];
        const lookout = dest.z < -2.95 && Math.abs(dest.x) < 0.25 && dest.y > 2.4;
        if (lookout && this.pos.distanceTo(dest) < 0.12 && !this._climbLook) {
          this._climbLook = true;
          this._climbLookT = 0;
        }
        if (this._climbLook) {
          this._climbLookT += dt;
          this.yaw = THREE.MathUtils.damp(this.yaw, Math.PI, 4, dt);
          if (this._climbLookT > 1.8) {
            this._climbLook = false;
            this.climbIndex += 1;
          }
          return;
        }
        if (this.stepToward3D(dest, dest.y > 2.4 ? 0.7 : 0.8, dt)) {
          this.climbIndex += 1;
          if (this.climbIndex > CLIMB_PATH.length) {
            this.jumpFrom.copy(this.pos);
            this.jumpLand.set(THREE.MathUtils.clamp(this.pos.x * 0.7, -3.2, 3.2), 0, THREE.MathUtils.clamp(this.pos.z * 0.5, -3.0, 2.5));
            this.climbIndex = 99;
            this._climbHop = false;
            this.stateTime = 0;
          }
        }
        return;
      }
      // Hop down to the floor
      this._climbHop = false;
      const u = Math.min(1, this.stateTime / 0.6);
      this.pos.x = THREE.MathUtils.lerp(this.jumpFrom.x, this.jumpLand.x, u);
      this.pos.z = THREE.MathUtils.lerp(this.jumpFrom.z, this.jumpLand.z, u);
      this.pos.y = THREE.MathUtils.lerp(this.jumpFrom.y, 0, u) + Math.sin(u * Math.PI) * 0.28;
      this.walkPhase += dt * 6;
      if (u >= 1) {
        this.pos.y = 0;
        this.finishTrick();
      }
    },

    runChase: function (dt) {
      const prey = this.mousePos();
      this.gait = 'trot';
      this.walkSpeed = 2.8;
      this.walkPhase += dt * 16;
      if (!prey) {
        this._pounceMouse = false;
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.2, 6, dt);
        this.pos.y = 0;
        this.finishTrick();
        return;
      }
      const dist = this.pos.distanceTo(prey);
      if (!this._pounceMouse && dist < 0.4 && this.pos.y < 0.08) {
        this.jumpFrom.copy(this.pos);
        this.trickTarget.copy(prey);
        this.trickTarget.y = 0;
        this.pounceTime = 0;
        this._pounceMouse = true;
      }
      if (this._pounceMouse) {
        this.pounceTime += dt;
        this.trickTarget.lerp(prey, 0.35);
        this.trickTarget.y = 0;
        const u = Math.min(1, this.pounceTime / 0.4);
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.1, 8, dt);
        this.pos.lerpVectors(this.jumpFrom, this.trickTarget, u);
        this.pos.y = Math.sin(u * Math.PI) * 0.24;
        this.yaw = Math.atan2(this.trickTarget.x - this.jumpFrom.x, this.trickTarget.z - this.jumpFrom.z);
        if (u >= 1) {
          this._pounceMouse = false;
          this.pos.y = 0;
        }
        return;
      }
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 8, dt);
      this.stepToward(prey, 2.8, dt);
    },

    wandPoint: function () {
      const el = document.querySelector('#wand-toy');
      const toy = el && el.components['wand-toy'];
      return toy ? toy.fluffPos : null;
    },

    runWand: function (dt, t) {
      const fluff = this.wandPoint() || this.trickTarget;
      const toyEl = document.querySelector('#wand-toy');
      const toy = toyEl && toyEl.components['wand-toy'];
      const playing = !!(toy && toy.playing);
      if (!this._wandPhase) this._wandPhase = 'chase';
      const dest = TMP_V1.set(fluff.x, 0, fluff.z);
      const dist = Math.hypot(this.pos.x - fluff.x, this.pos.z - fluff.z);
      const lureH = THREE.MathUtils.clamp(fluff.y, 0.05, 1.7);
      this.yaw = THREE.MathUtils.damp(
        this.yaw,
        Math.atan2(fluff.x - this.pos.x, fluff.z - this.pos.z),
        8,
        dt
      );

      if (this._wandPhase === 'chase') {
        this.gait = 'trot';
        this.walkPhase += dt * 13;
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 8, dt);
        this._wandGrab = THREE.MathUtils.damp(this._wandGrab, 0, 10, dt);
        this.pos.y = 0;
        if (dist > 0.3) this.stepToward(dest, 1.8, dt);
        else {
          this._wandPhase = 'stalk';
          this._wandTimer = 0;
          this._wandStalk = 0.22 + Math.random() * 0.32;
        }
      } else if (this._wandPhase === 'stalk') {
        this.gait = 'walk';
        this.walkPhase += dt * 5;
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.18, 8, dt);
        this._wandGrab = THREE.MathUtils.damp(this._wandGrab, 0.15, 8, dt);
        this.pos.y = 0;
        if (dist > 0.46) this._wandPhase = 'chase';
        else {
          if (dist > 0.14) this.stepToward(dest, 1.05, dt);
          this._wandTimer += dt;
          if (this._wandTimer > this._wandStalk) {
            this._wandPhase = 'leap';
            this._wandTimer = 0;
            this.jumpFrom.set(this.pos.x, 0, this.pos.z);
            this.trickTarget.set(fluff.x, 0, fluff.z);
            this._wandLeapH = THREE.MathUtils.clamp(lureH * 0.95 + 0.08, 0.24, 1.08);
            this._wandLeapDur = 0.4 + Math.min(0.2, lureH * 0.14);
            this._wandDidGrab = false;
          }
        }
      } else if (this._wandPhase === 'leap') {
        this._wandTimer += dt;
        const u = Math.min(1, this._wandTimer / this._wandLeapDur);
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.06, 10, dt);
        this.trickTarget.x += (fluff.x - this.trickTarget.x) * 0.45;
        this.trickTarget.z += (fluff.z - this.trickTarget.z) * 0.45;
        this.pos.lerpVectors(this.jumpFrom, this.trickTarget, u);
        this.pos.y = Math.sin(u * Math.PI) * this._wandLeapH;
        this.yaw = Math.atan2(fluff.x - this.pos.x, fluff.z - this.pos.z);
        this._wandGrab = Math.sin(u * Math.PI);
        if (!this._wandDidGrab && u > 0.32 && u < 0.78 && toy && toy.tug) {
          const reachX = this.pos.x + Math.sin(this.yaw) * 0.15;
          const reachY = this.pos.y + 0.2 + this._wandGrab * 0.16;
          const reachZ = this.pos.z + Math.cos(this.yaw) * 0.15;
          const d = Math.hypot(reachX - fluff.x, reachY - fluff.y, reachZ - fluff.z);
          if (d < 0.3) {
            toy.tug(d < 0.16);
            this._wandDidGrab = true;
          }
        }
        if (u >= 1) {
          this.pos.y = 0;
          this._wandPhase = 'land';
          this._wandTimer = 0;
        }
      } else {
        this.pos.y = 0;
        this._wandGrab = THREE.MathUtils.damp(this._wandGrab, 0, 12, dt);
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.22, 8, dt);
        this._wandTimer += dt;
        if (this._wandTimer > 0.16) this._wandPhase = 'chase';
      }

      if (!playing && this._wandPhase !== 'leap') this.finishTrick();
    },

    runCatnip: function (dt) {
      const bagEl = document.querySelector('#catnip-bag');
      const bag = bagEl && bagEl.components['catnip-bag'];
      if (this.nipPhase === 0) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = 'walk';
        this.walkPhase += dt * 8;
        if (this.stepToward(this.trickTarget, 1.15, dt)) {
          this.nipPhase = 1;
          this.stateTime = 0;
        }
        return;
      }
      if (this.nipPhase === 1) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.35, 6, dt);
        this.yaw = Math.atan2(SPOTS.nip.x - this.pos.x, SPOTS.nip.z - this.pos.z);
        this.pawPlay = 1;
        if (this.stateTime > 0.85) {
          if (bag && bag.tipOver) bag.tipOver();
          if (this.meow) this.meow.play();
          this.nipPhase = 2;
          this.stateTime = 0;
          this.pawPlay = 0;
        }
        return;
      }
      if (this.nipPhase === 2) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.75, 5, dt);
        this.lick = 1;
        this.poseMix.belly = THREE.MathUtils.damp(this.poseMix.belly, 0.2, 5, dt);
        // Soft paper rustle — not the loud bowl-knock eat loop
        if (this.nipSound && Math.random() < dt * 3.5) this.nipSound.setLevel(true);
        if (this.stateTime > 2.0) {
          this.nipPhase = 3;
          this.stateTime = 0;
          this.zoomNext = 0.25;
        }
        return;
      }
      if (this.nipPhase === 3) {
        this.gait = 'trot';
        this.walkPhase += dt * 18;
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.02, 8, dt);
        this.poseMix.belly = THREE.MathUtils.damp(this.poseMix.belly, 0, 6, dt);
        if (this.stateTime > this.zoomNext) {
          this.randomFloor(this.trickTarget);
          this.zoomNext = this.stateTime + 0.28 + Math.random() * 0.2;
          if (Math.random() < 0.25 && this.meow) this.meow.play();
        }
        this.stepToward(this.trickTarget, 2.9, dt);
        if (this.stateTime > 4.2) {
          this.nipPhase = 4;
          this.stateTime = 0;
        }
        return;
      }
      if (this.nipPhase === 4) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.25, 5, dt);
        this.poseMix.belly = THREE.MathUtils.damp(this.poseMix.belly, 1, 5, dt);
        this.lookUp = 1;
        this.lick = 0.7;
        if (this.stateTime > 2.6) {
          this.nipPhase = 5;
          this.stateTime = 0;
          this.lookUp = 0;
        }
        return;
      }
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.85, 5, dt);
      this.poseMix.belly = THREE.MathUtils.damp(this.poseMix.belly, 0, 5, dt);
      this.lick = 0.5;
      if (this.stateTime > 1.4) this.finishTrick();
    },

    runFishWatch: function (dt, t) {
      const dest = SPOTS.fish;
      const dist = Math.hypot(this.pos.x - dest.x, this.pos.z - dest.z);
      this.yaw = THREE.MathUtils.damp(this.yaw, Math.atan2(dest.x - this.pos.x, dest.z - this.pos.z), 6, dt);
      if (dist > 0.32) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 7, dt);
        this.gait = 'trot';
        this.walkPhase += dt * 11;
        this.stepToward(dest, 1.35, dt);
        return;
      }
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.55, 5, dt);
      this.lookUp = THREE.MathUtils.damp(this.lookUp, 0.85, 4, dt);
      this.pawPlay = 0.4 + 0.6 * Math.abs(Math.sin(t * 7));
      this.tailFlap = 0.8;
      if (this.stateTime > 2.2 && this.stateTime < 5.5) {
        this.poseMix.crouch = THREE.MathUtils.damp(this.poseMix.crouch, 0.7, 5, dt);
      }
      if (this.stateTime > 7.5) {
        this.lookUp = 0;
        this.pawPlay = 0;
        this.tailFlap = 0;
        this.finishTrick();
      }
    },

    runCarpetManner: function (dt, t, name) {
      const dest = this.trickTarget.lengthSq && this.trickTarget.lengthSq() > 0.01 ? this.trickTarget : SPOTS.rug;
      if (Math.hypot(this.pos.x - dest.x, this.pos.z - dest.z) > 0.28) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = 'walk';
        this.walkPhase += dt * 7;
        this.stepToward(dest, 0.95, dt);
        return;
      }
      if (name === 'carpetpaw') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.2, 5, dt);
        this.poseMix.stretch = THREE.MathUtils.damp(this.poseMix.stretch, 0.85, 5, dt);
        this.pawPlay = 0.7 + 0.3 * Math.sin(t * 9);
        this.tailFlap = 0.4;
        if (this.stateTime > 4.2) {
          this.poseMix.stretch = 0;
          this.pawPlay = 0;
          this.finishTrick();
        }
        return;
      }
      if (name === 'tummyup') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.25, 5, dt);
        this.poseMix.belly = THREE.MathUtils.damp(this.poseMix.belly, 1, 5, dt);
        this.poseMix.roll = THREE.MathUtils.damp(this.poseMix.roll, 0.55, 5, dt);
        this.lookUp = THREE.MathUtils.damp(this.lookUp, 1, 4, dt);
        this.tailFlap = 0.35;
        if (this.stateTime > 5.5) {
          this.lookUp = 0;
          this.finishTrick();
        }
        return;
      }
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.92, 5, dt);
      this.tailFlap = 0.9 + 0.1 * Math.sin(t * 10);
      const cam = this.el.sceneEl.camera;
      if (cam) {
        cam.getWorldPosition(TMP_V1);
        this.yaw = THREE.MathUtils.damp(this.yaw, Math.atan2(TMP_V1.x - this.pos.x, TMP_V1.z - this.pos.z), 3, dt);
      }
      if (this.stateTime > 4.8) {
        this.tailFlap = 0;
        this.finishTrick();
      }
    },


    runEyeContact: function (dt, t) {
      const cam = this.el.sceneEl.camera;
      if (cam) {
        cam.getWorldPosition(TMP_V1);
        this.eyePos.set(TMP_V1.x * 0.15, Math.min(1.02, TMP_V1.y - 0.18), TMP_V1.z - 0.28);
      }
      if (this.climbIndex === 0) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.walkPhase += dt * 8;
        const ready = this.pos.y > 0.35 || this.stepToward(new THREE.Vector3(this.eyePos.x, 0, this.eyePos.z - 0.35), 1.1, dt);
        if (ready) {
          this.jumpFrom.copy(this.pos);
          this.climbIndex = 1;
          this.stateTime = 0;
        }
        return;
      }
      if (this.climbIndex === 1) {
        const u = Math.min(1, this.stateTime / 0.55);
        this.pos.lerpVectors(this.jumpFrom, this.eyePos, u);
        this.pos.y = THREE.MathUtils.lerp(this.jumpFrom.y, this.eyePos.y, u) + Math.sin(u * Math.PI) * 0.2;
        this.yaw = THREE.MathUtils.damp(this.yaw, 0, 8, dt);
        if (u >= 1) {
          this.climbIndex = 2;
          this.stateTime = 0;
        }
        return;
      }
      if (this.climbIndex === 2) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.85, 5, dt);
        this.pos.lerp(this.eyePos, 1 - Math.exp(-8 * dt));
        this.yaw = THREE.MathUtils.damp(this.yaw, 0, 6, dt);
        if (this.stateTime > 0.6 && this.stateTime < 1.3) this.lick = 1;
        if (this.stateTime > 3.4) {
          this.jumpFrom.copy(this.pos);
          this.jumpLand.set(0, 0, -0.7);
          this.climbIndex = 3;
          this.stateTime = 0;
        }
        return;
      }
      const u = Math.min(1, this.stateTime / 0.5);
      this.pos.lerpVectors(this.jumpFrom, this.jumpLand, u);
      this.pos.y = THREE.MathUtils.lerp(this.jumpFrom.y, 0, u) + Math.sin(u * Math.PI) * 0.22;
      if (u >= 1) {
        this.leftLap = true;
        this.finishTrick();
      }
    },

    runBuddyPlay: function (dt, t, name) {
      const buddy = this._buddy || this.getBuddy();
      if (!buddy || !buddy.pos) {
        this.finishTrick();
        return;
      }
      const other = buddy.pos;
      const dist = this.pos.distanceTo(other);
      const toward = TMP_V1.copy(other).sub(this.pos);
      toward.y = 0;
      if (toward.lengthSq() < 1e-6) toward.set(1, 0, 0);
      toward.normalize();

      if (name === 'flee') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 8, dt);
        this.gait = 'trot';
        this.walkSpeed = 1.7;
        this.walkPhase += dt * 12;
        TMP_V2.copy(this.pos).addScaledVector(toward, -0.9);
        TMP_V2.x = THREE.MathUtils.clamp(TMP_V2.x + Math.sin(t * 4) * 0.2, -3.2, 3.2);
        TMP_V2.z = THREE.MathUtils.clamp(TMP_V2.z, -3.1, 2.8);
        TMP_V2.y = 0;
        this.stepToward(TMP_V2, this.walkSpeed, dt);
        if (this.stateTime > 3.2 || dist > 1.8) this.finishTrick();
        return;
      }

      if (name === 'chasebuddy') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 8, dt);
        this.gait = 'trot';
        this.walkSpeed = 1.55;
        this.walkPhase += dt * 11;
        TMP_V2.copy(other).addScaledVector(toward, -0.35);
        TMP_V2.y = 0;
        this.stepToward(TMP_V2, this.walkSpeed, dt);
        if (dist < 0.38) {
          this.trick = 'wrestle';
          buddy.trick = 'wrestle';
          buddy._buddy = this;
          buddy._playRole = 'react';
          buddy.setState('trick');
          this.stateTime = 0;
        } else if (this.stateTime > 4.2) this.finishTrick();
        return;
      }

      if (name === 'fight') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.2, 6, dt);
        this.gait = 'trot';
        this.walkPhase += dt * 12;
        this.poseMix.crouch = THREE.MathUtils.damp(this.poseMix.crouch || 0, 0.55, 6, dt);
        this.pawPlay = 0.85 + Math.sin(t * 18) * 0.2;
        this.tailFlap = 0.95;
        this.yaw = Math.atan2(other.x - this.pos.x, other.z - this.pos.z);
        if (dist > 0.28) this.stepToward(other, 1.35, dt);
        else {
          TMP_V2.copy(other).addScaledVector(toward, -0.08);
          TMP_V2.y = 0;
          this.stepToward(TMP_V2, 0.4, dt);
          if (!this._growled && this.stateTime > 0.25) {
            this._growled = true;
            if (this.growl) this.growl.play();
            if (buddy.growl) buddy.growl.play();
          }
        }
        if (this.stateTime > 2.8) {
          this.poseMix.crouch = 0;
          this.pawPlay = 0;
          this.tailFlap = 0;
          this._growled = false;
          this.finishTrick();
        }
        return;
      }

      if (name === 'wrestle') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.15, 6, dt);
        this.poseMix.roll = THREE.MathUtils.damp(this.poseMix.roll, 0.7, 5, dt);
        this.poseMix.flop = THREE.MathUtils.damp(this.poseMix.flop, 0.45, 5, dt);
        this.pawPlay = 0.6 + Math.sin(t * 14) * 0.35;
        this.gait = 'walk';
        this.walkPhase += dt * 8;
        TMP_V2.copy(other).addScaledVector(toward, -0.12);
        TMP_V2.y = 0;
        this.stepToward(TMP_V2, 0.55, dt);
        this.yaw = Math.atan2(other.x - this.pos.x, other.z - this.pos.z);
        if (this.stateTime > 2.4) {
          this.poseMix.roll = 0;
          this.poseMix.flop = 0;
          this.finishTrick();
        }
        return;
      }

      if (name === 'starebuddy') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.92, 5, dt);
        this.yaw = Math.atan2(other.x - this.pos.x, other.z - this.pos.z);
        this.tailFlap = 0.4 + Math.sin(t * 3) * 0.2;
        if (dist > 0.55) this.stepToward(other, 0.55, dt);
        if (this.stateTime > 3.5) this.finishTrick();
        return;
      }

      if (name === 'groombuddy') {
        if (dist > 0.38) {
          this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.2, 5, dt);
          this.gait = 'walk';
          this.walkSpeed = 0.7;
          this.walkPhase += dt * 6.5;
          TMP_V2.copy(other).addScaledVector(toward, -0.35);
          TMP_V2.y = 0;
          this.stepToward(TMP_V2, this.walkSpeed, dt);
        } else {
          this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.75, 5, dt);
          this.poseMix.groom = THREE.MathUtils.damp(this.poseMix.groom, 0.85, 5, dt);
          this.lick = 1;
          this.yaw = Math.atan2(other.x - this.pos.x, other.z - this.pos.z);
        }
        if (this.stateTime > 3.8) {
          this.poseMix.groom = 0;
          this.finishTrick();
        }
        return;
      }

      if (name === 'batbuddy') {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.55, 5, dt);
        this.pawPlay = 0.75 + Math.sin(t * 16) * 0.25;
        this.yaw = Math.atan2(other.x - this.pos.x, other.z - this.pos.z);
        if (dist > 0.28) {
          this.gait = 'walk';
          this.walkPhase += dt * 7;
          this.stepToward(other, 0.85, dt);
        }
        if (this.stateTime > 2.8) this.finishTrick();
      }
    },

    runCushionNap: function (dt, t) {
      const dest = this.trickTarget;
      const horiz = Math.hypot(dest.x - this.pos.x, dest.z - this.pos.z);
      if (!this._onCushion) {
        this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0, 6, dt);
        this.gait = 'walk';
        this.walkPhase += dt * 7;
        if (horiz > 0.18 || this.pos.y < 0.15) {
          TMP_V1.set(dest.x, 0, dest.z);
          this.stepToward(TMP_V1, 0.85, dt);
          if (horiz <= 0.18 && this.pos.y < 0.15) {
            this.jumpFrom.copy(this.pos);
            this.jumpLand.copy(dest);
            this.jumpLand.y = dest.y + this.seatLift * 0.3;
            this._climbHop = true;
            this._hopT = 0;
            this._onCushion = 'hop';
          }
          return;
        }
      }
      if (this._onCushion === 'hop' || this._climbHop) {
        if (this.stepToward3D(this.jumpLand || dest, 0.9, dt)) {
          this._onCushion = true;
          this._climbHop = false;
          this.pos.y = dest.y + this.seatLift * 0.3;
        }
        return;
      }
      this.pos.x = THREE.MathUtils.damp(this.pos.x, dest.x, 4, dt);
      this.pos.z = THREE.MathUtils.damp(this.pos.z, dest.z, 4, dt);
      this.pos.y = dest.y + this.seatLift * 0.3;
      this.sitBlend = THREE.MathUtils.damp(this.sitBlend, 0.95, 4, dt);
      this.poseMix.sleep = THREE.MathUtils.damp(this.poseMix.sleep || 0, 1, 3, dt);
      this.poseMix.loaf = THREE.MathUtils.damp(this.poseMix.loaf || 0, 0.65, 3, dt);
      this.tailFlap = 0.35 + Math.sin(t * 2.2) * 0.25;
      this.yaw = THREE.MathUtils.damp(this.yaw, dest.x < 0 ? 0.55 : -0.55, 2, dt);
      this._napping = true;
      if (this.stateTime > 10) {
        this.poseMix.sleep = 0;
        this.poseMix.loaf = 0;
        this.tailFlap = 0;
        this._napping = false;
        this._onCushion = false;
        this.jumpFrom.copy(this.pos);
        this.jumpLand.set(this.pos.x * 0.85, 0, this.pos.z - 0.4);
        this.walkTarget.copy(this.jumpLand);
        this.calledToLap = false;
        this.trick = '';
        this.setState('jumpdown');
      }
    },

    finishTrick: function () {
      this._climbHop = false;
      if (this.el.sceneEl._mouseHunter === this) this.el.sceneEl._mouseHunter = null;
      this._pounceMouse = false;
      this._wandPhase = '';
      this._wandGrab = 0;
      this.pawPlay = 0;
      this.lookUp = 0;
      this.tailFlap = 0;
      this._buddy = null;
      this._playRole = '';
      this._napping = false;
      this._onCushion = false;
      this._growled = false;
      if (this.poseMix) this.poseMix.sleep = 0;
      if (this.eatSound) this.eatSound.setLevel(false);
      this.trick = '';
      this.pos.y = (!this.leftLap && this.pos.distanceTo(this.lapPos) < 0.28 && this.pos.y > 0.35) ? this.lapPos.y : 0;
      if (this.leftLap) {
        if (Math.random() < 0.4) this.setState('approach');
        else if (Math.random() < 0.5) this.setState('wander');
        else this.setState('idle');
      } else if (this.pos.distanceTo(this.lapPos) < 0.25) {
        this.setState('sit');
      } else {
        this.setState('idle');
      }
    },

    setState: function (name) {
      this.state = name;
      this.stateTime = 0;
    },

    lookAtBird: function () {
      const el = document.querySelector('[garden-birds]');
      const birds = el && el.components['garden-birds'];
      if (!birds) return null;
      this.body.updateWorldMatrix(true, false);
      this.body.getWorldPosition(TMP_V2);
      return birds.nearest(TMP_V2);
    },

    faceLook: function (t) {
      const glance = Math.sin(t * 0.7) * 0.16;
      if (this.trick === 'eyecontact') {
        const cam = this.el.sceneEl.camera;
        if (cam) {
          cam.getWorldPosition(TMP_V1);
          this.body.updateWorldMatrix(true, false);
          this.body.worldToLocal(TMP_V1);
          return THREE.MathUtils.clamp(Math.atan2(TMP_V1.x, TMP_V1.z), -0.55, 0.55);
        }
      }
      if (this.trick === 'birdwatch') {
        const bird = this.lookAtBird();
        if (bird) {
          this.body.updateWorldMatrix(true, false);
          this.body.worldToLocal(TMP_V1.copy(bird));
          return THREE.MathUtils.clamp(Math.atan2(TMP_V1.x, TMP_V1.z), -0.7, 0.7);
        }
      }
      if (this.trick === 'wand') {
        const fluff = this.wandPoint();
        if (fluff) {
          this.body.updateWorldMatrix(true, false);
          this.body.worldToLocal(TMP_V1.copy(fluff));
          return THREE.MathUtils.clamp(Math.atan2(TMP_V1.x, TMP_V1.z), -0.85, 0.85);
        }
      }
      if (this.trick === 'fishwatch') {
        const fish = document.querySelector('#goldfish-bowl');
        if (fish && fish.object3D) {
          fish.object3D.getWorldPosition(TMP_V1);
          this.body.updateWorldMatrix(true, false);
          this.body.worldToLocal(TMP_V1);
          return THREE.MathUtils.clamp(Math.atan2(TMP_V1.x, TMP_V1.z), -0.9, 0.9);
        }
      }
      if (this.trick === 'tailflap' || this.trick === 'tummyup' || this.trick === 'eyecontact') {
        const cam = this.el.sceneEl.camera;
        if (cam) {
          cam.getWorldPosition(TMP_V1);
          this.body.updateWorldMatrix(true, false);
          this.body.worldToLocal(TMP_V1);
          return THREE.MathUtils.clamp(Math.atan2(TMP_V1.x, TMP_V1.z), -0.7, 0.7);
        }
      }
      const cam = this.el.sceneEl.camera;
      if (!cam || (this.state !== 'sit' && this.state !== 'trick')) return glance;
      cam.getWorldPosition(TMP_V1);
      this.body.updateWorldMatrix(true, false);
      this.body.worldToLocal(TMP_V1);
      const yaw = Math.atan2(TMP_V1.x, TMP_V1.z);
      return THREE.MathUtils.clamp(yaw, -0.4, 0.4) * 0.7 + glance * 0.25;
    },

    poseBody: function (t) {
      const sit = this.sitBlend;
      const wandAir = this.trick === 'wand' && (this._wandPhase === 'leap' || this._wandPhase === 'stalk');
      const walking = this.state === 'wander' || this.state === 'approach' || this.state === 'walkto' || (this.state === 'trick' && (this.trick === 'zoom' || this.sitBlend < 0.35) && !wandAir);
      const walk = walking && sit < 0.45 ? 1 - sit : 0;
      const p = this.poseMix;
      const bob = walk * Math.abs(Math.sin(this.walkPhase * 2)) * (this.gait === 'trot' ? 0.016 : 0.01);
      const sway = walk * Math.sin(this.walkPhase) * (this.gait === 'trot' ? 0.07 : 0.05);
      const onFloor = this.pos.y < 0.22;
      // Floor sits must drop the body or tucked legs look like floating
      const sitDrop = onFloor
        ? sit * (this.isTuxedo ? 0.095 : 0.052) + p.loaf * (this.isTuxedo ? 0.04 : 0.018)
        : sit * 0.004;
      // Oreo is tubbier — keep his root lower so paws meet the floor
      const baseY = this.isTuxedo ? 0.012 : 0.032;
      this.body.position.set(0, baseY + bob - sitDrop - p.stretch * 0.02 - p.crouch * 0.03, 0);
      this.body.rotation.x = THREE.MathUtils.lerp(0.04, -0.35, sit) + p.stretch * 0.55 - p.loaf * 0.08 + p.crouch * 0.25;
      this.body.rotation.z = sway + p.flop * 1.15 + p.roll * 1.35 + p.belly * 1.62;
      this.body.rotation.y = (p.roll + p.belly) * 0.28;
      this.haunch.position.set(0, 0.04 + sit * 0.01 + p.stretch * 0.03, -0.07 + sit * 0.02);
      this.chest.position.set(0, 0.05 + sit * 0.06 - p.stretch * 0.03 - p.loaf * 0.01, 0.07 - sit * 0.02 + p.stretch * 0.04);
      let headPitch = -0.08 + sit * 0.22 - p.stretch * 0.35 + p.groom * 0.55 + p.sleep * 0.2;
      if (this.trick === 'birdwatch') {
        const bird = this.lookAtBird();
        if (bird) {
          this.body.worldToLocal(TMP_V1.copy(bird));
          headPitch = THREE.MathUtils.clamp(Math.atan2(TMP_V1.y, Math.hypot(TMP_V1.x, TMP_V1.z)), -0.7, 0.15);
        } else {
          headPitch -= 0.45;
        }
      }
      if (this.trick === 'eyecontact' && this.climbIndex === 2) headPitch = 0.28;
      if (this.trick === 'stare') headPitch -= 0.12;
      if (this.trick === 'headbutt') headPitch -= Math.sin(Math.min(1, this.stateTime * 3) * Math.PI) * 0.35;
      if (this.trick === 'eat' || this.trick === 'drink' || this.trick === 'sniff') headPitch += 0.55 + Math.sin(t * 10) * 0.08;
      if (this.trick === 'wand') {
        const fluff = this.wandPoint();
        if (fluff) {
          this.body.updateWorldMatrix(true, false);
          this.body.worldToLocal(TMP_V1.copy(fluff));
          const up = Math.atan2(TMP_V1.y, Math.hypot(TMP_V1.x, TMP_V1.z));
          headPitch = THREE.MathUtils.clamp(-up, -0.95, 0.25);
        }
        if (this._wandPhase === 'leap') this.body.rotation.x -= this._wandGrab * 0.28;
      }
      if (this.trick === 'fishwatch' || this.lookUp > 0.05) {
        headPitch -= 0.55 * Math.max(this.lookUp, this.trick === 'fishwatch' ? 0.7 : 0);
      }
      if (this.chinTickle > 0.04) {
        // Tip chin into the fingers (head back), don’t raise the whole skull
        headPitch -= this.chinTickle * 0.95;
      } else if (this.headPush > 0.04) {
        headPitch -= this.headPush * 0.16;
      }
      this.head.position.set(
        0,
        0.1 + sit * 0.05 - p.loaf * 0.02 - this.chinTickle * 0.006,
        0.13 - sit * 0.01 + p.stretch * 0.03 + this.chinTickle * 0.02
      );
      const tilt = this.trick === 'tilt' ? Math.sin(Math.min(1, this.stateTime) * Math.PI) * 0.45 : 0;
      this.head.rotation.set(headPitch, this.faceLook(t) + (this.trick === 'stare' ? 0.35 : 0), p.groom * 0.25 + tilt);

      const trot = this.gait === 'trot';
      this.legs.forEach(function (leg, i) {
        const front = leg.userData.front;
        const side = leg.userData.side;
        let frac;
        if (trot) frac = ((this.walkPhase / (Math.PI * 2)) + (front ? (side < 0 ? 0 : 0.5) : (side < 0 ? 0.5 : 0))) % 1;
        else frac = ((this.walkPhase / (Math.PI * 2)) + (front ? (side < 0 ? 0 : 0.5) : (side < 0 ? 0.25 : 0.75))) % 1;
        if (frac < 0) frac += 1;
        const duty = trot ? 0.52 : 0.64;
        let swing = 0;
        let lift = 0;
        if (frac < duty) {
          const u = frac / duty;
          swing = THREE.MathUtils.lerp(0.42, -0.38, u);
        } else {
          const u = (frac - duty) / (1 - duty);
          swing = THREE.MathUtils.lerp(-0.38, 0.42, u);
          lift = Math.sin(u * Math.PI) * (trot ? 0.038 : 0.03);
        }
        let rotX = THREE.MathUtils.lerp(swing * walk, front ? 0.25 : 0.95, sit);
        let y = THREE.MathUtils.lerp(leg.userData.restY + lift * walk, front ? -0.012 : -0.004, sit);
        if (p.loaf) {
          rotX = THREE.MathUtils.lerp(rotX, front ? 0.55 : 1.05, p.loaf);
          // keep paws down on the floor when loafing
          y = THREE.MathUtils.lerp(y, front ? -0.016 : -0.008, p.loaf);
        }
        if (onFloor && sit > 0.35) {
          y -= sit * (this.isTuxedo ? 0.012 : 0.008);
        }
        if (p.stretch) rotX = THREE.MathUtils.lerp(rotX, front ? -1.15 : 0.85, p.stretch);
        if (p.crouch) rotX = THREE.MathUtils.lerp(rotX, front ? 0.7 : 0.9, p.crouch);
        if (p.roll || p.belly) {
          const b = Math.max(p.roll, p.belly);
          rotX = THREE.MathUtils.lerp(rotX, front ? -1.2 : -0.4, b);
        }
        if ((p.belly || this.bellyTickle > 0.2) && !front) rotX += Math.sin(t * 18) * 0.7 * Math.max(p.belly, this.bellyTickle);
        if (p.groom && front && side < 0) rotX = THREE.MathUtils.lerp(rotX, -0.9, p.groom);
        if ((this.trick === 'scratch' || this.trick === 'post') && front && side > 0) rotX += Math.sin(t * 16) * 0.35 * (1 - sit * 0.2);
        if ((this.trick === 'knead' || (this.strokeHold > 0.45 && sit > 0.5)) && front) {
          rotX += Math.sin(t * 8 + (side < 0 ? 0 : Math.PI)) * 0.28 * Math.max(this.trick === 'knead' ? 1 : this.strokeHold, 0.4);
        }
        if (this.trick === 'wand') {
          const grab = this._wandGrab || 0;
          if (this._wandPhase === 'leap' || grab > 0.2) {
            if (front) {
              rotX = THREE.MathUtils.lerp(rotX, -1.65, grab);
              rotX += Math.sin(t * 26 + (side < 0 ? 0 : 1.7)) * 0.6 * grab;
              y += grab * 0.018;
            } else {
              rotX = THREE.MathUtils.lerp(rotX, 0.25, grab);
            }
          } else if (this._wandPhase === 'stalk' && front) {
            rotX += Math.sin(t * 14 + (side < 0 ? 0 : 1.1)) * 0.22;
          }
        }
        if ((this.pawPlay || 0) > 0.1 && front) {
          rotX = THREE.MathUtils.lerp(rotX, -1.35, this.pawPlay);
          rotX += Math.sin(t * 12 + (side < 0 ? 0 : 1.4)) * 0.55 * this.pawPlay;
          y += this.pawPlay * 0.02;
        }
        if ((this.lookUp > 0.4 || this.trick === 'tummyup') && !front) {
          rotX = THREE.MathUtils.lerp(rotX, -1.4, Math.max(this.lookUp, this.poseMix.belly));
        }
        leg.rotation.x = rotX;
        leg.rotation.z = p.roll * side * 0.6;
        leg.position.y = y;
        leg.position.z = leg.userData.restZ + (p.stretch && front ? 0.04 : 0);
      }, this);
    },

    animateLife: function (dt, t) {
      const onLap = this.state === 'sit' || (this.state === 'trick' && !this.leftLap && this.pos.distanceTo(this.lapPos) < 0.3);
      const name = this.trick;
      const p = this.poseMix;
      const goal = function (key) { return name === key ? 1 : 0; };
      p.loaf = THREE.MathUtils.damp(p.loaf, goal('loaf') || goal('sunloaf') || goal('box') || goal('sleep') ? 1 : 0, 6, dt);
      p.stretch = THREE.MathUtils.damp(p.stretch, goal('stretch'), 7, dt);
      p.flop = THREE.MathUtils.damp(p.flop, goal('flop'), 7, dt);
      p.groom = THREE.MathUtils.damp(p.groom, goal('groom') || goal('scratch') || goal('post') ? 1 : 0, 7, dt);
      p.crouch = THREE.MathUtils.damp(p.crouch, (name === 'pounce' && this.stateTime < 0.45) || (name === 'wand' && this._wandPhase === 'stalk') ? 1 : 0, 10, dt);
      p.roll = THREE.MathUtils.damp(p.roll, goal('roll'), 7, dt);
      p.belly = THREE.MathUtils.damp(p.belly, goal('belly') || goal('tummyup') || (name === 'catnip' && (this.nipPhase === 3 || this.nipPhase === 4)) ? 1 : 0, 6, dt);
      p.sleep = THREE.MathUtils.damp(p.sleep, goal('sleep'), 5, dt);
      this.bellyTickle = THREE.MathUtils.damp(this.bellyTickle, 0, 4, dt);
      this.chinTickle = THREE.MathUtils.damp(this.chinTickle, this.petting && this.petZone === 'chin' ? 1 : 0, 5, dt);
      this.headPush = THREE.MathUtils.damp(this.headPush, 0, 3.2, dt);
      this.strokeHold = THREE.MathUtils.damp(this.strokeHold, this.petting ? 0.85 : 0, 1.6, dt);

      this.happiness = THREE.MathUtils.damp(this.happiness, this.petting || this.strokeHold > 0.25 ? 0.92 : 0.12, 0.55, dt);
      this.lean = THREE.MathUtils.damp(this.lean, this.petting || this.strokeHold > 0.3 ? 1 : 0, 6, dt);
      this.strokeEnergy = THREE.MathUtils.damp(this.strokeEnergy, 0, 2.4, dt);
      let purr = 0;
      if (this.petting || this.strokeHold > 0.15) purr = 0.62 + this.happiness * 0.45 + this.chinTickle * 0.15 + this.strokeEnergy * 0.2;
      else if (name === 'eyecontact' && this.climbIndex === 2) purr = 0.72;
      else if (name === 'sleep' || name === 'loaf' || name === 'sunloaf' || name === 'slowblink') purr = 0.3;
      else if (name === 'wand' && this._wandPhase === 'leap') purr = 0.38;
      else if (name === 'catnip' || name === 'belly') purr = 0.42;
      else if (this.bellyTickle > 0.3) purr = 0.5;
      else if (onLap) purr = 0.2;
      this.purr.setLevel(purr);

      const breathe = 1 + Math.sin(t * (name === 'sleep' ? 1.1 : 2.2)) * 0.03;
      const breathY = 1 + Math.sin(t * 2.2) * 0.04;
      if (this.isTuxedo) this.chest.scale.set(0.095 * breathe, 0.082 * breathY, 0.09 * breathe);
      else this.chest.scale.set(0.075 * breathe, 0.065 * breathY, 0.07 * breathe);

      this.head.rotation.z += this.lean * 0.05;
      this.body.rotation.z += this.lean * 0.04;

      const twitch = Math.sin(t * 14) * (name === 'stare' || name === 'zoom' ? 0.1 : (Math.sin(t * 0.5) > 0.88 ? 0.08 : 0.015));
      this.ears.forEach(function (ear) {
        const relax = this.chinTickle * 0.22 + this.strokeHold * 0.08;
        ear.rotation.z = ear.userData.baseZ + twitch * Math.sign(ear.userData.baseZ || 1) - relax * Math.sign(ear.userData.baseZ || 1);
      }, this);

      this.nextBlink -= dt;
      this.doubleBlink -= dt;
      if (this.nextBlink < 0) {
        this.blink = 1;
        // Cats do blink — quick nictitation, plus occasional slow blink
        const slow = Math.random() < 0.18;
        this.blinkHold = slow ? (0.55 + Math.random() * 0.55) : (0.07 + Math.random() * 0.05);
        if (!slow && Math.random() < (this.petting ? 0.75 : 0.45)) {
          this.doubleBlink = this.petting ? 0.28 : 0.16;
        }
        this.nextBlink = name === 'sleep'
          ? 0.35
          : (this.petting || name === 'slowblink' || name === 'eyecontact' ? 1.1 : 2.4) + Math.random() * (this.petting ? 1.6 : 3.2);
      }
      if (this.doubleBlink < 0 && this.doubleBlink > -0.05) {
        this.blink = 1;
        this.blinkHold = 0.06;
      }
      if (this.blinkHold > 0) {
        this.blinkHold -= dt;
        this.blink = 1;
      } else {
        this.blink = Math.max(0, this.blink - dt * (this.petting || this.chinTickle > 0.3 ? 4.2 : 5.5));
      }
      const squint = (this.petting || this.strokeHold > 0.35) ? 0.1 + this.happiness * 0.1 + this.chinTickle * 0.12 : 0;
      const closed = name === 'sleep' ? 1 : (name === 'slowblink' ? Math.max(this.blink, 0.75) : Math.max(this.blink, squint));
      this.lids.forEach(function (l) {
        const s = l.userData.lidScale;
        const openY = l.userData.openY || 0.004;
        l.scale.set(s.x, THREE.MathUtils.lerp(openY, s.y, closed), s.z);
        l.position.y = THREE.MathUtils.lerp(l.userData.lidY || 0.012, 0.0, closed);
        l.position.z = THREE.MathUtils.lerp(0.006, 0.01, closed);
      });
      const dayEl = document.querySelector('[day-cycle]');
      const bright = dayEl && dayEl.components['day-cycle'] ? dayEl.components['day-cycle'].brightness : 0.9;
      this.pupils.forEach(function (pupil) {
        const b = pupil.userData.pupilScale || { x: 0.002, y: 0.0125, z: 0.0035 };
        const open = 1 - bright;
        pupil.scale.set(b.x + open * 0.0028, b.y - open * 0.0015, b.z);
      });

      this.nextLick -= dt;
      if (this.nextLick < 0 && name !== 'sleep') {
        this.lick = 1;
        // Rare longer blep — mostly quick lip-licks
        this.blepHold = Math.random() < 0.12;
        this.nextLick = (this.petting ? 12 : 22) + Math.random() * (this.petting ? 10 : 20);
      }
      this.lick = Math.max(0, this.lick - dt * (this.blepHold ? 0.55 : 2.4));
      if (this.lick < 0.05) this.blepHold = false;
      if (this.tongue) {
        const lick = this.lick;
        this.tongue.visible = lick > 0.05;
        this.tongue.position.set(0, -0.01 - lick * 0.008, 0.05 + lick * 0.032);
        this.tongue.scale.set(0.011 + lick * 0.004, 0.006 + lick * 0.012, 0.014 + lick * 0.028);
      }

      if (this.tailRoot) {
        const flap = this.tailFlap || 0;
        const wag = flap > 0.2 ? 14 : (name === 'zoom' || name === 'wand' || name === 'catnip' ? 11 : (this.petting || this.strokeHold > 0.3 ? 7 : name === 'stare' || name === 'tailflap' ? 1.1 : 2.2));
        this.tailRoot.rotation.y = Math.sin(t * wag) * (flap > 0.2 ? 0.85 : (name === 'zoom' || name === 'wand' || name === 'catnip' ? 0.7 : (this.petting ? 0.55 : 0.35)));
        this.tailRoot.rotation.x = (name === 'zoom' || name === 'wand' || name === 'catnip' ? 0.9 : 0.15 + flap * 0.5) + Math.sin(t * (flap > 0.2 ? 9 : 1.5)) * (0.08 + flap * 0.25) + p.flop * 0.4 + this.strokeHold * 0.15;
        if (flap > 0.2) this.tailRoot.position.y = 0.01;
      }
      this.tail.forEach(function (seg, i) {
        seg.position.x = Math.sin(t * 2.2 + i * 0.4) * 0.006 * (i + 1);
      });

      this.hearts.forEach(function (h) {
        h.age += dt;
        h.el.object3D.position.set(h.x, h.y + h.age * 0.22, 0);
        h.el.setAttribute('material', 'opacity', Math.max(0, (1 - Math.min(h.age / 1.1, 1)) * 0.85));
      });
    },

    getAnchor: function (name, out) {
      const obj = name === 'body' ? this.body : this.head;
      obj.updateWorldMatrix(true, false);
      obj.getWorldPosition(out);
      return out;
    },

    updateNameIntro: function (dt) {
      if (this.nameTagDone) return;
      if (!this.nameTag) {
        this.nameTagDelay = (this.nameTagDelay == null ? 5 : this.nameTagDelay) - dt;
        if (this.nameTagDelay > 0) return;
        this.makeNameIntro();
        if (!this.nameTag) return;
      }
      this.nameTagAge += dt;
      const bob = Math.sin(this.nameTagAge * 7.5) * 0.028;
      if (this.nameArrow) this.nameArrow.position.y = 0.01 + bob;
      if (this.nameSprite) this.nameSprite.position.y = 0.1 + bob * 0.35;
      let opacity = 1;
      if (this.nameTagAge > 7.2) opacity = Math.max(0, 1 - (this.nameTagAge - 7.2) / 0.8);
      if (this.nameSprite && this.nameSprite.material) this.nameSprite.material.opacity = opacity;
      if (this.nameArrow && this.nameArrow.material) this.nameArrow.material.opacity = opacity;
      if (this.nameTagAge > 8) {
        this.root.remove(this.nameTag);
        if (this.nameSprite && this.nameSprite.material.map) this.nameSprite.material.map.dispose();
        if (this.nameSprite && this.nameSprite.material) this.nameSprite.material.dispose();
        if (this.nameArrow && this.nameArrow.material) this.nameArrow.material.dispose();
        if (this.nameArrow && this.nameArrow.geometry) this.nameArrow.geometry.dispose();
        this.nameTag = null;
        this.nameArrow = null;
        this.nameSprite = null;
        this.nameTagDone = true;
      }
    },

    updateHud: function () {
      if (!this.data.primary) return;
      const mood = document.getElementById('mood');
      if (!mood) return;
      const who = (this.traits && this.traits.label) || this.data.name || 'Cat';
      const buddy = this.getBuddy && this.getBuddy();
      // Flash Oreo's chaos in the HUD even when Mist is primary
      if (buddy && buddy.state === 'trick' && (buddy.trick === 'zoom' || buddy.trick === 'wrestle' || buddy.trick === 'chasebuddy' || buddy.trick === 'fight') && Math.sin(performance.now() * 0.002) > 0.2) {
        mood.textContent = (buddy.traits && buddy.traits.label ? buddy.traits.label : 'Oreo') + ': ' + (buddy.voiceLine ? buddy.voiceLine(buddy.mood === 'chaos' ? 'chaos' : 'play') : 'Chaos mode.');
        return;
      }
      if (this.state === 'trick' && this.trick === 'wand') {
        if (this._wandPhase === 'leap') mood.textContent = this._wandDidGrab ? 'GOT IT. Wait. No. Again.' : 'Jump! Murder mittens deployed.';
        else if (this._wandPhase === 'stalk') mood.textContent = 'Wiggle wiggle. Calculating the grab.';
        else mood.textContent = TRICK_LINES.wand;
      } else if (this.state === 'trick' && TRICK_LINES[this.trick]) mood.textContent = TRICK_LINES[this.trick];
      else if (this.state === 'wander') mood.textContent = this.voiceLine('wander');
      else if (this.state === 'approach') mood.textContent = this.voiceLine('approach');
      else if (this.state === 'jump') mood.textContent = 'Jumping onto your lap';
      else if (this.state === 'jumpdown') mood.textContent = 'Down we go.';
      else if (this.state === 'walkto') mood.textContent = this.userWalk ? 'On my way. This better be worth it.' : 'Heading somewhere important.';
      else if (this.state === 'idle') mood.textContent = this.voiceLine('idle');
      else if (this.chinTickle > 0.3) mood.textContent = 'Chin up. Yes. Right there.';
      else if (this.bellyTickle > 0.25) mood.textContent = 'Belly tickles. The back feet are a warning.';
      else if (this.petting && this.strokeEnergy > 0.2) mood.textContent = 'Purring — keep stroking';
      else if (this.petting || this.strokeHold > 0.35) mood.textContent = 'Leaning into your hand. The engine is on.';
      else if (this.state === 'sit' && this.mood === 'chaos') mood.textContent = this.voiceLine('chaos');
      else if (this.state === 'sit' && this.mood === 'spicy') mood.textContent = this.voiceLine('spicy');
      else mood.textContent = this.petting ? this.voiceLine('sweet') : this.voiceLine('sit');
    }
  });

  AFRAME.registerComponent('view-cycle', {
    schema: {
      camera: {type: 'selector', default: '#head'}
    },

    init: function () {
      this.index = 0;
      this.mode = 'room'; // room | cat
      this.catIndex = 0;
      this.blend = 1;
      this.fromPos = new THREE.Vector3();
      this.toPos = new THREE.Vector3();
      this.lookAt = new THREE.Vector3();
      this.camWorld = new THREE.Vector3();
      this.fwd = new THREE.Vector3();
      this.views = [
        { name: 'Watching', position: {x: 0, y: 1.15, z: 0.38}, rotation: {x: -12, y: 0, z: 0} },
        { name: 'On your lap', position: {x: 0, y: 1.08, z: 0.32}, rotation: {x: -18, y: 0, z: 0} },
        { name: 'Face to face', position: {x: 0, y: 0.72, z: 0.12}, rotation: {x: -8, y: 0, z: 0} },
        { name: 'Three-quarter', position: {x: 0.55, y: 0.7, z: 0.35}, rotation: {x: -10, y: -28, z: 0} },
        { name: 'Sofa side', position: {x: 0.95, y: 0.68, z: -0.05}, rotation: {x: -8, y: -70, z: 0} },
        { name: 'Across the room', position: {x: 0.35, y: 1.25, z: 2.1}, rotation: {x: -8, y: 12, z: 0} },
        { name: "Bird's eye", position: {x: 0.2, y: 2.4, z: 0.6}, rotation: {x: -70, y: 10, z: 0} }
      ];
      // 9 = cat cinema: rear cams + first-person eye world views
      this.catViews = [
        { name: 'Mist · from behind', who: 'primary', style: 'rear' },
        { name: 'Oreo · from behind', who: 'secondary', style: 'rear' },
        { name: 'Mist · eye view', who: 'primary', style: 'eye' },
        { name: 'Oreo · eye view', who: 'secondary', style: 'eye' },
        { name: 'Mist · over shoulder', who: 'primary', style: 'shoulder' },
        { name: 'Oreo · over shoulder', who: 'secondary', style: 'shoulder' },
        { name: 'Mist · low follow', who: 'primary', style: 'low' },
        { name: 'Oreo · low follow', who: 'secondary', style: 'low' }
      ];
      this.onKey = this.onKey.bind(this);
      window.addEventListener('keydown', this.onKey);
      this.applyView(this.views[0], true);
    },

    remove: function () {
      window.removeEventListener('keydown', this.onKey);
    },

    onKey: function (evt) {
      if (evt.repeat || this.el.sceneEl.is('vr-mode')) return;
      if (evt.target && (evt.target.tagName === 'INPUT' || evt.target.tagName === 'TEXTAREA')) return;
      if (evt.code === 'Space' || evt.key === ' ') {
        evt.preventDefault();
        this.mode = 'room';
        this.index = (this.index + 1) % this.views.length;
        this.applyView(this.views[this.index], false);
        return;
      }
      if (evt.code === 'Digit9' || evt.key === '9') {
        evt.preventDefault();
        if (this.mode !== 'cat') {
          this.mode = 'cat';
          this.catIndex = 0;
        } else {
          this.catIndex = (this.catIndex + 1) % this.catViews.length;
        }
        this.setLabel(this.catViews[this.catIndex].name + '  ·  9 for next cat cam');
        return;
      }
      if (evt.code === 'Digit3' || evt.key === '3') {
        evt.preventDefault();
        const bar = document.getElementById('keys-bar');
        if (bar) bar.style.display = (bar.style.display === 'none') ? '' : 'none';
        return;
      }
    },

    setLabel: function (text) {
      const label = document.getElementById('view-name');
      if (label) label.textContent = 'View: ' + text;
    },

    getCatBody: function (who) {
      const nodes = document.querySelectorAll('[sitting-cat]');
      for (let i = 0; i < nodes.length; i++) {
        const c = nodes[i].components['sitting-cat'];
        if (!c) continue;
        if (who === 'primary' && c.data.primary) return c;
        if (who === 'secondary' && !c.data.primary) return c;
      }
      return nodes[0] && nodes[0].components['sitting-cat'];
    },

    applyView: function (view, instant) {
      const cam = this.data.camera;
      if (!cam) return;
      this.fromPos.copy(cam.object3D.position);
      this.blend = instant ? 1 : 0;
      if (!view.follow && !view.style) {
        this.toPos.set(view.position.x, view.position.y, view.position.z);
        this.setCamRotation(cam, view.rotation.x, view.rotation.y);
        if (instant) cam.object3D.position.copy(this.toPos);
      }
      this.setLabel(view.name + '  ·  Space room · 9 cat cams');
    },

    setCamRotation: function (cam, pitchDeg, yawDeg) {
      const look = cam.components['look-controls'];
      const pitch = THREE.MathUtils.degToRad(pitchDeg);
      const yaw = THREE.MathUtils.degToRad(yawDeg);
      if (look && look.pitchObject && look.yawObject) {
        look.pitchObject.rotation.x = pitch;
        look.yawObject.rotation.y = yaw;
      } else {
        cam.object3D.rotation.set(pitch, yaw, 0);
      }
    },

    lookFromTo: function (cam, from, to) {
      const dir = TMP_V1.copy(to).sub(from);
      if (dir.lengthSq() < 1e-8) return;
      const yaw = Math.atan2(-dir.x, -dir.z);
      const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
      const look = cam.components['look-controls'];
      if (look && look.pitchObject && look.yawObject) {
        look.yawObject.rotation.y = yaw;
        look.pitchObject.rotation.x = pitch;
      } else {
        cam.object3D.rotation.set(pitch, yaw, 0);
      }
    },

    followCatView: function (view, cam) {
      const body = this.getCatBody(view.who);
      if (!body || !body.head || !body.body) return;
      body.head.updateWorldMatrix(true, false);
      body.body.updateWorldMatrix(true, false);
      body.head.getWorldPosition(this.lookAt);
      // A-Frame cats face along local +Z; world forward from yaw
      const yaw = (body.yaw != null) ? body.yaw : body.el.object3D.rotation.y;
      this.fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      if (this.fwd.lengthSq() < 1e-6) this.fwd.set(0, 0, 1);
      else this.fwd.normalize();

      const style = view.style;
      if (style === 'eye') {
        // First-person: sit in the cat's eyes, look into their world
        this.camWorld.copy(this.lookAt);
        this.camWorld.y += 0.02;
        this.camWorld.addScaledVector(this.fwd, 0.06);
        cam.object3D.position.copy(this.camWorld);
        const target = TMP_V2.copy(this.camWorld).addScaledVector(this.fwd, 1.4);
        target.y += 0.05;
        this.lookFromTo(cam, this.camWorld, target);
        return;
      }
      if (style === 'rear') {
        this.camWorld.copy(this.lookAt);
        this.camWorld.y += 0.12;
        this.camWorld.addScaledVector(this.fwd, -0.55);
        cam.object3D.position.copy(this.camWorld);
        this.lookFromTo(cam, this.camWorld, this.lookAt);
        return;
      }
      if (style === 'shoulder') {
        this.camWorld.copy(this.lookAt);
        this.camWorld.y += 0.1;
        this.camWorld.addScaledVector(this.fwd, -0.28);
        // sidestep
        TMP_V3.set(-this.fwd.z, 0, this.fwd.x).normalize();
        this.camWorld.addScaledVector(TMP_V3, 0.22);
        cam.object3D.position.copy(this.camWorld);
        const target = TMP_V2.copy(this.lookAt).addScaledVector(this.fwd, 0.8);
        this.lookFromTo(cam, this.camWorld, target);
        return;
      }
      // low follow
      this.camWorld.copy(this.lookAt);
      this.camWorld.y -= 0.02;
      this.camWorld.addScaledVector(this.fwd, -0.4);
      cam.object3D.position.copy(this.camWorld);
      this.lookFromTo(cam, this.camWorld, this.lookAt);
    },

    tick: function (time, delta) {
      if (this.el.sceneEl.is('vr-mode')) return;
      const cam = this.data.camera;
      if (!cam) return;
      if (this.mode === 'cat') {
        this.followCatView(this.catViews[this.catIndex], cam);
        return;
      }
      const view = this.views[this.index];
      if (view.follow) {
        this.followView(view, cam);
        return;
      }
      if (this.blend >= 1) return;
      this.blend = Math.min(1, this.blend + (delta / 1000) * 1.8);
      const t = 1 - Math.pow(1 - this.blend, 3);
      cam.object3D.position.lerpVectors(this.fromPos, this.toPos, t);
    },

    followView: function (view, cam) {
      const body = this.getCatBody('primary');
      if (!body) return;
      const head = view.follow === 'body' ? body.body : body.head;
      head.updateWorldMatrix(true, false);
      this.camWorld.copy(view.offset);
      head.localToWorld(this.camWorld);
      this.lookAt.copy(view.look);
      head.localToWorld(this.lookAt);
      cam.object3D.position.copy(this.camWorld);
      this.lookFromTo(cam, this.camWorld, this.lookAt);
    }
  });

  AFRAME.registerComponent('hand-pet', {
    schema: {
      radius: {type: 'number', default: 0.2},
      hands: {type: 'selectorAll', default: '[hand-tracking-controls]'}
    },

    init: function () {
      this.lastPoint = new THREE.Vector3();
      this.hasLast = false;
      this.mousePetting = false;
      this.mouseHit = false;
      this.mousePoint = new THREE.Vector3();
      this.keyPetting = false;
      this.keyChin = false;
      this.keyPoint = new THREE.Vector3();
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.onDown = this.onPointer.bind(this, true);
      this.onUp = this.onPointer.bind(this, false);
      this.onMove = this.onMove.bind(this);
      this.onKeyDown = this.onKeyDown.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
      window.addEventListener('pointerdown', this.onDown);
      window.addEventListener('pointerup', this.onUp);
      window.addEventListener('pointermove', this.onMove);
      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('keyup', this.onKeyUp);
    },

    remove: function () {
      window.removeEventListener('pointerdown', this.onDown);
      window.removeEventListener('pointerup', this.onUp);
      window.removeEventListener('pointermove', this.onMove);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
    },

    onKeyDown: function (evt) {
      if (evt.repeat || evt.metaKey || evt.ctrlKey || evt.altKey) return;
      if (evt.target && (evt.target.tagName === 'INPUT' || evt.target.tagName === 'TEXTAREA')) return;
      // G = stroke with visible hand
      if (evt.code === 'KeyG' || evt.key === 'g' || evt.key === 'G') {
        this.keyPetting = true;
        return;
      }
      // 8 = chin tickle
      if (evt.code === 'Digit8' || evt.key === '8') {
        this.keyChin = true;
        return;
      }
    },

    onKeyUp: function (evt) {
      if (evt.code === 'KeyG' || evt.key === 'g' || evt.key === 'G') this.keyPetting = false;
      if (evt.code === 'Digit8' || evt.key === '8') this.keyChin = false;
    },

    nearestForKeyPet: function () {
      const cam = this.el.sceneEl.camera;
      if (!cam) return true;
      cam.getWorldPosition(TMP_V1);
      this.el.object3D.getWorldPosition(TMP_V2);
      let best = TMP_V1.distanceToSquared(TMP_V2);
      const cats = document.querySelectorAll('[sitting-cat]');
      for (let i = 0; i < cats.length; i++) {
        if (cats[i] === this.el) continue;
        cats[i].object3D.getWorldPosition(TMP_V3);
        if (TMP_V1.distanceToSquared(TMP_V3) + 0.01 < best) return false;
      }
      return true;
    },

    onPointer: function (down, evt) {
      if (this.el.sceneEl.is('vr-mode')) return;
      this.mousePetting = down;
      if (down) this.samplePointer(evt);
      if (!down) this.mouseHit = false;
    },

    onMove: function (evt) {
      if (!this.mousePetting || this.el.sceneEl.is('vr-mode')) return;
      this.samplePointer(evt);
    },

    samplePointer: function (evt) {
      const canvas = this.el.sceneEl.canvas;
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((evt.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.el.sceneEl.camera);
      const mesh = this.el.getObject3D('mesh');
      if (!mesh) return;
      const hits = this.raycaster.intersectObject(mesh, true);
      this.mouseHit = hits.length > 0;
      if (this.mouseHit) this.mousePoint.copy(hits[0].point);
    },

    tick: function () {
      const mesh = this.el.getObject3D('mesh');
      if (!mesh) return;
      mesh.updateWorldMatrix(true, true);
      BOX.setFromObject(mesh);
      BOX.expandByScalar(0.03);

      let closest = Infinity;
      let point = null;
      const hands = this.data.hands || [];
      for (let i = 0; i < hands.length; i++) {
        const tips = getHandTips(hands[i]);
        for (let j = 0; j < tips.length; j++) {
          const dist = distanceToBox(tips[j], BOX);
          if (dist < closest) {
            closest = dist;
            point = tips[j];
          }
        }
      }
      if (this.mousePetting && this.mouseHit && !this.el.sceneEl.is('vr-mode')) {
        closest = 0;
        point = this.mousePoint;
      }
      const keyActive = (this.keyPetting || this.keyChin) && !this.el.sceneEl.is('vr-mode') && this.nearestForKeyPet();
      let forceZone = '';
      if (keyActive) {
        forceZone = this.sampleKeyStroke(this.keyPoint, !!this.keyChin);
        closest = 0;
        point = this.keyPoint;
      }
      const active = closest < this.data.radius && point;
      let stroke = 0;
      if (active) {
        if (this.hasLast) stroke = this.lastPoint.distanceTo(point);
        this.lastPoint.copy(point);
        this.hasLast = true;
      } else {
        this.hasLast = false;
      }
      this.el.emit('cat-pet', {
        active: !!active,
        point: point || this.lastPoint,
        stroke: stroke,
        forceZone: forceZone
      }, false);
      this.updateStrokeHand(!!(keyActive && point), point, !!this.keyChin);
    },

    // Walk the hand from crown → shoulders → back (or under-chin for 8)
    sampleKeyStroke: function (out, chin) {
      const cat = this.el.components['sitting-cat'];
      const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
      if (!cat || !cat.head || !cat.body) {
        this.el.object3D.getWorldPosition(out);
        out.y += chin ? 0.16 : 0.18;
        out.z += chin ? 0.08 : 0;
        return chin ? 'chin' : 'back';
      }
      cat.head.updateWorldMatrix(true, false);
      cat.body.updateWorldMatrix(true, false);

      if (chin) {
        // Deep under the jaw / throat (local head space)
        TMP_V1.set(Math.sin(t * 10) * 0.016, -0.055, 0.052);
        cat.head.localToWorld(TMP_V1);
        out.copy(TMP_V1);
        out.y += Math.sin(t * 12) * 0.005;
        return 'chin';
      }

      // Crown of head
      TMP_V1.set(Math.sin(t * 4.2) * 0.012, 0.06, 0.01);
      cat.head.localToWorld(TMP_V1);
      // Shoulders / upper back
      TMP_V2.set(Math.sin(t * 3.8) * 0.01, 0.11, 0.05);
      cat.body.localToWorld(TMP_V2);
      // Mid / lower back toward haunches
      TMP_V3.set(Math.sin(t * 3.4) * 0.012, 0.1, -0.085);
      cat.body.localToWorld(TMP_V3);

      // Quick head → body → back stroke, then reverse
      const cycle = (Math.sin(t * 3.4) * 0.5 + 0.5); // 0..1
      let zone = 'head';
      if (cycle < 0.34) {
        out.lerpVectors(TMP_V1, TMP_V2, cycle / 0.34);
        zone = 'head';
      } else {
        out.lerpVectors(TMP_V2, TMP_V3, (cycle - 0.34) / 0.66);
        zone = 'back';
      }
      // Lift slightly above fur so the hand sits on top
      out.y += 0.035 + Math.sin(t * 5.5) * 0.008;
      return zone;
    },

    ensureStrokeHand: function () {
      const scene = this.el.sceneEl;
      if (scene._strokeHand && scene._strokeHand.parent) return scene._strokeHand;
      const hand = createStrokeHand();
      scene.object3D.add(hand);
      scene._strokeHand = hand;
      return hand;
    },

    updateStrokeHand: function (show, point, chin) {
      const hand = this.ensureStrokeHand();
      if (!show) {
        if (!this.keyPetting && !this.keyChin) hand.visible = false;
        return;
      }
      hand.visible = true;
      const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
      hand.position.copy(point);
      // Chin: keep the palm under the jaw. Stroke: rest on top of the fur.
      hand.position.y += chin ? -0.02 : 0.045;
      hand.scale.setScalar(chin ? 0.9 : 1.15);

      const cam = this.el.sceneEl.camera;
      if (cam) {
        cam.getWorldPosition(TMP_V1);
        TMP_V2.copy(hand.position).sub(TMP_V1);
        TMP_V2.y = 0;
        if (TMP_V2.lengthSq() < 1e-6) TMP_V2.set(0, 0, 1);
        else TMP_V2.normalize();
        const yaw = Math.atan2(TMP_V2.x, TMP_V2.z);
        if (chin) {
          // Fingers point UP into the chin from below (neg X), palm under jaw
          hand.rotation.set(-1.05 + Math.sin(t * 9) * 0.08, yaw, Math.sin(t * 8) * 0.2);
        } else {
          hand.rotation.set(-1.15 + Math.sin(t * 5.5) * 0.08, yaw, Math.sin(t * 4.2) * 0.12);
        }
      } else {
        hand.rotation.set(chin ? -1.0 : -1.1, 0, Math.sin(t * 4) * 0.1);
      }

      const fingers = hand.userData.fingers || [];
      for (let i = 0; i < fingers.length; i++) {
        // Chin: gentle curl into the fur under the jaw
        fingers[i].rotation.x = (chin ? 0.2 : -0.15) + Math.sin(t * 9 + i * 0.7) * (chin ? 0.22 : 0.18);
      }
      if (hand.userData.thumb) {
        hand.userData.thumb.rotation.x = (chin ? 0.15 : -0.1) + Math.sin(t * 6.2) * 0.12;
      }
    }
  });

  function getHandTips(handEl) {
    const tips = [];
    const controls = handEl.components['hand-tracking-controls'];
    if (controls && controls.hasPoses && controls.jointPoses) {
      [4, 9, 14, 19, 24, 0].forEach(function (index) {
        const v = new THREE.Vector3();
        v.setFromMatrixPosition(TMP_M4.fromArray(controls.jointPoses, index * 16));
        tips.push(v);
      });
    }
    return tips;
  }

  function distanceToBox(point, box) {
    return TMP_V3.copy(point).clamp(box.min, box.max).distanceTo(point);
  }

  function createStrokeHand() {
    const root = new THREE.Group();
    root.name = 'strokeHand';
    const skin = new THREE.MeshStandardMaterial({
      color: 0xe8b896,
      roughness: 0.72,
      metalness: 0.02,
      flatShading: true
    });
    const nail = new THREE.MeshStandardMaterial({
      color: 0xf3d4c2,
      roughness: 0.55,
      metalness: 0.05,
      flatShading: true
    });

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.085), skin);
    palm.position.set(0, 0, 0.01);
    root.add(palm);

    // Fingers: index→pinky along +X, pointing +Z toward cat head-ish
    const fingers = [];
    const spans = [
      { x: -0.028, len: 0.055, thick: 0.014 },
      { x: -0.01, len: 0.062, thick: 0.015 },
      { x: 0.01, len: 0.06, thick: 0.015 },
      { x: 0.028, len: 0.05, thick: 0.013 }
    ];
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i];
      const finger = new THREE.Group();
      const bone = new THREE.Mesh(new THREE.BoxGeometry(s.thick, s.thick * 0.85, s.len), skin);
      bone.position.z = s.len * 0.5;
      finger.add(bone);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(s.thick * 0.85, s.thick * 0.55, 0.012), nail);
      tip.position.z = s.len + 0.004;
      finger.add(tip);
      finger.position.set(s.x, 0.002, 0.048);
      root.add(finger);
      fingers.push(finger);
    }

    const thumb = new THREE.Group();
    const thumbBone = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.042), skin);
    thumbBone.position.z = 0.02;
    thumb.add(thumbBone);
    thumb.position.set(-0.048, 0.004, 0.01);
    thumb.rotation.y = 0.55;
    thumb.rotation.z = -0.35;
    root.add(thumb);

    root.scale.setScalar(1.15);
    root.userData.fingers = fingers;
    root.userData.thumb = thumb;

    root.visible = false;
    return root;
  }

  function createGrowl() {
    return {
      play: function () {
        const ctx = AudioBus.unlock();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc2.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.35);
        osc2.frequency.setValueAtTime(90, now);
        osc2.frequency.exponentialRampToValueAtTime(55, now + 0.35);
        filt.type = 'lowpass';
        filt.frequency.value = 420;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        osc.connect(filt);
        osc2.connect(filt);
        filt.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc2.start(now);
        osc.stop(now + 0.48);
        osc2.stop(now + 0.48);
      }
    };
  }

  function createMeow() {
    const clips = ['assets/audio/meow.mp3?v=4', 'assets/audio/meow2.mp3?v=4'].map(function (src) {
      const el = new Audio(src);
      el.preload = 'auto';
      return el;
    });
    let busy = false;
    let lastPlay = 0;
    function synth() {
      const ctx = AudioBus.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.22);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.42);
      filt.type = 'bandpass';
      filt.frequency.value = 900;
      filt.Q.value = 2.2;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.28, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    }
    return {
      play: function () {
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (busy || now - lastPlay < 2200) return;
        AudioBus.unlock();
        busy = true;
        lastPlay = now;
        const voice = clips[Math.floor(Math.random() * clips.length)];
        voice.currentTime = 0;
        voice.volume = 0.55;
        const done = function () { busy = false; };
        voice.onended = done;
        voice.play().then(function () {
          setTimeout(done, 1400);
        }).catch(function () {
          synth();
          setTimeout(done, 900);
        });
      }
    };
  }

  function createNipRustle() {
    return {
      setLevel: function (on) {
        if (!on) return;
        const ctx = AudioBus.unlock();
        if (!ctx) return;
        const now = ctx.currentTime;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.18), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.35));
        const src = ctx.createBufferSource();
        const filt = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        src.buffer = buf;
        filt.type = 'bandpass';
        filt.frequency.value = 900;
        filt.Q.value = 0.7;
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        src.connect(filt);
        filt.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
      },
      stop: function () {}
    };
  }

  function createEat() {
    const clip = new Audio('assets/audio/eat.wav?v=1');
    clip.preload = 'auto';
    clip.loop = true;
    clip.volume = 0.12;
    let playing = false;
    return {
      setLevel: function (on) {
        AudioBus.unlock();
        if (on) {
          if (!playing) {
            clip.currentTime = 0;
            clip.play().catch(function () {});
            playing = true;
          }
        } else if (playing) {
          clip.pause();
          playing = false;
        }
      },
      stop: function () {
        clip.pause();
        playing = false;
      }
    };
  }

  function createPurr() {
    const clip = new Audio('assets/audio/purr.wav?v=1');
    clip.preload = 'auto';
    clip.loop = true;
    clip.volume = 0;
    let clipOn = false;
    let gain = null;
    function ensure() {
      const ctx = AudioBus.unlock();
      if (!ctx || gain) return ctx;
      const buffer = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = last * 3.5;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 28;
      filter.Q.value = 6;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 25;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.45;
      gain = ctx.createGain();
      gain.gain.value = 0;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      lfo.start();
      return ctx;
    }
    return {
      setLevel: function (value) {
        AudioBus.unlock();
        const v = Math.max(0, Math.min(1, value));
        if (v > 0.05) {
          clip.volume = 0.15 + v * 0.55;
          if (!clipOn) {
            clip.play().catch(function () {});
            clipOn = true;
          }
        } else if (clipOn) {
          clip.pause();
          clipOn = false;
          clip.volume = 0;
        }
        const ctx = ensure();
        if (!gain || !ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.linearRampToValueAtTime(Math.max(0.0001, v * 0.28), ctx.currentTime + 0.08);
      },
      stop: function () {
        if (gain) gain.gain.value = 0;
        clip.pause();
        clipOn = false;
      }
    };
  }
})();
