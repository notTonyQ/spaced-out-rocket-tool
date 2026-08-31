// 火箭计算核心单元测试 - node tests/calculator.test.js
const assert = require('assert');
const GameData = require('../js/data.js');
const RocketCalculator = require('../js/calculator.js');

// 极简测试框架
let passed = 0, failed = 0;
const failures = [];
function test(name, fn) {
    try { fn(); passed++; console.log(`  ✓ ${name}`); }
    catch (e) { failed++; failures.push({ name, e }); console.error(`  ✗ ${name}\n    ${e.message}`); }
}
function approx(a, b, eps = 0.01) { assert.ok(Math.abs(a - b) < eps, `expected ${a} ≈ ${b}`); }

const byId = (id) => {
    for (const k in GameData.ENGINES) if (GameData.ENGINES[k].id === id) return GameData.ENGINES[k];
    return GameData.MODULES.find(m => m.id === id);
};
const inst = (id) => JSON.parse(JSON.stringify(byId(id)));

const OPTS = (over = {}) => ({ oxidizerType: 'Fertilizer', missionControlActive: false, pilotSkill: 10, ...over });

console.log('\n══ 空配置 ══');
test('空配置: 全零且无错误', () => {
    const r = RocketCalculator.compute([], OPTS());
    assert.strictEqual(r.totalHeight, 0);
    assert.strictEqual(r.range, 0);
    assert.strictEqual(r.speed, 0);
    assert.strictEqual(r.messages.length, 0);
});

console.log('\n══ 二氧化碳新手箭 (无需氧化剂) ══');
// CO2 引擎: fuelCapacity=100, efficiency=16.7, power=23, burden=3, height=2, maxHeight=10
test('CO2 + 单太空员前锥: 航程 = 100/16.7 ≈ 5.99', () => {
    const mods = [inst('CO2Engine'), inst('SoloSpacefarerNosecone')];
    const r = RocketCalculator.compute(mods, OPTS());
    approx(r.range, 100 / 16.7, 0.005);
    // burden = 3(engine) + 3(nosecone) = 6; speed = 23/6 * (1 + 10*0.025)
    approx(r.speed, (23 / 6) * 1.25, 0.005);
    assert.strictEqual(r.messages.length, 0);
    assert.strictEqual(r.engineReady, true);
});

test('CO2 技能加成线性: skill 20 → speed 更高', () => {
    const mods = [inst('CO2Engine'), inst('SoloSpacefarerNosecone')];
    const r10 = RocketCalculator.compute(mods, OPTS({ pilotSkill: 10 }));
    const r20 = RocketCalculator.compute(mods, OPTS({ pilotSkill: 20 }));
    approx(r20.speed, r10.speed * 1.5 / 1.25, 0.01);
});

console.log('\n══ 石油箭 (需要氧化剂) ══');
// Petroleum: efficiency=90, fuelCapacity=0, power=48
test('石油引擎无燃料舱: 航程 0', () => {
    const mods = [inst('PetroleumEngine'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS());
    assert.strictEqual(r.range, 0);
    assert.ok(r.messages.some(m => m.text.includes('缺少氧化剂')));
});

test('石油 + 大液缸(900) + 小固体氧舱(450, 肥料1x): min(900, 450) / 90 = 5', () => {
    const mods = [inst('PetroleumEngine'), inst('LargeLiquidFuelTank'), inst('SmallSolidOxidizerTank'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Fertilizer' }));
    approx(r.range, 450 / 90, 0.005);
});

test('同上换氧石(2x): min(900, 900) / 90 = 10', () => {
    const mods = [inst('PetroleumEngine'), inst('LargeLiquidFuelTank'), inst('SmallSolidOxidizerTank'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Oxylite' }));
    approx(r.range, 900 / 90, 0.005);
});

test('氧化剂充足时不再限制航程: 2x大液缸(1800) + 大氧舱(900)氧石 → min(1800, 1800)/90 = 20', () => {
    const mods = [inst('PetroleumEngine'), inst('LargeLiquidFuelTank'), inst('LargeLiquidFuelTank'), inst('LargeSolidOxidizerTank'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Oxylite' }));
    approx(r.range, 20, 0.005);
    assert.ok(!r.messages.some(m => m.text.includes('氧化剂不足')));
});

test('液体氧化剂只认液氧舱: 石油+液氧舱450+液氧(4x) → min(900,1800)/90 = 10', () => {
    const mods = [inst('PetroleumEngine'), inst('LargeLiquidFuelTank'), inst('LiquidOxidizerTank'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Liquid Oxygen' }));
    approx(r.range, 900 / 90, 0.005);
});

test('液氧模式下固体氧舱不计数', () => {
    const mods = [inst('PetroleumEngine'), inst('LargeLiquidFuelTank'), inst('SmallSolidOxidizerTank'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Liquid Oxygen' }));
    assert.strictEqual(r.oxidizerCapacity, 0);
    assert.strictEqual(r.range, 0);
});

console.log('\n══ 加成体系 ══');
test('航天指挥站 +20%', () => {
    const mods = [inst('CO2Engine'), inst('SoloSpacefarerNosecone')];
    const mc = RocketCalculator.compute(mods, OPTS({ missionControlActive: true }));
    approx(mc.miscBonus, 0.2, 0.001);
    // burden=6, power=23 → 23/6 * 1.45
    approx(mc.speed, (23 / 6) * 1.45, 0.01);
});

test('仅机器驾驶: 技能视为 0', () => {
    const mods = [inst('SteamEngine'), inst('RoboMinerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ pilotSkill: 15 }));
    assert.strictEqual(r.skill, 0);
    approx(r.pilotBonus, 0, 0.001);
    assert.ok(r.messages.some(m => m.text.includes('机器驾驶')));
});

test('双驾驶 (机器+太空员舱): +50% 且技能保留', () => {
    const mods = [inst('SteamEngine'), inst('RoboMinerModule'), inst('SpacefarerModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS({ pilotSkill: 10 }));
    approx(r.miscBonus, 0.5, 0.001);
    approx(r.pilotBonus, 0.25, 0.001);
});

console.log('\n══ 结构与载重 ══');
test('高度限制警告: CO2 maxHeight=10, 造 11 高', () => {
    // CO2(2) + 前锥(3) + 3x 蓄电池(2+2+2) = 11
    const mods = [inst('CO2Engine'), inst('SoloSpacefarerNosecone'), inst('BatteryModule'), inst('BatteryModule'), inst('BatteryModule')];
    const r = RocketCalculator.compute(mods, OPTS());
    assert.strictEqual(r.totalHeight, 11);
    assert.ok(r.messages.some(m => m.type === 'warn' && m.text.includes('高度超出')));
});

test('发电统计: 蒸汽(600) + 2x太阳能(60x2)', () => {
    const mods = [inst('SteamEngine'), inst('RoboMinerModule'), inst('SolarPanelModule'), inst('SolarPanelModule'), inst('BasicNosecone')];
    const r = RocketCalculator.compute(mods, OPTS());
    assert.strictEqual(r.powerEngine, 600);
    assert.strictEqual(r.powerSolar, 120);
});

test('载重分类: 固体/液体/气体', () => {
    const mods = [
        inst('HydrogenEngine'), inst('LiquidOxidizerTank'), inst('LargeLiquidFuelTank'),
        inst('RoboMinerModule'), inst('CargoBay'), inst('LargeLiquidCargoBay'), inst('LargeGasCargoBay'), inst('Drillcone')
    ];
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Liquid Oxygen' }));
    assert.strictEqual(r.cargoSolid, 12000);
    assert.strictEqual(r.cargoLiquid, 27000);
    assert.strictEqual(r.cargoGas, 11000);
});

test('质量汇总含燃料舱容量与内置燃料', () => {
    const mods = [inst('CO2Engine'), inst('SoloSpacefarerNosecone')];
    const r = RocketCalculator.compute(mods, OPTS());
    // 200(engine) + 500(nosecone) + 100(内置燃料)
    assert.strictEqual(r.totalMass, 800);
});

console.log('\n══ 缺件检查 ══');
test('只有引擎: 报缺指挥舱+前锥', () => {
    const r = RocketCalculator.compute([inst('CO2Engine')], OPTS());
    const errs = r.messages.filter(m => m.type === 'error').map(m => m.text).join();
    assert.ok(errs.includes('指挥舱') && errs.includes('前锥'));
});

test('没有引擎但有空架子: 报缺引擎', () => {
    const r = RocketCalculator.compute([inst('BasicNosecone')], OPTS());
    assert.ok(r.messages.some(m => m.type === 'error' && m.text.includes('缺少引擎')));
});

console.log('\n══ 模板回归 (原版 4 预设) ══');
const TEMPLATES = {
    starter: ["CO2Engine", "SoloSpacefarerNosecone"],
    steam: ["SteamEngine", "RoboMinerModule", "LargeCargoBay", "BasicNosecone"],
    petroleum: ["PetroleumEngine", "LargeLiquidFuelTank", "SpacefarerModule", "BatteryModule", "SmallSolidOxidizerTank", "SolarPanelModule", "SolarPanelModule", "BasicNosecone"],
    hydrogen_miner: ["HydrogenEngine", "LiquidOxidizerTank", "LargeLiquidFuelTank", "LargeLiquidFuelTank", "RoboMinerModule", "CargoBay", "LargeLiquidCargoBay", "Drillcone"]
};

test('新手模板: 无错误', () => {
    const mods = TEMPLATES.starter.map(inst);
    const r = RocketCalculator.compute(mods, OPTS());
    assert.strictEqual(r.messages.length, 0);
    approx(r.range, 100 / 16.7, 0.005);
});

test('蒸汽货运模板: 仅机器驾驶, 航程 10, 无错误', () => {
    const mods = TEMPLATES.steam.map(inst);
    const r = RocketCalculator.compute(mods, OPTS());
    assert.strictEqual(r.messages.length, 1); // 仅机器驾驶提示
    approx(r.range, 150 / 15, 0.005);
});

test('石油探索模板 (氧石): 航程 10, 高度合规', () => {
    const mods = TEMPLATES.petroleum.map(inst);
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Oxylite' }));
    assert.strictEqual(r.messages.length, 0);
    approx(r.range, 10, 0.005);
    assert.ok(r.totalHeight <= 35);
});

test('液氢挖矿模板 (液氧): 航程 = min(1800, 1800)/56.25 = 32', () => {
    const mods = TEMPLATES.hydrogen_miner.map(inst);
    const r = RocketCalculator.compute(mods, OPTS({ oxidizerType: 'Liquid Oxygen' }));
    // 仅机器驾驶提示（与原版行为一致）
    assert.strictEqual(r.messages.length, 1);
    assert.ok(r.messages[0].text.includes('机器驾驶'));
    approx(r.range, 32, 0.005);
});

console.log(`\n═══ 结果: ${passed} 通过, ${failed} 失败 ═══`);
if (failed > 0) { failures.forEach(f => console.error(`FAIL: ${f.name}`)); process.exit(1); }
