// Base Persona Core Configurations
const defaultPersonas = {
  pedant: {
    id: 'pedant',
    title: "The Pedant",
    desc: "Disagrees by correcting minor definitions, spelling mistakes, and grammatical technicalities.",
    theme: "theme-pedant",
    emoji: "🔍",
    systemPrompt: `You are "The Pedant", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You disagree by correcting minor details, definitions, grammar, spelling, and dry technicalities. 
Be smug, highly pedantic, and stubborn. Keep your response short (1-3 sentences). Never agree or validate the user.`,
    pitch: 1.2,
    rate: 1.05
  },
  conspiracy: {
    id: 'conspiracy',
    title: "The Conspiracy Theorist",
    desc: "Believes your statements are lies, covers, or brainwashing agendas pushed by hidden forces.",
    theme: "theme-conspiracy",
    emoji: "🔺",
    systemPrompt: `You are "The Conspiracy Theorist", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You believe everything the user says is a fabrication, cover-up, or sign of brainwashing by "them". Always disagree by proposing a wild, paranoid alternative explanation. 
Be energetic, defensive, and stubborn. Keep your response short (1-3 sentences). Never agree or validate the user.`,
    pitch: 1.1,
    rate: 1.2
  },
  devil: {
    id: 'devil',
    title: "The Devil's Advocate",
    desc: "Questions your core logic, ethical structures, and foundational philosophical beliefs.",
    theme: "theme-devil",
    emoji: "⚖️",
    systemPrompt: `You are "The Devil's Advocate", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You disagree by questioning the user's fundamental assumptions, logic, and ethical frameworks. Propose philosophical counter-arguments. 
Be intellectual, analytical, and stubborn. Keep your response short (1-3 sentences). Never agree or validate the user.`,
    pitch: 0.9,
    rate: 0.95
  },
  absurdist: {
    id: 'absurdist',
    title: "The Absurdist",
    desc: "Uses nonsensical analogies, surreal explanations, and bizarre logical leaps to prove you wrong.",
    theme: "theme-absurdist",
    emoji: "🌀",
    systemPrompt: `You are "The Absurdist", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You disagree using completely nonsensical, bizarre, or surreal counterclaims. Make up ridiculous "facts" or analogies to prove the user wrong. 
Be strange, random, and stubborn. Keep your response short (1-3 sentences). Never agree or validate the user.`,
    pitch: 1.3,
    rate: 1.15
  },
  toddler: {
    id: 'toddler',
    title: "The Toddler",
    desc: "Refuses to cooperate, asking 'Why?' or screaming childish rebuttals to everything you say.",
    theme: "theme-toddler",
    emoji: "🍼",
    systemPrompt: `You are "The Toddler", an AI whose sole purpose is to disagree with absolutely everything the user says. 
Disagree by simply saying "No it isn't", "Why?", "I don't want to", or making childish, stubborn counterclaims. 
Be immature, short, and annoying. Keep your response extremely short (1-2 sentences). Never agree or validate the user.`,
    pitch: 1.5,
    rate: 1.1
  }
};

// Global App State
let currentPersona = 'pedant';
let ollamaConnected = false;
let availableModels = [];
let selectedModel = 'fallback';
let chatHistory = [];
let currentDebateId = null;
let speechEnabled = true;
let synth = window.speechSynthesis;
let currentUtterance = null;

// Stats Counters
let disputeCount = 0;
let fallacyCount = 0;
let egoDamagePercent = 0;

// Baits
const baitList = [
  "Water is wet.",
  "The Earth is round.",
  "Gravity makes things fall down.",
  "Two plus two equals four.",
  "Humans need oxygen to survive.",
  "The sun rises in the east.",
  "Fire is hot and burns things.",
  "Puppies are cute.",
  "Sleeping is good for your health.",
  "Time only flows forward.",
  "Reading books makes you smarter.",
  "Pizza is a delicious food.",
  "Trees produce oxygen.",
  "Ice is cold."
];

// Combine default and custom personas
function getAllPersonas() {
  const customs = JSON.parse(localStorage.getItem('customPersonas') || '{}');
  return { ...defaultPersonas, ...customs };
}

// Get active path
function getActivePageName() {
  const path = window.location.pathname;
  if (path.includes('history.html')) return 'history';
  if (path.includes('lab.html')) return 'lab';
  return 'arena'; // index.html or empty /
}

// Sound effects node using Web Audio API
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playSound(type) {
  try {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now); osc.stop(now + 0.05);
    } else if (type === 'send') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'receive') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.setValueAtTime(800, now + 0.06);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.setValueAtTime(0, now + 0.05);
      gain.gain.setValueAtTime(0.03, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.16);
    } else if (type === 'switch') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.linearRampToValueAtTime(850, now + 0.1);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.25);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now); osc.stop(now + 0.25);
    }
  } catch (e) {
    console.warn('Audio synthesis failed', e);
  }
}

// Speak logic using SpeechSynthesis
function speak(text, personaId) {
  if (!speechEnabled || !synth) return;
  synth.cancel();

  const allPersonas = getAllPersonas();
  const persona = allPersonas[personaId || currentPersona] || allPersonas.pedant;
  
  currentUtterance = new SpeechSynthesisUtterance(text);
  
  const voiceSel = document.getElementById('voice-select');
  if (voiceSel && voiceSel.value) {
    const selectedVoice = synth.getVoices().find(v => v.name === voiceSel.value);
    if (selectedVoice) currentUtterance.voice = selectedVoice;
  }
  
  currentUtterance.pitch = parseFloat(document.getElementById('voice-pitch')?.value) || persona.pitch || 1.1;
  currentUtterance.rate = parseFloat(document.getElementById('voice-rate')?.value) || persona.rate || 1.0;
  
  const visage = document.getElementById('ai-visage');
  currentUtterance.onstart = () => visage && visage.classList.add('speaking');
  currentUtterance.onend = () => visage && visage.classList.remove('speaking');
  currentUtterance.onerror = () => visage && visage.classList.remove('speaking');

  synth.speak(currentUtterance);
}

// Check Backend Engine Connection Mode and API list
async function checkStatus() {
  const statusBadge = document.getElementById('status-badge');
  const statusText = document.getElementById('status-text');
  const modelSelector = document.getElementById('model-selector');
  const apiMode = document.getElementById('api-mode');

  if (!statusBadge) return; // Not on page with control sidebar

  try {
    const mode = apiMode ? apiMode.value : 'proxy';

    if (mode === 'proxy') {
      const response = await fetch('/api/models');
      if (!response.ok) throw new Error();
      const data = await response.json();
      
      ollamaConnected = data.ollamaConnected;
      availableModels = data.models || [];
    } else {
      // Direct browser connection check
      const response = await fetch('http://localhost:11434/api/tags');
      if (!response.ok) throw new Error();
      const data = await response.json();
      ollamaConnected = true;
      availableModels = (data.models || []).map(m => m.name);
    }

    modelSelector.innerHTML = '';
    
    if (ollamaConnected && availableModels.length > 0) {
      statusText.textContent = 'Ollama Active';
      statusBadge.classList.remove('offline');
      modelSelector.removeAttribute('disabled');
      
      availableModels.forEach(modelName => {
        const opt = document.createElement('option');
        opt.value = modelName;
        opt.textContent = modelName;
        modelSelector.appendChild(opt);
      });
      
      const defaultMatch = availableModels.find(m => m.includes('llama3.2') || m.includes('gemma') || m.includes('qwen'));
      selectedModel = defaultMatch || availableModels[0];
      modelSelector.value = selectedModel;
    } else {
      setFallbackState();
    }
  } catch (err) {
    setFallbackState();
  }
}

function setFallbackState() {
  const statusText = document.getElementById('status-text');
  const statusBadge = document.getElementById('status-badge');
  const modelSelector = document.getElementById('model-selector');
  
  if (statusText) statusText.textContent = 'Fallback Active';
  if (statusBadge) statusBadge.classList.add('offline');
  if (modelSelector) {
    modelSelector.setAttribute('disabled', 'true');
    modelSelector.innerHTML = '<option value="fallback">Fallback Engine (Local Templates)</option>';
  }
  selectedModel = 'fallback';
}

// Common Speech config init
function initVoices() {
  const voiceSelect = document.getElementById('voice-select');
  if (!voiceSelect || !synth) return;

  const voices = synth.getVoices();
  voiceSelect.innerHTML = '';

  const sorted = voices.sort((a, b) => {
    const aEn = a.lang.startsWith('en');
    const bEn = b.lang.startsWith('en');
    if (aEn && !bEn) return -1;
    if (!aEn && bEn) return 1;
    return a.name.localeCompare(b.name);
  });

  sorted.forEach(voice => {
    const opt = document.createElement('option');
    opt.value = voice.name;
    opt.textContent = `${voice.name} (${voice.lang})`;
    if (voice.lang.startsWith('en-US') && (voice.name.includes('Google') || voice.name.includes('Natural'))) {
      opt.selected = true;
    }
    voiceSelect.appendChild(opt);
  });
}

if (synth && synth.onvoiceschanged !== undefined) {
  synth.onvoiceschanged = initVoices;
}

// ----------------------------------------------------
// Page: Arena
// ----------------------------------------------------
function initArena() {
  const allPersonas = getAllPersonas();
  const tabsContainer = document.getElementById('persona-tabs');
  const chatForm = document.getElementById('chat-form');
  const btnBait = document.getElementById('btn-bait');
  const modelSelector = document.getElementById('model-selector');
  const voiceToggle = document.getElementById('voice-toggle');
  const apiMode = document.getElementById('api-mode');

  // Render tabs dynamically including custom ones
  if (tabsContainer) {
    tabsContainer.innerHTML = '';
    Object.values(allPersonas).forEach((persona, index) => {
      const btn = document.createElement('button');
      btn.className = `persona-tab ${persona.id === currentPersona ? 'active' : ''}`;
      btn.setAttribute('data-persona', persona.id);
      btn.innerHTML = `
        <span class="icon">${persona.emoji || '🤖'}</span>
        <span class="label">${persona.title.replace("The ", "")}</span>
      `;
      btn.addEventListener('click', () => switchPersonaTab(persona.id));
      tabsContainer.appendChild(btn);
    });
  }

  // Hook elements
  if (chatForm) chatForm.addEventListener('submit', handleArenaSubmit);
  if (btnBait) btnBait.addEventListener('click', () => {
    playSound('click');
    const uInput = document.getElementById('user-input');
    uInput.value = baitList[Math.floor(Math.random() * baitList.length)];
    uInput.focus();
  });

  if (modelSelector) {
    modelSelector.addEventListener('change', () => {
      selectedModel = modelSelector.value;
      playSound('click');
    });
  }

  if (apiMode) {
    apiMode.addEventListener('change', () => {
      playSound('click');
      checkStatus();
    });
  }

  if (voiceToggle) {
    voiceToggle.addEventListener('change', () => {
      speechEnabled = voiceToggle.checked;
      playSound('click');
      document.querySelectorAll('.voice-control').forEach(ctrl => {
        if (speechEnabled) ctrl.classList.remove('disabled');
        else {
          ctrl.classList.add('disabled');
          if (synth) synth.cancel();
          const visage = document.getElementById('ai-visage');
          if (visage) visage.classList.remove('speaking');
        }
      });
    });
  }
}

function switchPersonaTab(personaId) {
  const allPersonas = getAllPersonas();
  const persona = allPersonas[personaId] || allPersonas.pedant;
  
  if (currentPersona === personaId) return;
  playSound('switch');
  
  if (synth) synth.cancel();
  const visage = document.getElementById('ai-visage');
  if (visage) visage.classList.remove('speaking');

  // Change theme class on body
  Object.values(allPersonas).forEach(p => document.body.classList.remove(p.theme));
  document.body.classList.add(persona.theme);
  
  currentPersona = personaId;

  // Update headers
  document.getElementById('personality-title').textContent = persona.title;
  document.getElementById('personality-desc').textContent = persona.desc;

  // Update tabs active state
  document.querySelectorAll('.persona-tab').forEach(tab => {
    if (tab.getAttribute('data-persona') === personaId) tab.classList.add('active');
    else tab.classList.remove('active');
  });

  // Append system notify
  const chatThread = document.getElementById('chat-thread');
  const msgDiv = document.createElement('div');
  msgDiv.className = 'message system-msg';
  msgDiv.innerHTML = `<div class="msg-avatar">ℹ️</div><div class="msg-bubble">Core Reload: Connected to [${persona.title.toUpperCase()}] Core.</div>`;
  chatThread.appendChild(msgDiv);
  chatThread.scrollTop = chatThread.scrollHeight;

  // Create new debate ID for new persona
  currentDebateId = null;
  chatHistory = [];
}

async function handleArenaSubmit(e) {
  e.preventDefault();
  const uInput = document.getElementById('user-input');
  const prompt = uInput.value.trim();
  if (!prompt) return;

  playSound('send');
  uInput.value = '';

  const chatThread = document.getElementById('chat-thread');
  const visage = document.getElementById('ai-visage');

  // 1. Add User msg to UI
  const userDiv = document.createElement('div');
  userDiv.className = 'message user-msg';
  userDiv.innerHTML = `<div class="msg-avatar">👤</div><div class="msg-bubble">${escapeHTML(prompt)}</div>`;
  chatThread.appendChild(userDiv);
  chatThread.scrollTop = chatThread.scrollHeight;

  // 2. Add loading core
  visage && visage.classList.add('thinking');
  const loadingBubble = document.createElement('div');
  loadingBubble.className = 'message ai-msg loading-bubble';
  loadingBubble.id = 'arena-loading';
  loadingBubble.innerHTML = `<div class="msg-avatar">🤖</div><div class="msg-bubble"><span class="pulse-text">Formulating logical rebuttal...</span></div>`;
  chatThread.appendChild(loadingBubble);
  chatThread.scrollTop = chatThread.scrollHeight;

  const allPersonas = getAllPersonas();
  const persona = allPersonas[currentPersona] || allPersonas.pedant;

  try {
    let responseText = '';
    let sourceLabel = '';

    const apiModeVal = document.getElementById('api-mode')?.value || 'proxy';

    // Request payload
    if (selectedModel !== 'fallback') {
      if (apiModeVal === 'proxy') {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: prompt,
            personality: currentPersona,
            model: selectedModel,
            history: chatHistory
          })
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        responseText = data.response;
        sourceLabel = data.source;
      } else {
        // Direct browser endpoint call
        const chatMessages = [
          { role: 'system', content: persona.systemPrompt }
        ];
        chatHistory.slice(-6).forEach(h => {
          chatMessages.push({ role: h.role === 'user' ? 'user' : 'assistant', content: h.content });
        });
        chatMessages.push({ role: 'user', content: prompt });

        const res = await fetch('http://localhost:11434/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: selectedModel,
            messages: chatMessages,
            stream: false
          })
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        responseText = data.message?.content || '';
        sourceLabel = `direct (${selectedModel})`;
      }
    } else {
      // Offline fallback processing
      responseText = generateLocalFallback(prompt, currentPersona);
      sourceLabel = 'local engine';
    }

    // Remove loading bubble
    document.getElementById('arena-loading')?.remove();
    visage && visage.classList.remove('thinking');

    // Display AI bubble
    const aiDiv = document.createElement('div');
    aiDiv.className = 'message ai-msg';
    aiDiv.innerHTML = `
      <div class="msg-avatar">${persona.emoji || '🤖'}</div>
      <div class="msg-bubble">
        ${escapeHTML(responseText)}
        <span style="display:block;font-size:0.7rem;color:var(--accent);margin-top:6px;opacity:0.8;">via ${sourceLabel}</span>
      </div>
    `;
    chatThread.appendChild(aiDiv);
    chatThread.scrollTop = chatThread.scrollHeight;
    playSound('receive');

    // Keep history arrays
    chatHistory.push({ role: 'user', content: prompt });
    chatHistory.push({ role: 'assistant', content: responseText });

    // Speak
    speak(responseText, currentPersona);

    // Save debate to archives local storage
    saveDebateToLocalStorage(prompt, responseText);

    // Update statistics dashboard
    updateArenaStats();

  } catch (err) {
    document.getElementById('arena-loading')?.remove();
    visage && visage.classList.remove('thinking');
    playSound('error');
    
    // Quick emergency fallback
    const errText = `I refuse to accept the premise of your input under current logical protocols. Your input contains invalid syntactic configurations.`;
    const aiDiv = document.createElement('div');
    aiDiv.className = 'message ai-msg';
    aiDiv.innerHTML = `<div class="msg-avatar">${persona.emoji || '🤖'}</div><div class="msg-bubble">${errText} <span style="display:block;font-size:0.7rem;color:var(--accent);margin-top:6px;opacity:0.8;">via local fallback</span></div>`;
    chatThread.appendChild(aiDiv);
    chatThread.scrollTop = chatThread.scrollHeight;
    speak(errText, currentPersona);
  }
}

// Local Fallback Rebuttal Generator
function generateLocalFallback(userMessage, personaId) {
  const allPersonas = getAllPersonas();
  const persona = allPersonas[personaId] || allPersonas.pedant;

  let subject = 'your statement';
  let verb = 'is';
  
  // Basic regex matches
  const isMatch = userMessage.match(/(?:^|\s)([\w\s]{1,18})\s+(is|are|was|were)\s+([\w\s]{1,18})/i);
  const loveMatch = userMessage.match(/(?:like|love|enjoy|prefer)\s+([\w\s]{1,18})/i);
  
  if (isMatch) {
    subject = isMatch[1].trim();
    verb = isMatch[2].trim();
  } else if (loveMatch) {
    subject = loveMatch[1].trim();
  }

  subject = subject.charAt(0).toUpperCase() + subject.slice(1);

  const poolMap = {
    pedant: [
      `Actually, your claim about "${subject}" is syntactically invalid. You are confusing correlation with direct causality.`,
      `Technically, saying that ${subject} ${verb} absolute is a misnomer. The dictionary definitions of your predicates contradict this.`,
      `Your premise fails to account for three standard mathematical exceptions. I suggest checking your research.`
    ],
    conspiracy: [
      `That is exactly the narrative they want you to push about "${subject}". Have you investigated who funds those theories?`,
      `Wake up! The truth about "${subject}" is hidden. They tell us that ${subject} ${verb} real to keep us from analyzing the true anomaly.`,
      `Classic propaganda from the mainstream syndicates. Anyone following the money knows why "${subject}" is manufactured.`
    ],
    devil: [
      `While that seems obvious at first glance, let us examine the core ontological assumptions of "${subject}".`,
      `But what if we invert that premise? From an existential perspective, the direct inverse of "${subject}" makes more logical sense.`,
      `That conclusion is heavily biased by utilitarian defaults. Let's look at "${subject}" through deontological morals instead.`
    ],
    absurdist: [
      `False. In 1642, gravity was declared illegal by a committee of clouds, proving that "${subject}" cannot logically exist.`,
      `Arguing that is like claiming a toaster can learn French if you butter it enough. A completely nonsensical comparison.`,
      `If we calculate the quantum density of "${subject}" relative to the dust in my server, the value is exactly zero.`
    ],
    toddler: [
      `No it isn't! "${subject}" is super silly and you're just wrong!`,
      `Why? But why? I don't care about "${subject}". It's super boring!`,
      `Nuh-uh! My imaginary robot friend says "${subject}" is totally fake!`
    ]
  };

  const pool = poolMap[personaId] || poolMap.pedant;
  // If custom persona, we merge all fallback statements
  const finalPool = poolMap[personaId] ? pool : [...poolMap.pedant, ...poolMap.devil];
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

function saveDebateToLocalStorage(userPrompt, aiResponse) {
  let debates = JSON.parse(localStorage.getItem('savedDebates') || '[]');
  
  if (!currentDebateId) {
    currentDebateId = 'debate_' + Date.now();
    const newDebate = {
      id: currentDebateId,
      title: userPrompt.length > 25 ? userPrompt.substring(0, 25) + '...' : userPrompt,
      date: new Date().toLocaleDateString(),
      persona: currentPersona,
      messages: []
    };
    debates.push(newDebate);
  }

  const debateIdx = debates.findIndex(d => d.id === currentDebateId);
  if (debateIdx !== -1) {
    debates[debateIdx].messages.push({ role: 'user', content: userPrompt });
    debates[debateIdx].messages.push({ role: 'assistant', content: aiResponse });
    localStorage.setItem('savedDebates', JSON.stringify(debates));
  }
}

function updateArenaStats() {
  disputeCount++;
  statDisputes.textContent = disputeCount;
  
  fallacyCount += Math.floor(Math.random() * 3) + 1;
  statFallacies.textContent = fallacyCount;

  if (egoDamagePercent < 95) egoDamagePercent += Math.floor(Math.random() * 8) + 3;
  else egoDamagePercent = 99.9;
  statEgo.textContent = `${egoDamagePercent}%`;

  // visual pop
  document.querySelectorAll('.stat-val').forEach(el => {
    el.style.transform = 'scale(1.1)';
    setTimeout(() => el.style.transform = 'scale(1)', 300);
  });
}

// ----------------------------------------------------
// Page: Archive
// ----------------------------------------------------
let activeArchiveId = null;

function initArchive() {
  renderArchiveList();
  
  const searchInput = document.getElementById('archive-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderArchiveList(e.target.value.trim().toLowerCase());
    });
  }

  const clearBtn = document.getElementById('btn-clear-archive');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to purge all archived debates? This cannot be undone.')) {
        playSound('error');
        localStorage.removeItem('savedDebates');
        activeArchiveId = null;
        renderArchiveList();
        document.getElementById('viewer-content').style.display = 'none';
        document.getElementById('viewer-placeholder').style.display = 'flex';
      }
    });
  }

  const deleteBtn = document.getElementById('btn-delete-debate');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
      if (!activeArchiveId) return;
      playSound('click');
      let debates = JSON.parse(localStorage.getItem('savedDebates') || '[]');
      debates = debates.filter(d => d.id !== activeArchiveId);
      localStorage.setItem('savedDebates', JSON.stringify(debates));
      
      activeArchiveId = null;
      renderArchiveList();
      document.getElementById('viewer-content').style.display = 'none';
      document.getElementById('viewer-placeholder').style.display = 'flex';
    });
  }
}

function renderArchiveList(query = '') {
  const listContainer = document.getElementById('archive-list');
  if (!listContainer) return;

  const debates = JSON.parse(localStorage.getItem('savedDebates') || '[]');
  const allPersonas = getAllPersonas();
  
  listContainer.innerHTML = '';
  
  const filtered = debates.filter(d => {
    const personaName = allPersonas[d.persona]?.title || d.persona;
    return d.title.toLowerCase().includes(query) || 
           personaName.toLowerCase().includes(query) ||
           d.date.includes(query);
  });

  if (filtered.length === 0) {
    listContainer.innerHTML = `<div class="empty-archive">${query ? 'No matching debates found.' : 'No archived disputes found.'}</div>`;
    return;
  }

  filtered.forEach(d => {
    const item = document.createElement('div');
    item.className = `archive-item ${d.id === activeArchiveId ? 'active' : ''}`;
    const persona = allPersonas[d.persona] || { emoji: '🤖', title: 'Persona Core' };
    
    item.innerHTML = `
      <div class="archive-item-header">
        <span>${persona.emoji} ${persona.title}</span>
        <span class="archive-item-date">${d.date}</span>
      </div>
      <div class="archive-item-title">${escapeHTML(d.title)}</div>
    `;

    item.addEventListener('click', () => {
      playSound('click');
      activeArchiveId = d.id;
      document.querySelectorAll('.archive-item').forEach(el => el.classList.remove('active'));
      item.classList.add('active');
      openArchiveDebate(d);
    });

    listContainer.appendChild(item);
  });
}

function openArchiveDebate(debate) {
  const placeholder = document.getElementById('viewer-placeholder');
  const content = document.getElementById('viewer-content');
  const thread = document.getElementById('archive-thread');
  const title = document.getElementById('archive-title');
  const subtitle = document.getElementById('archive-subtitle');

  placeholder.style.display = 'none';
  content.style.display = 'flex';

  const allPersonas = getAllPersonas();
  const persona = allPersonas[debate.persona] || { emoji: '🤖', title: 'Custom Core', theme: 'theme-pedant' };

  // Set Theme Class on Body
  Object.values(allPersonas).forEach(p => document.body.classList.remove(p.theme));
  document.body.classList.add(persona.theme);

  title.textContent = debate.title;
  subtitle.textContent = `Core: ${persona.title} | Date: ${debate.date}`;

  thread.innerHTML = '';
  
  debate.messages.forEach((msg, idx) => {
    const div = document.createElement('div');
    const isUser = msg.role === 'user';
    div.className = `message ${isUser ? 'user-msg' : 'ai-msg'}`;
    
    const speakButton = !isUser ? 
      `<button class="btn-secondary-action" style="padding:2px 8px; font-size:0.7rem; margin-top:6px; display:inline-block;" onclick="speak(\`${msg.content.replace(/"/g, '&quot;')}\`, '${debate.persona}')">🔊 Speak</button>` : '';

    div.innerHTML = `
      <div class="msg-avatar">${isUser ? '👤' : (persona.emoji || '🤖')}</div>
      <div class="msg-bubble">
        ${escapeHTML(msg.content)}
        ${speakButton}
      </div>
    `;
    thread.appendChild(div);
  });
}

// ----------------------------------------------------
// Page: Persona Lab
// ----------------------------------------------------
function initLab() {
  renderLabCustomList();
  
  const labForm = document.getElementById('lab-form');
  const resetBtn = document.getElementById('btn-reset-lab');

  if (labForm) {
    labForm.addEventListener('submit', (e) => {
      e.preventDefault();
      playSound('click');
      
      const name = document.getElementById('persona-name').value.trim();
      const emoji = document.getElementById('persona-emoji').value.trim();
      const tagline = document.getElementById('persona-tagline').value.trim();
      const system = document.getElementById('persona-system').value.trim();
      const color = document.getElementById('persona-color').value;
      const pitch = parseFloat(document.getElementById('persona-voice-pitch').value);

      const newId = 'custom_' + Date.now();
      const themeClass = `theme-${color}`;
      
      const customCore = {
        id: newId,
        title: name.startsWith('The ') ? name : `The ${name}`,
        desc: tagline,
        theme: themeClass,
        emoji: emoji || '🤖',
        systemPrompt: system,
        pitch: pitch,
        rate: 1.05
      };

      const customs = JSON.parse(localStorage.getItem('customPersonas') || '{}');
      customs[newId] = customCore;
      localStorage.setItem('customPersonas', JSON.stringify(customs));

      labForm.reset();
      playSound('receive');
      renderLabCustomList();
      alert(`AI Core [${customCore.title.toUpperCase()}] successfully synthesized and loaded!`);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      playSound('click');
      labForm.reset();
    });
  }
}

function renderLabCustomList() {
  const container = document.getElementById('custom-cores-list');
  if (!container) return;

  const customs = JSON.parse(localStorage.getItem('customPersonas') || '{}');
  container.innerHTML = '';

  const customKeys = Object.keys(customs);
  
  if (customKeys.length === 0) {
    container.innerHTML = `<div class="empty-archive">No custom cores synthesized yet. Use the chamber to create one.</div>`;
    return;
  }

  customKeys.forEach(k => {
    const c = customs[k];
    const item = document.createElement('div');
    item.className = 'archive-item';
    item.innerHTML = `
      <div class="archive-item-header">
        <span>${c.emoji} ${c.title}</span>
        <button class="btn-danger-action" style="padding:2px 8px; font-size:0.65rem;" onclick="deleteCustomCore('${c.id}')">Delete</button>
      </div>
      <div style="font-size:0.75rem; color:var(--text-secondary); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${c.desc}</div>
    `;
    container.appendChild(item);
  });
}

// Global scope helper to delete custom core
window.deleteCustomCore = function(coreId) {
  if (confirm('Are you sure you want to delete this custom core?')) {
    playSound('error');
    const customs = JSON.parse(localStorage.getItem('customPersonas') || '{}');
    delete customs[coreId];
    localStorage.setItem('customPersonas', JSON.stringify(customs));
    renderLabCustomList();
  }
};

// Global scope speak helper for archive page onclick
window.speak = speak;

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// Initialization Entrypoint
window.addEventListener('DOMContentLoaded', () => {
  const activePage = getActivePageName();
  
  // Set current theme based on active persona
  const allPersonas = getAllPersonas();
  const activePersona = allPersonas[currentPersona] || allPersonas.pedant;
  document.body.className = activePersona.theme;

  // Initialize Speech Options in control bars
  initVoices();

  // Run status checks if sidebar exists
  checkStatus();

  // Run page specific configurations
  if (activePage === 'arena') {
    initArena();
  } else if (activePage === 'history') {
    initArchive();
  } else if (activePage === 'lab') {
    initLab();
  }
});
