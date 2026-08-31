// 游戏数据定义 - 基于 Wiki 修正 (眼冒金星 DLC)
const GameData = {
    // 氧化剂效率系数
    OXIDIZER_EFFICIENCY: {
        "Fertilizer": 1,
        "Oxylite": 2,
        "Liquid Oxygen": 4
    },
    
    // 引擎基础数据
    ENGINES: {
        "CO2": {
            id: "CO2Engine",
            name: "二氧化碳引擎",
            type: "engine",
            power: 23,
            burden: 3,
            height: 2,
            quality: 200,
            fuelType: "二氧化碳",
            fuelCapacity: 100,
            efficiency: 16.7,
            requiresOxidizer: false,
            maxHeight: 10,
            powerOutput: 0
        },
        "Sugar": {
            id: "SugarEngine",
            name: "糖素引擎",
            type: "engine",
            power: 16,
            burden: 1,
            height: 3,
            quality: 200,
            fuelType: "蔗糖",
            fuelCapacity: 450,
            efficiency: 75,
            requiresOxidizer: false,
            maxHeight: 16,
            powerOutput: 60
        },
        "Steam": {
            id: "SteamEngine",
            name: "蒸汽引擎",
            type: "engine",
            power: 27,
            burden: 15,
            height: 5,
            quality: 2000,
            fuelType: "蒸汽",
            fuelCapacity: 150,
            efficiency: 15,
            requiresOxidizer: false,
            maxHeight: 25,
            powerOutput: 600
        },
        "SmallPetroleum": {
            id: "SmallPetroleumEngine",
            name: "小型石油引擎",
            type: "engine",
            power: 31,
            burden: 5,
            height: 4,
            quality: 400,
            fuelType: "石油/乙醇",
            fuelCapacity: 450,
            efficiency: 45,
            requiresOxidizer: true,
            maxHeight: 20,
            powerOutput: 240
        },
        "Petroleum": {
            id: "PetroleumEngine",
            name: "石油引擎",
            type: "engine",
            power: 48,
            burden: 6,
            height: 5,
            quality: 500,
            fuelType: "石油/乙醇",
            fuelCapacity: 0, 
            efficiency: 90,
            requiresOxidizer: true,
            maxHeight: 35,
            powerOutput: 480
        },
        "Biodiesel": { 
            id: "BiodieselEngine",
            name: "生物柴油引擎", 
            type: "engine",
            power: 31,
            burden: 7,
            height: 5,
            quality: 500,
            fuelType: "生物柴油",
            fuelCapacity: 0, 
            efficiency: 69.25,
            requiresOxidizer: true,
            maxHeight: 35,
            powerOutput: 640
        },
        "Radbolt": {
            id: "RadboltEngine",
            name: "辐射粒子引擎",
            type: "engine",
            power: 34,
            burden: 5,
            height: 5,
            quality: 500,
            fuelType: "辐射粒子",
            fuelCapacity: 4000, 
            efficiency: 200,
            requiresOxidizer: false,
            maxHeight: 20,
            powerOutput: 0
        },
        "Hydrogen": {
            id: "HydrogenEngine",
            name: "液氢引擎",
            type: "engine",
            power: 55,
            burden: 7,
            height: 5,
            quality: 800,
            fuelType: "液氢",
            fuelCapacity: 0,
            efficiency: 56.25,
            requiresOxidizer: true,
            maxHeight: 35,
            powerOutput: 600
        }
    },

    // 舱块定义
    MODULES: [
        { id: "LargeLiquidFuelTank", name: "大型液缸燃料舱", type: "fuel", burden: 5, height: 5, quality: 500, capacity: 900, content: "fuel" },
        { id: "SmallSolidOxidizerTank", name: "小型固体氧化剂舱", type: "oxidizer", burden: 2, height: 2, quality: 200, capacity: 450, content: "solid_oxidizer" },
        { id: "LargeSolidOxidizerTank", name: "大型固体氧化剂舱", type: "oxidizer", burden: 5, height: 5, quality: 500, capacity: 900, content: "solid_oxidizer" },
        { id: "LiquidOxidizerTank", name: "液体氧化剂舱", type: "oxidizer", burden: 5, height: 2, quality: 200, capacity: 450, content: "liquid_oxidizer" },
        
        { id: "CargoBay", name: "货舱 (固体)", type: "cargo", burden: 4, height: 3, quality: 1000, capacity: 12000 },
        { id: "LargeCargoBay", name: "大型货舱 (固体)", type: "cargo", burden: 6, height: 5, quality: 2000, capacity: 27000 },
        { id: "LiquidCargoBay", name: "液缸货舱", type: "cargo", burden: 3, height: 3, quality: 1000, capacity: 9000 },
        { id: "LargeLiquidCargoBay", name: "大型液缸货舱", type: "cargo", burden: 5, height: 5, quality: 2000, capacity: 27000 },
        { id: "GasCargoBay", name: "气罐货舱", type: "cargo", burden: 2, height: 3, quality: 1000, capacity: 3600 },
        { id: "LargeGasCargoBay", name: "大型气罐货舱", type: "cargo", burden: 4, height: 5, quality: 2000, capacity: 11000 },
        
        { id: "OrbitalCargoModule", name: "环轨货舱", type: "utility", burden: 4, height: 2, quality: 400 },
        { id: "ScoutModule", name: "侦察舱", type: "utility", burden: 4, height: 3, quality: 200 },
        { id: "PioneerModule", name: "先锋舱", type: "utility", burden: 4, height: 3, quality: 200 },
        { id: "CartographicModule", name: "制图舱", type: "utility", burden: 3, height: 5, quality: 200 },
        { id: "BatteryModule", name: "蓄电池舱", type: "utility", burden: 2, height: 2, quality: 200 },
        { id: "SolarPanelModule", name: "太阳能舱", type: "utility", burden: 1, height: 1, quality: 200, isSolar: true },
        { id: "ArtifactTransportModule", name: "工艺品运输舱", type: "utility", burden: 3, height: 1, quality: 200 },
        { id: "CritterCargoBay", name: "小动物货舱", type: "utility", burden: 1, height: 1, quality: 200 },
        { id: "ResearchModule", name: "研究舱", type: "utility", burden: 3, height: 2, quality: 200 },
        { id: "RoboMinerModule", name: "机器驾驶舱", type: "command", burden: 4, height: 4, quality: 400 },

        { id: "SoloSpacefarerNosecone", name: "单太空员前锥", type: "command", burden: 3, height: 3, quality: 500, isNosecone: true },
        { id: "SpacefarerModule", name: "太空员舱", type: "command", burden: 6, height: 4, quality: 1000, isNosecone: false },

        { id: "BasicNosecone", name: "基础前锥", type: "nosecone", burden: 2, height: 2, quality: 200 },
        { id: "Drillcone", name: "钻头前锥", type: "nosecone", burden: 2, height: 4, quality: 500 }
    ]
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameData;
    globalThis.GameData = GameData;
}
