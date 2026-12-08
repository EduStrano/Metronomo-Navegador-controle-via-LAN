const fs = require('fs');
const { execSync } = require('child_process');

console.log("==========================================");
console.log("🚀 INICIANDO INSTALAÇÃO DO METRÔNOMO PRO");
console.log("==========================================\n");

// 1. CRIAR PASTA PUBLIC
if (!fs.existsSync('public')) {
    console.log("📁 Criando pasta 'public'...");
    fs.mkdirSync('public');
}

// 2. CRIAR PACKAGE.JSON
console.log("📄 Criando package.json...");
const packageJson = {
  "name": "metronomo-pro",
  "version": "1.0.0",
  "description": "Metronomo LAN Studio Pro",
  "main": "server.js",
  "scripts": { "start": "node server.js" },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.2"
  }
};
fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));

// 3. CRIAR ATALHO (INICIAR.BAT)
console.log("⚙️ Criando atalho 'iniciar.bat'...");
fs.writeFileSync('iniciar.bat', '@echo off\ntitle Metronomo PRO\nnode server.js\npause');

// 4. CRIAR O CÉREBRO (SERVER.JS)
console.log("🧠 Criando servidor (server.js)...");
const serverCode = `const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const os = require('os');
const fs = require('fs');
const { exec } = require('child_process'); // Importado para abrir o navegador

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (let interfaceName in interfaces) {
        let addresses = interfaces[interfaceName];
        for (let i = 0; i < addresses.length; i++) {
            let addressInfo = addresses[i];
            if (addressInfo.family === 'IPv4' && !addressInfo.internal) return addressInfo.address;
        }
    }
    return '127.0.0.1';
}

const LAN_IP = getLocalIp();
const PORT = 3000;

let state = { bpm: 120, isPlaying: false, beatsPerBar: 4 };

const arquivoBiblioteca = 'biblioteca.json';
const arquivoConfig = 'config.json';

let biblioteca = [];
let tocarHoje = []; 

let configSom = { tipoOnda: 'triangle', duracao: 0.1, pitchBase: 800, hpf: 20, lpf: 20000, gain: 1.0 };

if (fs.existsSync(arquivoBiblioteca)) biblioteca = JSON.parse(fs.readFileSync(arquivoBiblioteca, 'utf-8'));
if (fs.existsSync(arquivoConfig)) {
    const configSalva = JSON.parse(fs.readFileSync(arquivoConfig, 'utf-8'));
    configSom = { ...configSom, ...configSalva }; 
}

function salvarNoDisco() { fs.writeFileSync(arquivoBiblioteca, JSON.stringify(biblioteca, null, 2)); }
function salvarConfig() { fs.writeFileSync(arquivoConfig, JSON.stringify(configSom, null, 2)); }

app.get('/get-ip', (req, res) => { res.json({ ip: LAN_IP, port: PORT }); });

io.on('connection', (socket) => {
    socket.emit('stateUpdate', state);
    socket.emit('updateBiblioteca', biblioteca);
    socket.emit('updateTocarHoje', tocarHoje);
    socket.emit('updateConfig', configSom);

    socket.on('changeBpm', (newBpm) => { state.bpm = newBpm; io.emit('stateUpdate', state); });
    socket.on('togglePlay', (playing) => { state.isPlaying = playing; io.emit('stateUpdate', state); });
    socket.on('changeBeats', (beats) => { state.beatsPerBar = beats; io.emit('stateUpdate', state); });

    socket.on('changeConfig', (novaCfg) => {
        configSom = novaCfg; salvarConfig(); io.emit('updateConfig', configSom); 
    });

    socket.on('salvarMusica', (musica) => {
        const index = biblioteca.findIndex(m => m.nome.toLowerCase() === musica.nome.toLowerCase());
        if (index > -1) biblioteca[index] = musica; else biblioteca.push(musica);
        salvarNoDisco(); io.emit('updateBiblioteca', biblioteca);
    });

    socket.on('apagarMusica', (nome) => {
        biblioteca = biblioteca.filter(m => m.nome !== nome);
        salvarNoDisco();
        tocarHoje = tocarHoje.filter(m => m.nome !== nome);
        io.emit('updateBiblioteca', biblioteca);
        io.emit('updateTocarHoje', tocarHoje);
    });

    socket.on('addTocarHoje', (musica) => {
        if (!tocarHoje.find(m => m.nome === musica.nome)) {
            tocarHoje.push(musica); io.emit('updateTocarHoje', tocarHoje);
        }
    });

    socket.on('removerTocarHoje', (nome) => {
        tocarHoje = tocarHoje.filter(m => m.nome !== nome); io.emit('updateTocarHoje', tocarHoje);
    });
});

server.listen(PORT, '0.0.0.0', () => {
    const urlLocal = \`http://localhost:\${PORT}\`;
    console.log('-------------------------------------------------');
    console.log('SERVIDOR INICIADO! Modo Estúdio Completo ativado.');
    console.log(\`Acesse no seu navegador: \${urlLocal}\`);
    console.log('-------------------------------------------------');

    // FUNÇÃO QUE ABRE O NAVEGADOR AUTOMATICAMENTE CONFORME O SISTEMA OPERACIONAL
    try {
        if (process.platform === 'win32') {
            exec(\`start \${urlLocal}\`);
        } else if (process.platform === 'darwin') {
            exec(\`open \${urlLocal}\`);
        } else {
            exec(\`xdg-open \${urlLocal}\`);
        }
    } catch (error) {
        console.log("Não foi possível abrir o navegador automaticamente, mas o servidor está rodando!");
    }
});`;
fs.writeFileSync('server.js', serverCode);

// 5. CRIAR A INTERFACE (INDEX.HTML)
console.log("🎨 Criando interface (public/index.html)...");
const htmlCode = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Metrônomo LAN PRO</title>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
    <style>
        body { font-family: Arial, sans-serif; background-color: #121212; color: white; margin: 0; padding: 20px; }
        button, input, select { font-family: inherit; border-radius: 8px; border: none; cursor: pointer; }
        #main-wrapper { display: flex; flex-wrap: wrap; gap: 20px; max-width: 1200px; margin: 0 auto; position: relative;}
        .coluna { flex: 1; min-width: 320px; background-color: #1e1e1e; padding: 20px; border-radius: 15px; position: relative;}
        .metronomo-centralizado { text-align: center; }
        .big-btn { font-size: 22px; padding: 15px 25px; margin: 10px; }
        #bpmDisplay { font-size: 80px; margin: 10px; font-weight: bold; }
        .play { background-color: #4CAF50; color: white; width: 200px; }
        .stop { background-color: #f44336; color: white; width: 200px; }
        .tap { background-color: #ff9800; color: white; }
        .beat-btn { background-color: #555; color: white; padding: 10px 20px; font-size: 18px; }
        #soundToggle { background-color: #2196F3; color: white; padding: 10px; border-radius: 5px; font-size: 16px; margin-bottom: 15px;}
        h3 { border-bottom: 2px solid #333; padding-bottom: 5px; margin-top: 0; }
        .input-text { width: 100%; padding: 12px; font-size: 16px; margin-bottom: 10px; box-sizing: border-box; border-radius: 5px; border: 1px solid #444; background: #2a2a2a; color: white; }
        .list-item { background: #2a2a2a; padding: 10px 15px; margin-bottom: 8px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; }
        .song-info { display: flex; flex-direction: column; text-align: left; }
        .song-name { font-weight: bold; font-size: 16px; }
        .song-details { font-size: 12px; color: #aaa; }
        .action-btns { display: flex; gap: 5px; }
        .btn-small { padding: 8px 12px; font-size: 14px; border-radius: 5px; color: white; }
        .btn-load { background-color: #2196F3; }
        .btn-add { background-color: #9c27b0; }
        .btn-del { background-color: #f44336; }
        #qr-area { margin-top: 20px; background: white; color: black; display: inline-block; padding: 15px; border-radius: 10px; text-align: center; }
        #qrcode { margin-top: 10px; display: flex; justify-content: center; }
        #btnConfig { position: absolute; top: 15px; right: 15px; background: none; font-size: 28px; padding: 0; }
        #modalConfig { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #333; padding: 25px; border-radius: 15px; z-index: 1000; width: 320px; box-shadow: 0 0 20px rgba(0,0,0,0.8); max-height: 90vh; overflow-y: auto;}
        .fundo-modal { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 999; }
        .modal-label { display: block; margin-top: 15px; margin-bottom: 5px; font-weight: bold; color: #aaa; font-size: 14px;}
        .range-container { display: flex; align-items: center; gap: 10px; }
        .range-value { font-size: 12px; color: #4CAF50; min-width: 45px; text-align: right;}
    </style>
</head>
<body>
<div class="fundo-modal" id="fundoModal" onclick="fecharConfig()"></div>
<div id="modalConfig">
    <h3 style="margin-bottom: 20px;">Ajustes de Som</h3>
    <label class="modal-label">Timbre:</label>
    <select id="cfgOnda" class="input-text" onchange="enviarConfig()">
        <option value="wood">Amadeirado (Woodblock)</option>
        <option value="sine">Suave (Aveludado)</option>
        <option value="triangle">Médio (Padrão)</option>
        <option value="square">Agressivo (Eletrônico)</option>
        <option value="sawtooth">Estalado (Sintetizador)</option>
    </select>
    <label class="modal-label">Ganho (Pressão/Volume):</label>
    <div class="range-container">
        <input type="range" id="cfgGain" min="0.1" max="3.0" step="0.1" value="1.0" style="width: 100%" onchange="enviarConfig()">
        <span id="valGain" class="range-value">1.0x</span>
    </div>
    <label class="modal-label">Duração do Clique:</label>
    <input type="range" id="cfgDuracao" min="0.01" max="0.3" step="0.01" value="0.1" style="width: 100%" onchange="enviarConfig()">
    <label class="modal-label">Tom Base (Afinação):</label>
    <div class="range-container">
        <input type="range" id="cfgPitch" min="300" max="1500" step="50" value="800" style="width: 100%" onchange="enviarConfig()">
        <span id="valPitch" class="range-value">800Hz</span>
    </div>
    <label class="modal-label">HPF (Corta Graves):</label>
    <div class="range-container">
        <input type="range" id="cfgHpf" min="20" max="2000" step="10" value="20" style="width: 100%" onchange="enviarConfig()">
        <span id="valHpf" class="range-value">20Hz</span>
    </div>
    <label class="modal-label">LPF (Corta Agudos):</label>
    <div class="range-container">
        <input type="range" id="cfgLpf" min="500" max="20000" step="100" value="20000" style="width: 100%" onchange="enviarConfig()">
        <span id="valLpf" class="range-value">20kHz</span>
    </div>
    <button class="btn-small btn-del" onclick="fecharConfig()" style="width: 100%; padding: 12px; margin-top: 25px; font-size: 16px;">Fechar</button>
</div>
<div id="main-wrapper">
    <div class="coluna metronomo-centralizado">
        <button id="btnConfig" onclick="abrirConfig()" title="Configurações de Som">⚙️</button>
        <h2>Metrônomo</h2>
        <div id="pc-only-controls" style="display:none;">
            <p style="color: #ff9800; font-size: 14px; margin-top: 0;">Você está no PC.</p>
            <button id="soundToggle">Liberar Som no PC</button>
        </div>
        <div id="bpmDisplay">120 BPM</div>
        <div style="margin-top: 10px;">
            <button class="big-btn" onclick="changeBpm(-1)">-</button>
            <input type="number" id="bpmInput" value="120" style="width: 80px; text-align: center; font-size: 22px; padding: 13px;">
            <button class="big-btn" onclick="changeBpm(1)">+</button>
        </div>
        <div style="background: #2a2a2a; padding: 15px; border-radius: 10px; display: inline-block; margin-top: 10px;">
            <span style="display: block; color: #aaa; margin-bottom: 5px;">Compasso</span>
            <button class="beat-btn" onclick="changeBeats(-1)">-</button>
            <span id="beatsDisplay" style="font-size: 28px; font-weight: bold; margin: 0 15px;">4</span>
            <button class="beat-btn" onclick="changeBeats(1)">+</button>
        </div>
        <div style="margin-top: 15px;">
            <button class="big-btn tap" onclick="tapTempo()">Tap Tempo</button>
        </div>
        <div style="margin-top: 5px;">
            <button id="playBtn" class="big-btn play" onclick="togglePlay()">Iniciar</button>
        </div>
        <div id="qr-area" style="display:none;">
            <strong>Controle pelo Celular</strong>
            <div id="qrcode"></div>
        </div>
    </div>
    <div class="coluna" style="text-align: left;">
        <h3>Salvar Música Atual</h3>
        <div style="display: flex; gap: 10px;">
            <input type="text" id="nomeMusica" class="input-text" placeholder="Ex: Sweet Child O' Mine..." style="margin-bottom: 0;">
            <button class="btn-small btn-load" onclick="salvarMusicaAtual()" style="font-size: 16px; padding: 0 20px;">Salvar</button>
        </div>
        <br>
        <h3>Tocar Hoje <span style="font-size: 12px; font-weight: normal; color: #aaa;">(Zera ao fechar)</span></h3>
        <div id="listaTocarHoje"></div>
        <br>
        <h3>Sua Biblioteca</h3>
        <input type="text" id="pesquisaBusca" class="input-text" placeholder="Buscar música..." onkeyup="renderBiblioteca()">
        <div id="listaBiblioteca" style="max-height: 250px; overflow-y: auto; padding-right: 5px;"></div>
    </div>
</div>
<script src="/socket.io/socket.io.js"></script>
<script>
    const socket = io();
    let bpm = 120, isPlaying = false, beatsPerBar = 4, currentBeatInBar = 0;
    let audioCtx, nextNoteTime = 0.0, timerID;
    const lookahead = 25.0, scheduleAheadTime = 0.1;
    let tapTimes = [];
    let bibliotecaLocal = [];
    let tocarHojeLocal = [];
    let configSomLocal = { tipoOnda: 'triangle', duracao: 0.1, pitchBase: 800, hpf: 20, lpf: 20000, gain: 1.0 };

    async function setupQrCodeAndUI() {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            document.getElementById('pc-only-controls').style.display = 'block';
            document.getElementById('qr-area').style.display = 'inline-block';
            try {
                const response = await fetch('/get-ip');
                const data = await response.json();
                new QRCode(document.getElementById("qrcode"), {
                    text: \`http://\${data.ip}:\ Dishdata.port}\`,
                    text: \`http://\${data.ip}:\${data.port}\`,
                    width: 130, height: 130, colorDark : "#000000", colorLight : "#ffffff", correctLevel : QRCode.CorrectLevel.H
                });
            } catch (e) { console.error("Erro QR", e); }
        }
    }
    setupQrCodeAndUI();

    function abrirConfig() { document.getElementById('modalConfig').style.display = 'block'; document.getElementById('fundoModal').style.display = 'block'; }
    function fecharConfig() { document.getElementById('modalConfig').style.display = 'none'; document.getElementById('fundoModal').style.display = 'none'; }
    function enviarConfig() {
        const novaConfig = {
            tipoOnda: document.getElementById('cfgOnda').value,
            gain: parseFloat(document.getElementById('cfgGain').value),
            duracao: parseFloat(document.getElementById('cfgDuracao').value),
            pitchBase: parseInt(document.getElementById('cfgPitch').value),
            hpf: parseInt(document.getElementById('cfgHpf').value),
            lpf: parseInt(document.getElementById('cfgLpf').value)
        };
        atualizarTextosFiltros(novaConfig);
        socket.emit('changeConfig', novaConfig);
    }
    
    function atualizarTextosFiltros(cfg) {
        document.getElementById('valPitch').innerText = cfg.pitchBase + "Hz";
        document.getElementById('valHpf').innerText = cfg.hpf + "Hz";
        document.getElementById('valLpf').innerText = (cfg.lpf >= 1000 ? (cfg.lpf/1000) + "kHz" : cfg.lpf + "Hz");
        document.getElementById('valGain').innerText = (cfg.gain ? cfg.gain.toFixed(1) : "1.0") + "x";
    }

    socket.on('updateConfig', (cfg) => {
        configSomLocal = cfg;
        document.getElementById('cfgOnda').value = cfg.tipoOnda;
        document.getElementById('cfgDuracao').value = cfg.duracao;
        document.getElementById('cfgPitch').value = cfg.pitchBase;
        if (cfg.hpf !== undefined) { document.getElementById('cfgHpf').value = cfg.hpf; document.getElementById('cfgLpf').value = cfg.lpf; }
        if (cfg.gain !== undefined) document.getElementById('cfgGain').value = cfg.gain;
        atualizarTextosFiltros(configSomLocal);
    });

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            document.getElementById('soundToggle').innerText = "Som Liberado!";
            document.getElementById('soundToggle').style.backgroundColor = "#4CAF50";
            document.getElementById('soundToggle').disabled = true;
        }
    }
    document.getElementById('soundToggle').addEventListener('click', initAudio);

    function nextNote() {
        nextNoteTime += (60.0 / bpm);
        currentBeatInBar++;
        if (currentBeatInBar >= beatsPerBar) currentBeatInBar = 0;
    }

    function playClick(time, beatNumber) {
        if (!audioCtx) return; 
        const osc = audioCtx.createOscillator();
        const envelope = audioCtx.createGain();
        const hpfNode = audioCtx.createBiquadFilter();
        const lpfNode = audioCtx.createBiquadFilter();
        
        hpfNode.type = 'highpass'; hpfNode.frequency.value = configSomLocal.hpf || 20;
        lpfNode.type = 'lowpass'; lpfNode.frequency.value = configSomLocal.lpf || 20000;
        
        let freqBase = (beatNumber === 0) ? configSomLocal.pitchBase * 1.5 : configSomLocal.pitchBase;

        if (configSomLocal.tipoOnda === 'wood') {
            osc.type = 'sine'; osc.frequency.setValueAtTime(freqBase, time);
            osc.frequency.exponentialRampToValueAtTime(freqBase * 0.1, time + configSomLocal.duracao);
        } else {
            osc.type = configSomLocal.tipoOnda; osc.frequency.setValueAtTime(freqBase, time);
        }

        let volume = configSomLocal.gain || 1.0;
        envelope.gain.setValueAtTime(volume, time);
        envelope.gain.exponentialRampToValueAtTime(0.001, time + configSomLocal.duracao);
        
        osc.connect(envelope); envelope.connect(hpfNode); hpfNode.connect(lpfNode); lpfNode.connect(audioCtx.destination);
        osc.start(time); osc.stop(time + configSomLocal.duracao);
    }

    function scheduler() {
        while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            playClick(nextNoteTime, currentBeatInBar); nextNote();
        }
        timerID = setTimeout(scheduler, lookahead);
    }

    socket.on('stateUpdate', (state) => {
        bpm = state.bpm; isPlaying = state.isPlaying; beatsPerBar = state.beatsPerBar;
        updateUIMetronomo();
        if (isPlaying) {
            if (!timerID && audioCtx) {
                if (audioCtx.state === 'suspended') audioCtx.resume();
                nextNoteTime = audioCtx.currentTime + 0.05; currentBeatInBar = 0; scheduler();
            }
        } else { clearTimeout(timerID); timerID = null; currentBeatInBar = 0; }
    });

    socket.on('updateBiblioteca', (bib) => { bibliotecaLocal = bib; renderBiblioteca(); });
    socket.on('updateTocarHoje', (hoje) => { tocarHojeLocal = hoje; renderTocarHoje(); });

    function changeBpm(amount) { socket.emit('changeBpm', bpm + amount); }
    document.getElementById('bpmInput').addEventListener('change', function() { socket.emit('changeBpm', parseInt(this.value)); });
    function changeBeats(amount) { let nb = beatsPerBar + amount; if(nb<1)nb=1; if(nb>12)nb=12; socket.emit('changeBeats', nb); }
    function togglePlay() { socket.emit('togglePlay', !isPlaying); }
    function tapTempo() {
        const now = Date.now(); tapTimes.push(now);
        if (tapTimes.length > 4) tapTimes.shift();
        if (tapTimes.length > 1) {
            let sum = 0; for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i-1];
            socket.emit('changeBpm', Math.round(60000 / (sum / (tapTimes.length - 1))));
        }
    }

    function updateUIMetronomo() {
        document.getElementById('bpmDisplay').innerText = bpm + " BPM";
        document.getElementById('bpmInput').value = bpm;
        document.getElementById('beatsDisplay').innerText = beatsPerBar;
        const playBtn = document.getElementById('playBtn');
        if (isPlaying) { playBtn.innerText = "Parar"; playBtn.className = "big-btn stop"; } 
        else { playBtn.innerText = "Iniciar"; playBtn.className = "big-btn play"; }
    }

    function salvarMusicaAtual() {
        const nome = document.getElementById('nomeMusica').value.trim();
        if (nome === "") { alert("Digite um nome!"); return; }
        socket.emit('salvarMusica', { nome: nome, bpm: bpm, beatsPerBar: beatsPerBar });
        document.getElementById('nomeMusica').value = ""; 
    }
    function carregarMusica(b, bp) { socket.emit('changeBpm', b); socket.emit('changeBeats', bp); }

    function renderBiblioteca() {
        const div = document.getElementById('listaBiblioteca');
        const termo = document.getElementById('pesquisaBusca').value.toLowerCase();
        div.innerHTML = "";
        const filtradas = bibliotecaLocal.filter(m => m.nome.toLowerCase().includes(termo)).sort((a, b) => a.nome.localeCompare(b.nome));
        if (filtradas.length === 0) { div.innerHTML = "<p style='color:#aaa; font-size: 14px;'>Nenhuma música encontrada.</p>"; return; }
        filtradas.forEach(m => {
            div.innerHTML += \`<div class="list-item">
                <div class="song-info"><span class="song-name">\${m.nome}</span><span class="song-details">\${m.bpm} BPM • \${m.beatsPerBar} Tempos</span></div>
                <div class="action-btns">
                    <button class="btn-small btn-load" onclick="carregarMusica(\${m.bpm}, \${m.beatsPerBar})">▶</button>
                    <button class="btn-small btn-add" onclick='socket.emit("addTocarHoje", \${JSON.stringify(m)})'>+</button>
                    <button class="btn-small btn-del" onclick="apagarDaBiblioteca('\${m.nome}')">X</button>
                </div></div>\`;
        });
    }

    function renderTocarHoje() {
        const div = document.getElementById('listaTocarHoje');
        div.innerHTML = "";
        if (tocarHojeLocal.length === 0) { div.innerHTML = "<p style='color:#aaa; font-size: 14px;'>Nenhuma música para hoje.</p>"; return; }
        tocarHojeLocal.forEach(m => {
            div.innerHTML += \`<div class="list-item" style="border-left: 4px solid #9c27b0;">
                <div class="song-info"><span class="song-name">\${m.nome}</span><span class="song-details">\${m.bpm} BPM • \${m.beatsPerBar} Tempos</span></div>
                <div class="action-btns">
                    <button class="btn-small btn-load" onclick="carregarMusica(\${m.bpm}, \${m.beatsPerBar})">Carregar</button>
                    <button class="btn-small btn-del" onclick="socket.emit('removerTocarHoje', '\${m.nome}')">Tirar</button>
                </div></div>\`;
        });
    }
    function apagarDaBiblioteca(nome) { if (confirm(\`Apagar "\${nome}" para sempre?\`)) socket.emit('apagarMusica', nome); }
</script>
</body>
</html>`;
fs.writeFileSync('public/index.html', htmlCode);

// 6. BAIXAR DEPENDÊNCIAS
console.log("📦 Instalando dependências (Express e Socket.io). Isso pode levar alguns segundos...");
try {
    execSync('npm install', { stdio: 'inherit' });
    console.log("\n✅ INSTALAÇÃO CONCLUÍDA COM SUCESSO!");
    console.log("➡️  Para ligar o metrônomo, basta dar dois cliques no arquivo 'iniciar.bat'!");
} catch (e) {
    console.error("❌ Ocorreu um erro ao baixar as dependências. Verifique se você tem internet e o Node.js instalado corretamente.");
}