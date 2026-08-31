// 火箭组装与状态管理 - 依赖 GameData, RocketCalculator, RocketUI, ConsoleAudio
const RocketBuilder = {
    modules: [],
    pilotSkill: 10,

    init() {
        this.modules = [];
        this.pilotSkill = 10;

        document.getElementById('pilot-skill').addEventListener('input', (e) => {
            let val = parseInt(e.target.value);
            if (isNaN(val)) val = 1;
            if (val < 1) val = 1;
            if (val > 20) val = 20;
            this.setPilotSkill(val);
        });
        document.getElementById('skill-dec').addEventListener('click', () => {
            this.setPilotSkill(Math.max(1, this.pilotSkill - 1));
        });
        document.getElementById('skill-inc').addEventListener('click', () => {
            this.setPilotSkill(Math.min(20, this.pilotSkill + 1));
        });
        document.getElementById('template-selector').addEventListener('change', (e) => {
            if (e.target.value) this.loadTemplate(e.target.value);
        });
        document.getElementById('reset-btn').addEventListener('click', () => {
            this.modules = [];
            RocketUI.render();
            RocketCalculator.calculate();
            RocketUI.toast('已清空全部组件', 'info');
            ConsoleAudio.play('click');
        });

        // 氧化剂与指挥站
        document.getElementById('oxidizer-type').addEventListener('change', () => {
            RocketCalculator.calculate();
            ConsoleAudio.play('click');
        });
        document.getElementById('mission-control-check').addEventListener('change', () => {
            RocketCalculator.calculate();
            ConsoleAudio.play('click');
        });

        // 键盘: Enter 发射
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !RocketLauncher.active && !RocketLauncher.busy
                && !e.target.closest('input, select, textarea, button')) {
                RocketLauncher.launch();
            }
            if ((e.key === 'm' || e.key === 'M') && !e.target.closest('input, select, textarea')) {
                ConsoleAudio.toggleMute();
            }
        });
    },

    addModule(moduleId) {
        let moduleData = null;
        for (const key in GameData.ENGINES) {
            if (GameData.ENGINES[key].id === moduleId) {
                moduleData = GameData.ENGINES[key];
                break;
            }
        }
        if (!moduleData) {
            moduleData = GameData.MODULES.find(m => m.id === moduleId);
        }
        if (!moduleData) {
            console.error("Module not found:", moduleId);
            return false;
        }

        if (moduleData.type === 'engine') {
            if (this.modules.some(m => m.type === 'engine')) {
                RocketUI.toast('火箭只能有一个引擎！', 'error');
                ConsoleAudio.play('deny');
                return false;
            }
        }
        const isCommand = moduleData.type === 'command';
        const isNosecone = moduleData.type === 'nosecone' || moduleData.isNosecone;
        if (isCommand) {
            if (this.modules.filter(m => m.type === 'command').length >= 1) {
                RocketUI.toast('火箭只能有一个指挥舱！', 'error');
                ConsoleAudio.play('deny');
                return false;
            }
        }
        if (isNosecone) {
            if (this.modules.filter(m => m.type === 'nosecone' || m.isNosecone).length >= 1) {
                RocketUI.toast('火箭只能有一个前锥！', 'error');
                ConsoleAudio.play('deny');
                return false;
            }
        }

        const instance = JSON.parse(JSON.stringify(moduleData));
        instance.uid = Date.now() + Math.random();
        this.modules.push(instance);
        this.sortModules();
        RocketUI.render();
        RocketCalculator.calculate();
        ConsoleAudio.play('add');
        return true;
    },

    removeModule(uid) {
        this.modules = this.modules.filter(m => m.uid !== uid);
        RocketUI.render();
        RocketCalculator.calculate();
        ConsoleAudio.play('remove');
    },

    sortModules() {
        this.modules.sort((a, b) => {
            if (a.type === 'engine') return -1;
            if (b.type === 'engine') return 1;
            const isNoseA = a.type === 'nosecone' || a.isNosecone;
            const isNoseB = b.type === 'nosecone' || b.isNosecone;
            if (isNoseA && !isNoseB) return 1;
            if (!isNoseA && isNoseB) return -1;
            return 0;
        });
    },

    loadTemplate(templateName) {
        this.modules = [];
        const templates = {
            "starter": ["CO2Engine", "SoloSpacefarerNosecone"],
            "steam": [
                "SteamEngine",
                "RoboMinerModule",
                "LargeCargoBay",
                "BasicNosecone"
            ],
            "petroleum": [
                "PetroleumEngine",
                "LargeLiquidFuelTank",
                "SpacefarerModule",
                "BatteryModule",
                "SmallSolidOxidizerTank",
                "SolarPanelModule",
                "SolarPanelModule",
                "BasicNosecone"
            ],
            "hydrogen_miner": [
                "HydrogenEngine",
                "LiquidOxidizerTank",
                "LargeLiquidFuelTank",
                "LargeLiquidFuelTank",
                "RoboMinerModule",
                "CargoBay",
                "LargeLiquidCargoBay",
                "Drillcone"
            ]
        };

        const list = templates[templateName];
        if (list) {
            list.forEach(id => this.addModule(id));
            RocketUI.toast('模板已加载', 'ok');
            ConsoleAudio.play('confirm');
        }
    },

    setPilotSkill(level) {
        this.pilotSkill = parseInt(level);
        document.getElementById('pilot-skill').value = this.pilotSkill;
        RocketCalculator.calculate();
    }
};

// 发射流程
const RocketLauncher = {
    active: false,
    busy: false,

    canLaunch(result) {
        if (!result) return { ok: false, reason: '没有可发射的火箭' };
        if (RocketBuilder.modules.length === 0) return { ok: false, reason: '发射台上没有火箭' };
        const errors = result.messages.filter(m => m.type === 'error');
        if (errors.length > 0) return { ok: false, reason: errors[0].text };
        if (!result.engineReady || result.range <= 0) return { ok: false, reason: '引擎未就绪（检查燃料/氧化剂）' };
        return { ok: true };
    },

    launch() {
        if (this.active || this.busy) return;
        const result = RocketCalculator.lastResult || RocketCalculator.calculate();
        const check = this.canLaunch(result);
        if (!check.ok) {
            RocketUI.toast(check.reason, 'error');
            ConsoleAudio.play('deny');
            return;
        }
        this.active = true;
        this.busy = true;
        ConsoleAudio.play('countdown');
        RocketUI.runCountdown(() => {
            RocketUI.doLiftoff(result, () => {
                this.active = false;
                this.busy = false;
            });
        });
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RocketBuilder, RocketLauncher };
    globalThis.RocketBuilder = RocketBuilder;
    globalThis.RocketLauncher = RocketLauncher;
}
