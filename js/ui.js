const RocketUI = {
    init() {
        this.renderModuleList();
        this.setupSearch();
        RocketBuilder.init();
        this.render();
    },

    renderModuleList() {
        const list = document.getElementById('module-list');
        list.innerHTML = '';

        const groups = {
            "engine": "动力引擎",
            "fuel": "燃料存储",
            "oxidizer": "氧化剂舱",
            "cargo": "货物运输",
            "utility": "功能组件",
            "command": "指挥中心",
            "nosecone": "火箭前锥"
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
        allModules.forEach((mod, index) => {
            if (mod.type !== lastType) {
                const header = document.createElement('div');
                header.className = 'panel-header small-header';
                header.innerHTML = `<span class="panel-title" style="font-size: 0.8rem; color: #aaa;">${groups[mod.type] || mod.type}</span>`;
                header.style.padding = '10px 16px';
                list.appendChild(header);
                lastType = mod.type;
            }

            const div = document.createElement('div');
            div.className = `module-item type-${mod.type}`; // Add type class here for CSS coloring
            div.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 1rem; font-weight: bold;">${mod.name}</span>
                    <span style="font-size: 0.8rem; color: #888;">负担:${mod.burden} | 高度:${mod.height}</span>
                </div>
            `;
            div.onclick = () => {
                if(RocketBuilder.addModule(mod.id)) {
                    this.playFeedback('add');
                }
            };
            list.appendChild(div);
        });
    },

    setupSearch() {
        const box = document.getElementById('search-box');
        box.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const items = document.querySelectorAll('.module-item');
            const headers = document.querySelectorAll('.small-header');
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(term) ? 'block' : 'none';
            });
            headers.forEach(h => h.style.display = term ? 'none' : 'block');
        });
    },

    render() {
        const container = document.getElementById('rocket-assembly');
        container.innerHTML = '';

        RocketBuilder.modules.forEach((mod, index) => {
            const el = document.createElement('div');
            el.className = `rocket-module type-${mod.type}`;
            el.innerHTML = `
                <div class="mod-display-name">${mod.name}</div>
                <div class="mod-stats">高度:${mod.height} 负担:${mod.burden}</div>
            `;
            
            const btn = document.createElement('button');
            btn.className = 'remove-btn';
            btn.innerHTML = '×';
            btn.style.cssText = 'position: absolute; top: 5px; right: 5px; background: #c0392b; color: white; border: none; cursor: pointer; padding: 2px 6px; font-weight: bold;';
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
            ph.className = 'placeholder-msg';
            ph.style.cssText = 'color: #333; font-size: 1.2rem; margin-top: 50px;';
            ph.textContent = '请从左侧点击添加组件...';
            container.appendChild(ph);
        }
    },

    playFeedback(type) {
        const assembly = document.querySelector('.assembly-area');
        assembly.classList.add('flash-' + type);
        setTimeout(() => assembly.classList.remove('flash-' + type), 200);
    },

    animateValue(id, start, end, duration, suffix = '', decimals = 1) {
        const obj = document.getElementById(id);
        if (!obj) return;
        
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const val = (progress * (end - start) + start);
            obj.textContent = val.toFixed(decimals) + suffix;
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    RocketUI.init();
});
