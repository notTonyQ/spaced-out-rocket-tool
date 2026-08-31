// 视觉特效 - 星空背景 / 开机序列 / 拖拽 / 发射烟尘
const ConsoleFX = {
    starCtx: null,
    stars: [],
    shootingStars: [],
    animId: null,

    // ── 星空 ──
    initStarfield() {
        const canvas = document.getElementById('starfield');
        if (!canvas) return;
        this.starCtx = canvas.getContext('2d');
        this.resizeStarfield();
        window.addEventListener('resize', () => this.resizeStarfield());
        this.spawnStars();
        this.animateStars();
    },

    resizeStarfield() {
        const canvas = this.starCtx && this.starCtx.canvas;
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        this.spawnStars();
    },

    spawnStars() {
        const w = this.starCtx.canvas.width;
        const h = this.starCtx.canvas.height;
        const count = Math.floor(w * h / 5200);
        this.stars = Array.from({ length: count }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 1.2 + 0.2,
            tw: Math.random() * Math.PI * 2,
            ts: 0.4 + Math.random() * 1.4,
            drift: 0.02 + Math.random() * 0.06,
            hue: Math.random() < 0.12 ? 'rgba(255,200,140,' : (Math.random() < 0.1 ? 'rgba(140,200,255,' : 'rgba(220,230,255,')
        }));
    },

    animateStars() {
        const ctx = this.starCtx;
        if (!ctx) return;
        const frame = () => {
            const w = ctx.canvas.width, h = ctx.canvas.height;
            ctx.clearRect(0, 0, w, h);
            const t = performance.now() / 1000;

            for (const s of this.stars) {
                s.tw += 0.016 * s.ts;
                s.x -= s.drift;
                if (s.x < -2) s.x = w + 2;
                const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.tw));
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fillStyle = s.hue + alpha.toFixed(3) + ')';
                ctx.fill();
            }

            // 流星
            if (Math.random() < 0.004 && this.shootingStars.length < 2) {
                this.shootingStars.push({
                    x: w * (0.3 + Math.random() * 0.7),
                    y: Math.random() * h * 0.3,
                    vx: -(5 + Math.random() * 4),
                    vy: 2.4 + Math.random() * 2,
                    life: 1
                });
            }
            for (let i = this.shootingStars.length - 1; i >= 0; i--) {
                const ms = this.shootingStars[i];
                ms.x += ms.vx; ms.y += ms.vy; ms.life -= 0.016;
                if (ms.life <= 0 || ms.x < -50) { this.shootingStars.splice(i, 1); continue; }
                const grad = ctx.createLinearGradient(ms.x, ms.y, ms.x - ms.vx * 8, ms.y - ms.vy * 8);
                grad.addColorStop(0, `rgba(255,240,220,${(ms.life * 0.9).toFixed(2)})`);
                grad.addColorStop(1, 'rgba(255,240,220,0)');
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(ms.x, ms.y);
                ctx.lineTo(ms.x - ms.vx * 8, ms.y - ms.vy * 8);
                ctx.stroke();
            }

            this.animId = requestAnimationFrame(frame);
        };
        frame();
    },

    // ── 开机自检 ──
    runBoot(onDone) {
        const screen = document.getElementById('boot-screen');
        const lines = document.getElementById('boot-lines');
        if (!screen || !lines) { onDone && onDone(); return; }

        const script = [
            { text: '> GLM MISSION CONSOLE v5.3-flash', cls: 'dim', d: 60 },
            { text: '> (C) 科洛夫星航天局 K.L.A.', cls: 'dim', d: 40 },
            { text: '', cls: '', d: 30 },
            { text: '[ OK ] 核心系统 ............ ONLINE', cls: 'ok', d: 120 },
            { text: '[ OK ] 遥测链路 ............ SYNCED', cls: 'ok', d: 110 },
            { text: '[ OK ] 组件数据库 .......... 33 MODULES', cls: 'ok', d: 100 },
            { text: '[ OK ] 弹道计算引擎 ........ READY', cls: 'ok', d: 130 },
            { text: '[ OK ] 合成音频总线 ........ ONLINE', cls: 'ok', d: 90 },
            { text: '', cls: '', d: 40 },
            { text: '! 检测到发射场大气数据: 101.3 kPa / 22°C', cls: 'warn', d: 150 },
            { text: '', cls: '', d: 60 },
            { text: '系统自检完成。欢迎回来，指挥官。', cls: '', d: 200 }
        ];

        let i = 0;
        let timer = null;
        let finished = false;

        const cursor = document.createElement('span');
        cursor.className = 'cursor';

        const finish = () => {
            if (finished) return;
            finished = true;
            if (timer) clearTimeout(timer);
            screen.removeEventListener('click', finish);
            screen.classList.add('gone');
            onDone && setTimeout(onDone, 350);
        };

        screen.addEventListener('click', finish);

        const step = () => {
            if (i >= script.length) {
                lines.appendChild(cursor);
                setTimeout(finish, 700);
                return;
            }
            const item = script[i++];
            const div = document.createElement('div');
            if (item.cls) div.className = item.cls;
            div.textContent = item.text || '\u00a0';
            lines.appendChild(div);
            timer = setTimeout(step, item.d);
        };
        step();
    },

    // ── 发射烟尘 ──
    emitSmoke(x, y) {
        const scene = document.getElementById('pad-scene');
        if (!scene) return;
        const n = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
            const p = document.createElement('div');
            p.className = 'smoke-particle';
            const size = 10 + Math.random() * 26;
            p.style.width = size + 'px';
            p.style.height = size * (0.6 + Math.random() * 0.4) + 'px';
            p.style.left = (x + (Math.random() - 0.5) * 110) + 'px';
            p.style.top = (y + (Math.random() - 0.5) * 16) + 'px';
            scene.appendChild(p);
            const dx = (Math.random() - 0.5) * 150;
            const dy = -(4 + Math.random() * 14);
            const dur = 900 + Math.random() * 900;
            p.animate([
                { transform: 'translate(0,0) scale(0.5)', opacity: 0.85 },
                { transform: `translate(${dx}px, ${dy}px) scale(${1.8 + Math.random()})`, opacity: 0 }
            ], { duration: dur, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => p.remove();
        }
    },

    startSmokeRain() {
        if (this._smokeTimer) return;
        this._smokeTimer = setInterval(() => {
            const scene = document.getElementById('pad-scene');
            if (!scene || !document.querySelector('.pad-scene.quaking, .pad-scene.liftoff')) {
                // 仍在点火阶段也继续
            }
            const base = document.querySelector('.pad-base');
            if (!base) return;
            const rect = base.getBoundingClientRect();
            const sceneRect = scene.getBoundingClientRect();
            this.emitSmoke(rect.left - sceneRect.left + rect.width / 2, rect.top - sceneRect.top + 6);
        }, 90);
    },

    stopSmokeRain() {
        if (this._smokeTimer) {
            clearInterval(this._smokeTimer);
            this._smokeTimer = null;
        }
    },

    // ── 组件库拖拽 → 发射台 ──
    setupDragDrop() {
        const list = document.getElementById('module-list');
        const stack = document.getElementById('rocket-assembly');
        if (!list || !stack) return;

        let dragId = null;

        list.addEventListener('dragstart', (e) => {
            const item = e.target.closest('.module-item');
            if (!item) return;
            dragId = item.dataset.id;
            e.dataTransfer.setData('text/plain', dragId);
            e.dataTransfer.effectAllowed = 'copy';
            item.classList.add('dragging');
        });
        list.addEventListener('dragend', (e) => {
            const item = e.target.closest('.module-item');
            if (item) item.classList.remove('dragging');
        });

        const stage = document.getElementById('stage');
        stage.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            stack.classList.add('drop-ready');
        });
        stage.addEventListener('dragleave', (e) => {
            if (!stage.contains(e.relatedTarget)) stack.classList.remove('drop-ready');
        });
        stage.addEventListener('drop', (e) => {
            e.preventDefault();
            stack.classList.remove('drop-ready');
            const id = e.dataTransfer.getData('text/plain') || dragId;
            if (id) RocketBuilder.addModule(id);
            dragId = null;
        });
    }
};
