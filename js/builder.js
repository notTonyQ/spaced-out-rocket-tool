// 依赖 GameData, RocketUI, RocketCalculator (globals)
const RocketBuilder = {
    modules: [], // Array of objects
    pilotSkill: 10, // Default to 10

    init() {
        this.modules = [];
        this.pilotSkill = 10;
        // Updated to listen for 'input' on number field too for immediate feedback
        document.getElementById('pilot-skill').addEventListener('input', (e) => {
            let val = parseInt(e.target.value);
            if (isNaN(val)) val = 1;
            if (val < 1) val = 1;
            if (val > 20) val = 20;
            this.setPilotSkill(val);
        });
        document.getElementById('template-selector').addEventListener('change', (e) => {
            if (e.target.value) this.loadTemplate(e.target.value);
        });
        document.getElementById('reset-btn').addEventListener('click', () => {
            this.modules = [];
            RocketUI.render();
            RocketCalculator.calculate();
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
                alert("火箭只能有一个引擎！");
                return false;
            }
        }
        const isCommand = moduleData.type === 'command';
        const isNosecone = moduleData.type === 'nosecone' || moduleData.isNosecone;
        if (isCommand) {
            const existingCommand = this.modules.filter(m => m.type === 'command');
            if (existingCommand.length >= 1) {
                alert("火箭只能有一个指挥舱！");
                return false;
            }
        }
        if (isNosecone) {
             const existingNose = this.modules.filter(m => m.type === 'nosecone' || m.isNosecone);
             if (existingNose.length >= 1) {
                 alert("火箭只能有一个前锥！");
                 return false;
             }
        }

        const instance = JSON.parse(JSON.stringify(moduleData));
        instance.uid = Date.now() + Math.random();
        this.modules.push(instance);
        this.sortModules();
        RocketUI.render();
        RocketCalculator.calculate();
        return true;
    },

    removeModule(uid) {
        this.modules = this.modules.filter(m => m.uid !== uid);
        RocketUI.render();
        RocketCalculator.calculate();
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
        }
    },

    setPilotSkill(level) {
        this.pilotSkill = parseInt(level);
        RocketCalculator.calculate();
    }
};
