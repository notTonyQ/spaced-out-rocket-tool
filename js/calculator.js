// 核心计算逻辑 - 公式与原版完全一致，纯函数可独立测试
// 依赖: GameData
const RocketCalculator = {
    lastValues: { mass: 0, range: 0, speed: 0 },

    // 纯计算：输入模块数组和选项，输出全部指标（不含 DOM 操作）
    compute(modules, opts) {
        const oxidizerType = opts.oxidizerType;
        const missionControlActive = opts.missionControlActive;
        let skill = opts.pilotSkill;

        let totalMass = 0;
        let totalBurden = 0;
        let totalHeight = 0;
        let fuelCapacity = 0;
        let oxidizerCapacity = 0;

        let cargoSolid = 0;
        let cargoLiquid = 0;
        let cargoGas = 0;

        let powerEngine = 0;
        let powerSolar = 0;

        let engine = null;
        let humanCommand = null;
        let roboCommand = null;
        let nosecone = null;

        modules.forEach(m => {
            totalMass += (m.quality || 0);
            totalBurden += (m.burden || 0);
            totalHeight += (m.height || 0);

            if (m.type === 'engine') {
                engine = m;
                powerEngine = m.powerOutput || 0;
            }

            if (m.id === 'RoboMinerModule') roboCommand = m;
            else if (m.type === 'command') humanCommand = m;

            if (m.type === 'nosecone' || m.isNosecone) nosecone = m;

            if (m.capacity) totalMass += m.capacity;

            if (m.type === 'cargo') {
                if (m.id.includes('LiquidCargo')) cargoLiquid += m.capacity;
                else if (m.id.includes('GasCargo')) cargoGas += m.capacity;
                else if (m.id.includes('CargoBay')) cargoSolid += m.capacity;
            }

            if (m.isSolar) {
                powerSolar += 60;
            }
        });

        let pilotBonus = 0;
        let miscBonus = 0;
        let multiPilotBonus = 0;

        if (roboCommand && !humanCommand) {
            skill = 0;
        } else if (roboCommand && humanCommand) {
            multiPilotBonus = 0.50;
        }

        const missionControlBonus = missionControlActive ? 0.20 : 0;

        pilotBonus = skill * 0.025;
        miscBonus = multiPilotBonus + missionControlBonus;

        if (engine) {
            if (engine.fuelCapacity > 0) {
                fuelCapacity += engine.fuelCapacity;
                totalMass += engine.fuelCapacity;
            } else {
                modules.forEach(m => {
                    if (m.type === 'fuel') fuelCapacity += (m.capacity || 0);
                });
            }

            if (engine.requiresOxidizer) {
                const isLiquidOxidizer = oxidizerType === 'Liquid Oxygen';
                modules.forEach(m => {
                    if (m.type === 'oxidizer') {
                        if (isLiquidOxidizer && m.content === 'liquid_oxidizer') oxidizerCapacity += m.capacity;
                        else if (!isLiquidOxidizer && m.content === 'solid_oxidizer') oxidizerCapacity += m.capacity;
                    }
                });
            }
        }

        const messages = [];
        if (!engine && modules.length > 0) messages.push({ type: 'error', text: "错误: 缺少引擎 (PROPULSION)" });
        if (!humanCommand && !roboCommand && modules.length > 0) messages.push({ type: 'error', text: "错误: 缺少指挥舱 (COMMAND)" });
        if (!nosecone && modules.length > 0) messages.push({ type: 'error', text: "错误: 缺少前锥 (NOSECONE)" });

        if (engine && totalHeight > engine.maxHeight) {
            messages.push({ type: 'warn', text: `警告: 高度超出引擎限制 (${totalHeight}/${engine.maxHeight})` });
        }

        if (roboCommand && !humanCommand) messages.push({ type: 'warn', text: "提示: 仅机器驾驶，驾驶员技能视为 0" });
        else if (roboCommand && humanCommand) messages.push({ type: 'warn', text: "提示: 双驾驶模式激活 (速度 +50%)" });

        let speed = 0;
        let range = 0;
        let engineReady = false;

        if (engine) {
            const safeBurden = Math.max(1, totalBurden);
            const totalMultiplier = 1 + pilotBonus + miscBonus;
            speed = (engine.power / safeBurden) * totalMultiplier;

            const efficiency = engine.efficiency;
            const oxPowerCoeff = GameData.OXIDIZER_EFFICIENCY[oxidizerType] || 1;

            if (engine.requiresOxidizer) {
                const oxidizerPotential = oxidizerCapacity * oxPowerCoeff;
                const effectiveFuel = Math.min(fuelCapacity, oxidizerPotential);
                if (oxidizerCapacity <= 0) {
                    messages.push({ type: 'warn', text: "提示: 缺少氧化剂" });
                    range = 0;
                } else {
                    if (oxidizerPotential < fuelCapacity) messages.push({ type: 'warn', text: "提示: 氧化剂不足，限制航程" });
                    range = effectiveFuel / efficiency;
                    engineReady = true;
                }
            } else {
                range = fuelCapacity / efficiency;
                engineReady = true;
            }
        }

        return {
            totalMass, totalBurden, totalHeight,
            fuelCapacity, oxidizerCapacity,
            cargoSolid, cargoLiquid, cargoGas,
            powerEngine, powerSolar,
            skill, pilotBonus, miscBonus,
            engine, nosecone, roboCommand, humanCommand,
            speed, range, messages, engineReady
        };
    },

    // 从 DOM 读取选项并计算，然后刷新 UI
    calculate() {
        const oxidizerType = document.getElementById('oxidizer-type').value;
        const missionControlActive = document.getElementById('mission-control-check').checked;
        const result = this.compute(RocketBuilder.modules, {
            oxidizerType,
            missionControlActive,
            pilotSkill: RocketBuilder.pilotSkill
        });
        this.updateUI(result);
        this.lastValues = { mass: result.totalMass, range: result.range, speed: result.speed };
        return result;
    },

    updateUI(r) {
        // 高度限制条
        const hPct = r.engine && r.engine.maxHeight > 0 ? Math.min((r.totalHeight / r.engine.maxHeight) * 100, 100) : 0;
        const hBar = document.getElementById('height-bar');
        hBar.style.width = hPct + '%';
        hBar.classList.toggle('hot', hPct > 90);
        document.getElementById('res-height').textContent = `${r.totalHeight} / ${r.engine ? r.engine.maxHeight : '-'}`;

        document.getElementById('res-burden').textContent = r.totalBurden;

        // 发电
        document.getElementById('res-power-total').textContent = (r.powerEngine + r.powerSolar) + ' W';
        document.getElementById('res-power-engine').textContent = r.powerEngine;
        document.getElementById('res-power-solar').textContent = r.powerSolar;
        const pTotal = r.powerEngine + r.powerSolar;
        document.getElementById('power-engine-fill').style.width = pTotal > 0 ? (r.powerEngine / pTotal * 100) + '%' : '0%';
        document.getElementById('power-solar-fill').style.width = pTotal > 0 ? (r.powerSolar / pTotal * 100) + '%' : '0%';

        // 载重
        const cargoBlock = document.getElementById('cargo-block');
        if (r.cargoSolid > 0 || r.cargoLiquid > 0 || r.cargoGas > 0) {
            cargoBlock.style.display = 'block';
            document.getElementById('res-cargo-solid').textContent = `固体 ${(r.cargoSolid/1000).toFixed(1)}t`;
            document.getElementById('res-cargo-liquid').textContent = `液体 ${(r.cargoLiquid/1000).toFixed(1)}t`;
            document.getElementById('res-cargo-gas').textContent = `气体 ${(r.cargoGas/1000).toFixed(1)}t`;
            document.getElementById('res-cargo-solid').style.display = r.cargoSolid > 0 ? '' : 'none';
            document.getElementById('res-cargo-liquid').style.display = r.cargoLiquid > 0 ? '' : 'none';
            document.getElementById('res-cargo-gas').style.display = r.cargoGas > 0 ? '' : 'none';
        } else {
            cargoBlock.style.display = 'none';
        }

        // 仪表盘动画
        RocketUI.animateValue('res-range', this.lastValues.range, r.range, 600, '', 2);
        RocketUI.animateValue('res-speed', this.lastValues.speed, r.speed, 600, '', 2);
        RocketUI.animateValue('res-fuel-usage', 0, r.fuelCapacity, 300, ' kg', 1);
        RocketUI.animateValue('res-ox-usage', 0, r.oxidizerCapacity, 300, ' kg', 1);
        RocketUI.setGauge('gauge-range-arc', r.range, 300);
        RocketUI.setGauge('gauge-speed-arc', r.speed, 30);

        document.getElementById('res-bonus').textContent = `+${(r.pilotBonus * 100).toFixed(1)}%`;
        document.getElementById('res-misc-bonus').textContent = `+${(r.miscBonus * 100).toFixed(0)}%`;

        // 任务日志
        const validDiv = document.getElementById('validation-output');
        validDiv.innerHTML = '';
        const logs = [];
        if (r.messages.length === 0 && RocketBuilder.modules.length > 0) {
            logs.push({ type: 'ok', text: '系统正常 - 准备发射' });
        }
        r.messages.forEach(msg => {
            logs.push({ type: msg.type === 'error' ? 'error' : 'warn', text: msg.text });
        });
        if (logs.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'log-empty';
            empty.textContent = '// 等待火箭配置...';
            validDiv.appendChild(empty);
        }
        logs.forEach(l => RocketUI.appendLog(validDiv, l.type, l.text));

        // HUD 状态
        RocketUI.setHudStatus(r);
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = RocketCalculator;
    globalThis.RocketCalculator = RocketCalculator;
}
