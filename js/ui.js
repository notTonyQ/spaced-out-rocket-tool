// UI 渲染与交互 - 依赖 GameData, RocketBuilder, RocketCalculator, ConsoleAudio, ConsoleFX
const RocketUI = {
    clockTimer: null,
    logStamp: 0,

    init() {
        this.renderModuleList();
        this.setupSearch();
        RocketBuilder.init();
        ConsoleFX.setupDragDrop();
        this.startClock();
        this.render();
        RocketCalculator.calculate();

        document.getElementById('mute-btn').addEventListener('click', () => {
            ConsoleAudio.resume();
            ConsoleAudio.toggleMute();
        });
        document.getElementById('report-close').addEventListener('click', () => this.closeReport());

        // 首次交互解锁音频
        const unlock = () => { ConsoleAudio.resume(); document.removeEventListener('pointerdown', unlock); };
        document.addEventListener('pointerdown', unlock);
    },

    // ── 组件库 ──
    renderModuleList() {
        const list = document.getElementById('module-list');
        list.innerHTML = '';

        const groups = {
            "engine": "动力引擎 ENGINE",
            "fuel": "燃料存储 FUEL",
            "oxidizer": "氧化剂舱 OXIDIZER",
            "cargo": "货物运输 CARGO",
            "utility": "功能组件 UTILITY",
            "command": "指挥中心 COMMAND",
            "nosecone": "火箭前锥 NOSECONE"
        };

        const allModules = [];
        for (const key in GameData.ENGINES) {
            allModules.push(GameData.ENGINES[key]);
        }
        allModules.push(...GameData.MODULES);

        allModules.sort((a, b) => {
            if (a.type !== b.type) return a.type.localeCompare(b.type);
            return a.name.localeCompare(b.name);
        });

        let lastType = null;
        let delay = 0;
        allModules.forEach((mod) => {
            if (mod.type !== lastType) {
                const header = document.createElement('div');
                header.className = 'lib-group-head';
                header.dataset.groupFor = mod.type;
                header.innerHTML = `<span>${groups[mod.type] || mod.type}</span>`;
                list.appendChild(header);
                lastType = mod.type;
                delay = 0;
            }

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `module-item mc-${mod.type}`;
            btn.dataset.id = mod.id;
            btn.draggable = true;
            btn.style.animationDelay = Math.min(delay * 22, 300) + 'ms';
            delay++;
            btn.setAttribute('role', 'listitem');
            btn.title = mod.desc || mod.name;
            btn.innerHTML = `
                <div class="mi-name-row">
                    <span class="mi-name">${mod.name}</span>
                    ${mod.fuelCapacity ? `<span class="mi-tag">自载 ${mod.fuelCapacity}kg</span>` : ''}
                </div>
                <div class="mi-stats">
                    <span class="mi-stat">负担 <b>${mod.burden}</b></span>
                    <span class="mi-stat">高度 <b>${mod.height}</b></span>
                    ${mod.capacity ? `<span class="mi-stat">容量 <b>${(mod.capacity / 1000).toLocaleString()}t</b></span>` : ''}
                    ${mod.powerOutput ? `<span class="mi-stat">发电 <b>${mod.powerOutput}W</b></span>` : ''}
                    ${mod.maxHeight ? `<span class="mi-stat">限高 <b>${mod.maxHeight}</b></span>` : ''}
                </div>
            `;
            btn.onclick = () => {
                if (RocketBuilder.addModule(mod.id)) {
                    this.playFeedback('add');
                }
            };
            list.appendChild(btn);
        });
    },

    setupSearch() {
        const box = document.getElementById('search-box');
        box.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const items = document.querySelectorAll('.module-item');
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = (!term || text.includes(term)) ? 'block' : 'none';
            });
            document.querySelectorAll('.lib-group-head').forEach(h => { h.style.display = term ? 'none' : 'flex'; });
        });
    },

    // ── 火箭渲染 ──
    render() {
        const container = document.getElementById('rocket-assembly');
        container.innerHTML = '';

        RocketBuilder.modules.forEach((mod, index) => {
            const el = document.createElement('div');
            el.className = `rocket-module type-${mod.type}`;
            el.style.animationDelay = Math.min(index * 30, 240) + 'ms';
            el.setAttribute('role', 'listitem');

            // 燃料/氧化剂液位条
            if (mod.type === 'fuel' || mod.type === 'oxidizer' || (mod.type === 'engine' && mod.fuelCapacity)) {
                const lvl = document.createElement('div');
                lvl.className = 'rm-level';
                lvl.innerHTML = `<i style="--lvl:${mod.type === 'engine' ? 55 : 70}%"></i>`;
                el.appendChild(lvl);
            }

            const name = document.createElement('div');
            name.className = 'rm-name';
            name.textContent = mod.name;
            el.appendChild(name);

            const stats = document.createElement('div');
            stats.className = 'rm-stats';
            const parts = [`h${mod.height}`, `b${mod.burden}`];
            if (mod.capacity) parts.push(`${(mod.capacity / 1000).toLocaleString()}t`);
            if (mod.powerOutput) parts.push(`${mod.powerOutput}W`);
            stats.textContent = parts.join(' · ');
            el.appendChild(stats);

            const btn = document.createElement('button');
            btn.className = 'remove-btn';
            btn.innerHTML = '✕';
            btn.title = '移除组件';
            btn.onclick = (e) => {
                e.stopPropagation();
                RocketBuilder.removeModule(mod.uid);
                this.playFeedback('remove');
            };
            el.appendChild(btn);

            container.appendChild(el);
        });

        if (RocketBuilder.modules.length === 0) {
            const ph = document.createElement('div');
            ph.className = 'stack-empty';
            ph.innerHTML = `
                <div class="empty-glyph">🛰️</div>
                <div class="empty-txt">发射台清空 · 等待装配</div>
                <div class="empty-sub">点击或拖拽左侧组件开始建造你的火箭</div>
            `;
            container.appendChild(ph);
        }

        // 组件计数
        document.getElementById('foot-module-count').textContent = `组件 ${RocketBuilder.modules.length}`;
    },

    playFeedback(type) {
        const assembly = document.querySelector('.stage');
        if (!assembly) return;
        assembly.classList.remove('flash-add', 'flash-remove');
        void assembly.offsetWidth;
    },

    // ── 任务日志 ──
    appendLog(container, level, text) {
        const line = document.createElement('div');
        line.className = `log-line lvl-${level}`;
        const t = document.createElement('span');
        t.className = 'log-t';
        t.textContent = `[${String(++this.logStamp).padStart(3, '0')}]`;
        const msg = document.createElement('span');
        msg.className = 'log-msg';
        msg.textContent = text;
        line.appendChild(t);
        line.appendChild(msg);
        container.appendChild(line);
    },

    setHudStatus(r) {
        const hud = document.getElementById('hud-status');
        if (!hud) return;
        hud.classList.remove('armed', 'error');
        if (RocketBuilder.modules.length === 0) {
            hud.textContent = '系统待命 STANDBY';
        } else if (r.messages.some(m => m.type === 'error')) {
            hud.textContent = '配置错误 ERROR';
            hud.classList.add('error');
        } else if (r.messages.some(m => m.type === 'warn')) {
            hud.textContent = '带伤上阵 CAUTION';
        } else {
            hud.textContent = '可以发射 GO FOR LAUNCH';
            hud.classList.add('armed');
        }
    },

    // ── 仪表盘 ──
    setGauge(arcId, value, max) {
        const arc = document.getElementById(arcId);
        if (!arc) return;
        const pct = Math.max(0, Math.min(value / max, 1));
        arc.style.strokeDashoffset = String(157 - 157 * pct);
    },

    // ── 顶部时钟 ──
    startClock() {
        const el = document.getElementById('hud-clock');
        if (!el) return;
        const tick = () => {
            const now = new Date();
            const p = (n) => String(n).padStart(2, '0');
            el.textContent = `T+${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}`;
        };
        tick();
        this.clockTimer = setInterval(tick, 1000);
    },

    // ── Toast ──
    toast(text, type = 'info') {
        const rack = document.getElementById('toast-rack');
        if (!rack) return;
        const t = document.createElement('div');
        t.className = `toast t-${type}`;
        const glyph = { error: '✕', warn: '⚠', ok: '✓', info: '▸' }[type] || '▸';
        t.innerHTML = `<span class="t-glyph">${glyph}</span><span>${text}</span>`;
        rack.appendChild(t);
        setTimeout(() => {
            t.classList.add('out');
            setTimeout(() => t.remove(), 320);
        }, 2400);
    },

    // ── 数值动画 ──
    animateValue(id, start, end, duration, suffix = '', decimals = 1) {
        const obj = document.getElementById(id);
        if (!obj) return;

        let startTimestamp = null;
        const from = Number(start) || 0;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const val = (eased * (end - from) + from);
            obj.textContent = val.toFixed(decimals) + suffix;
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    },

    // ── 倒计时 + 发射 ──
    runCountdown(onZero) {
        const overlay = document.getElementById('countdown');
        const num = document.getElementById('count-num');
        overlay.classList.add('active');
        let n = 5;

        const tick = () => {
            if (n <= 0) {
                num.textContent = '点火';
                ConsoleAudio.play('beep-final');
                setTimeout(() => {
                    overlay.classList.remove('active');
                    onZero();
                }, 650);
                return;
            }
            num.textContent = n;
            ConsoleAudio.play('beep');
            n--;
            setTimeout(tick, 850);
        };
        tick();
    },

    doLiftoff(result, onDone) {
        const scene = document.getElementById('pad-scene');
        const stage = document.getElementById('stage');

        // 点火
        scene.classList.add('launching', 'quaking');
        stage.classList.add('quaking');
        document.getElementById('flame').classList.add('lit');
        ConsoleAudio.play('ignite');
        ConsoleFX.startSmokeRain();
        this.setHudStatusLaunch();

        // 摇晃后升空
        setTimeout(() => {
            scene.classList.add('liftoff');
        }, 1400);

        // 上升结束 → 报告
        setTimeout(() => {
            ConsoleFX.stopSmokeRain();
            scene.classList.remove('launching', 'quaking', 'liftoff');
            stage.classList.remove('quaking');
            document.getElementById('flame').classList.remove('lit');
            this.showReport(result);
            onDone && onDone();
        }, 4600);
    },

    setHudStatusLaunch() {
        const hud = document.getElementById('hud-status');
        if (hud) {
            hud.classList.remove('error');
            hud.classList.add('armed');
            hud.textContent = '发射! LIFTOFF!';
        }
    },

    // ── 任务报告 ──
    showReport(result) {
        const overlay = document.getElementById('report');
        document.getElementById('report-range').textContent = result.range.toFixed(2);
        document.getElementById('report-speed').textContent = result.speed.toFixed(2);
        document.getElementById('report-height').textContent = result.totalHeight;
        document.getElementById('report-burden').textContent = result.totalBurden;
        document.getElementById('report-fuel').textContent = Math.round(result.fuelCapacity).toLocaleString();
        document.getElementById('report-ox').textContent = Math.round(result.oxidizerCapacity).toLocaleString();
        document.getElementById('report-power').textContent = (result.powerEngine + result.powerSolar);

        // 评级
        const grade = this.gradeOf(result);
        const gradeEl = document.getElementById('report-grade');
        gradeEl.textContent = grade.label;
        gradeEl.className = `grade grade-${grade.label}`;

        const stamp = document.getElementById('report-stamp');
        const hasError = result.messages.some(m => m.type === 'error');
        const hasWarn = result.messages.some(m => m.type === 'warn');
        if (hasError) { stamp.textContent = 'NO-GO'; stamp.className = 'report-stamp no'; }
        else if (hasWarn) { stamp.textContent = 'CAUTION'; stamp.className = 'report-stamp caution'; }
        else { stamp.textContent = 'GO'; stamp.className = 'report-stamp go'; }

        overlay.classList.add('active');
        requestAnimationFrame(() => overlay.classList.add('visible'));
        ConsoleAudio.play('confirm');
    },

    gradeOf(r) {
        if (r.messages.some(m => m.type === 'error') || r.range <= 0) {
            return { label: 'D' };
        }
        if (r.range >= 30 && r.speed >= 8) return { label: 'S' };
        if (r.range >= 20 && r.speed >= 6) return { label: 'A' };
        if (r.range >= 12 && r.speed >= 4) return { label: 'B' };
        if (r.range >= 5) return { label: 'C' };
        return { label: 'D' };
    },

    closeReport() {
        const overlay = document.getElementById('report');
        overlay.classList.remove('visible');
        setTimeout(() => overlay.classList.remove('active'), 320);
        ConsoleAudio.play('click');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // 开机序列 → 主界面
    ConsoleFX.initStarfield();
    ConsoleFX.runBoot(() => {
        document.getElementById('app-shell').classList.add('ready');
        RocketUI.init();
        RocketUI.toast('控制台已就绪', 'ok');
    });
});
