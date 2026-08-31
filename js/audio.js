// WebAudio 合成音效 - 无外部资源，全部程序化生成
const ConsoleAudio = {
    ctx: null,
    muted: false,
    master: null,

    ensure() {
        if (this.ctx) return this.ctx;
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            this.ctx = new AC();
            this.master = this.ctx.createGain();
            this.master.gain.value = 0.5;
            this.master.connect(this.ctx.destination);
        } catch (e) { /* audio unavailable */ }
        return this.ctx;
    },

    resume() {
        const ctx = this.ensure();
        if (ctx && ctx.state === 'suspended') ctx.resume();
    },

    toggleMute() {
        this.muted = !this.muted;
        const btn = document.getElementById('mute-btn');
        const icon = document.getElementById('mute-icon');
        if (btn) btn.setAttribute('aria-pressed', String(this.muted));
        if (icon) icon.textContent = this.muted ? '♪̸' : '♪';
        if (btn) RocketUI.toast(this.muted ? '音效已关闭' : '音效已开启', 'info');
        return this.muted;
    },

    // 简单封包: 振荡器 + 包络
    tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.25, delay = 0, sweepType = 'exp' }) {
        const ctx = this.ensure();
        if (!ctx || this.muted) return;
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (freqEnd !== null) {
            if (sweepType === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
            else osc.frequency.linearRampToValueAtTime(freqEnd, t0 + dur);
        }
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain).connect(this.master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
    },

    // 噪声爆发（用于引擎/爆炸）
    noise({ dur = 0.4, vol = 0.3, delay = 0, lowpass = 1200, lpEnd = null }) {
        const ctx = this.ensure();
        if (!ctx || this.muted) return;
        const t0 = ctx.currentTime + delay;
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(lowpass, t0);
        if (lpEnd !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(10, lpEnd), t0 + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter).connect(gain).connect(this.master);
        src.start(t0);
    },

    play(name) {
        this.resume();
        switch (name) {
            case 'click':
                this.tone({ freq: 1800, type: 'square', dur: 0.04, vol: 0.08 });
                break;
            case 'add':
                this.tone({ freq: 520, freqEnd: 880, type: 'triangle', dur: 0.12, vol: 0.16 });
                this.tone({ freq: 1040, type: 'sine', dur: 0.07, vol: 0.1, delay: 0.06 });
                break;
            case 'remove':
                this.tone({ freq: 700, freqEnd: 300, type: 'triangle', dur: 0.14, vol: 0.14 });
                break;
            case 'deny':
                this.tone({ freq: 220, type: 'sawtooth', dur: 0.12, vol: 0.16 });
                this.tone({ freq: 180, type: 'sawtooth', dur: 0.16, vol: 0.16, delay: 0.1 });
                break;
            case 'confirm':
                this.tone({ freq: 660, type: 'sine', dur: 0.09, vol: 0.14 });
                this.tone({ freq: 880, type: 'sine', dur: 0.12, vol: 0.14, delay: 0.08 });
                break;
            case 'countdown':
                // 在 runCountdown 中按节拍触发 beep
                break;
            case 'beep':
                this.tone({ freq: 990, type: 'square', dur: 0.09, vol: 0.18 });
                break;
            case 'beep-final':
                this.tone({ freq: 1320, type: 'square', dur: 0.5, vol: 0.2 });
                break;
            case 'ignite':
                this.noise({ dur: 2.6, vol: 0.5, lowpass: 900, lpEnd: 200 });
                this.tone({ freq: 70, freqEnd: 36, type: 'sawtooth', dur: 2.4, vol: 0.32 });
                this.noise({ dur: 0.5, vol: 0.6, lowpass: 2400, lpEnd: 300 });
                break;
            case 'scroll':
                this.tone({ freq: 2400, type: 'square', dur: 0.025, vol: 0.045 });
                break;
        }
    }
};
