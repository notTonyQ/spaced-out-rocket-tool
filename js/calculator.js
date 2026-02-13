const RocketCalculator = {
    lastValues: {
        mass: 0,
        range: 0,
        speed: 0,
        penalty: 0
    },

    calculate() {
        const modules = RocketBuilder.modules;
        let skill = RocketBuilder.pilotSkill; 
        const oxidizerType = document.getElementById('oxidizer-type').value;
        const missionControlActive = document.getElementById('mission-control-check').checked;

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

        let missionControlBonus = missionControlActive ? 0.20 : 0;
        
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
                }
            } else {
                range = fuelCapacity / efficiency;
            }
        }

        this.updateUI(totalHeight, engine ? engine.maxHeight : 0, totalMass, totalBurden, range, fuelCapacity, oxidizerCapacity, speed, skill, pilotBonus, miscBonus, messages, cargoSolid, cargoLiquid, cargoGas, powerEngine, powerSolar);
    },

    updateUI(height, maxHeight, mass, burden, range, fuel, ox, speed, skill, pilotBonus, miscBonus, messages, cargoSolid, cargoLiquid, cargoGas, pEngine, pSolar) {
        const hPct = maxHeight > 0 ? Math.min((height / maxHeight) * 100, 100) : 0;
        const hBar = document.getElementById('height-bar');
        hBar.style.width = hPct + '%';
        hBar.style.backgroundColor = hPct > 90 ? 'var(--accent-red)' : 'var(--accent-cyan)';
        document.getElementById('res-height').textContent = `${height} / ${maxHeight || '-'}`;

        document.getElementById('res-burden').textContent = burden;
        
        // Power
        document.getElementById('res-power-total').textContent = (pEngine + pSolar) + ' W';
        document.getElementById('res-power-engine').textContent = pEngine;
        document.getElementById('res-power-solar').textContent = pSolar;

        const cargoRow = document.getElementById('cargo-stats-row');
        if (cargoSolid > 0 || cargoLiquid > 0 || cargoGas > 0) {
            cargoRow.style.display = 'flex';
            document.getElementById('res-cargo-solid').textContent = `固体: ${(cargoSolid/1000).toFixed(1)}t`;
            document.getElementById('res-cargo-liquid').textContent = `液体: ${(cargoLiquid/1000).toFixed(1)}t`;
            document.getElementById('res-cargo-gas').textContent = `气体: ${(cargoGas/1000).toFixed(1)}t`;
            document.getElementById('res-cargo-solid').style.display = cargoSolid > 0 ? 'inline' : 'none';
            document.getElementById('res-cargo-liquid').style.display = cargoLiquid > 0 ? 'inline' : 'none';
            document.getElementById('res-cargo-gas').style.display = cargoGas > 0 ? 'inline' : 'none';
        } else {
            cargoRow.style.display = 'none';
        }

        RocketUI.animateValue('res-range', this.lastValues.range, range, 600, '', 2);
        RocketUI.animateValue('res-speed', this.lastValues.speed, speed, 600, '', 2);
        RocketUI.animateValue('res-fuel-usage', 0, fuel, 300, ' kg', 1);
        RocketUI.animateValue('res-ox-usage', 0, ox, 300, ' kg', 1);

        document.getElementById('res-bonus').textContent = `+${(pilotBonus * 100).toFixed(1)}%`;
        document.getElementById('res-misc-bonus').textContent = `+${(miscBonus * 100).toFixed(0)}%`;

        const validDiv = document.getElementById('validation-output');
        validDiv.innerHTML = '';
        if (messages.length === 0 && RocketBuilder.modules.length > 0) {
            const ok = document.createElement('div');
            ok.style.color = 'var(--accent-green)';
            ok.textContent = '系统正常 - 准备发射';
            validDiv.appendChild(ok);
        }
        messages.forEach(msg => {
            const div = document.createElement('div');
            div.textContent = msg.text;
            div.className = msg.type === 'error' ? 'error-msg' : 'warn-msg';
            validDiv.appendChild(div);
        });

        this.lastValues = { mass, range, speed, penalty: 0 };
    }
};
