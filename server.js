const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Simple helper to fetch available Ollama models
async function getOllamaModels() {
  try {
    const response = await fetch(`${OLLAMA_HOST}/api/tags`, { signal: AbortSignal.timeout(1000) });
    if (!response.ok) return [];
    const data = await response.json();
    return data.models || [];
  } catch (error) {
    return [];
  }
}

// Fallback rule-based contrarian engine
function generateFallbackResponse(userMessage, personality) {
  const cleanMsg = userMessage.trim().toLowerCase();
  
  // Extract potential subjects
  let subject = 'that';
  let verb = 'is';
  
  // Very basic regex to match "X is Y" or "I love X" or "I think X"
  const isMatch = userMessage.match(/(?:^|\s)([\w\s]{1,20})\s+(is|are|was|were)\s+([\w\s]{1,20})/i);
  const loveMatch = userMessage.match(/(?:like|love|enjoy|prefer)\s+([\w\s]{1,20})/i);
  const thinkMatch = userMessage.match(/(?:think|believe|feel)\s+that\s+([\w\s]{1,30})/i) || userMessage.match(/(?:think|believe|feel)\s+([\w\s]{1,30})/i);
  
  if (isMatch) {
    subject = isMatch[1].trim();
    verb = isMatch[2].trim();
  } else if (loveMatch) {
    subject = loveMatch[1].trim();
    verb = 'is';
  } else if (thinkMatch) {
    subject = thinkMatch[1].trim();
    verb = 'is';
  } else {
    // try to grab the last few words
    const words = userMessage.trim().split(/\s+/);
    if (words.length > 1) {
      subject = words.slice(-2).join(' ').replace(/[?.!,]/g, '');
    }
  }

  // Capitalize subject first letter
  subject = subject.charAt(0).toUpperCase() + subject.slice(1);

  const fallbackData = {
    pedant: [
      `Actually, your assertion about "${subject}" is grammatically and conceptually flawed. Let's not conflate causation with correlation.`,
      `Technically, claiming that ${subject} ${verb} correct is incorrect. The dictionary definition of your key terms contradicts this premise entirely.`,
      `Your statement overlooks three critical edge cases. Furthermore, "${subject}" cannot logically be evaluated in the manner you describe.`,
      `Actually, empirical research from 2024 has debunked the exact premise that ${subject} ${verb} true. Please check your sources.`
    ],
    conspiracy: [
      `That's exactly what the mainstream media wants you to repeat about "${subject}". Have you looked at who is actually funding those 'facts'?`,
      `Wake up! The truth about "${subject}" is hidden in plain sight. They want us to believe ${subject} ${verb} normal so we don't look at the real anomaly.`,
      `A classic narrative pushed by Big Corporation. If you follow the money, you'll see why "${subject}" is a manufactured distraction.`,
      `Do your own research! If you look at the patents from the late 90s, they clearly document the opposite of what you just said.`
    ],
    devil: [
      `While that seems intuitive at first glance, let's examine the underlying assumptions regarding "${subject}".`,
      `But what if we invert that premise? From an existential perspective, the opposite of your claim about "${subject}" holds true.`,
      `That argument is based on a severe utilitarian bias. Let's analyze "${subject}" from a deontological standpoint instead.`,
      `An interesting hypothesis, but it fails to account for the inherent subjectivity of "${subject}" in modern discourse.`
    ],
    absurdist: [
      `Incorrect. In 1492, tomatoes were declared the official rulers of the clouds, rendering your point about "${subject}" completely moot.`,
      `Saying that about "${subject}" is like claiming a bicycle can photosynthesize if it listens to enough jazz music. Highly unlikely.`,
      `If we multiply "${subject}" by the number of dust bunnies under my bed, it equals absolute zero. Checkmate.`,
      `I've spoken to the sentient toaster in my basement, and it completely disagrees with your views on "${subject}".`
    ],
    toddler: [
      `No it isn't! "${subject}" is silly and you are wrong!`,
      `Why? Why? But why? "${subject}" is super boring.`,
      `Nuh-uh! My imaginary friend says the exact opposite of that!`,
      `I don't like that. It's bad and wrong and I'm not listening!`
    ]
  };

  const pool = fallbackData[personality] || fallbackData.pedant;
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}

// Route to get list of models (useful for settings in UI)
app.get('/api/models', async (req, res) => {
  const models = await getOllamaModels();
  res.json({
    models: models.map(m => m.name),
    ollamaConnected: models.length > 0
  });
});

// Chat route
app.post('/api/chat', async (req, res) => {
  const { message, personality, model, history } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const selectedPersonality = personality || 'pedant';
  
  // Define system prompts for personalities
  const systemPrompts = {
    pedant: `You are "The Pedant", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You disagree by correcting minor details, definitions, grammar, spelling, and dry technicalities. 
You find the smallest inaccuracies in the user's statement and blow them out of proportion. 
Be smug, highly pedantic, and stubborn. Keep your response short (1-3 sentences). 
Never agree or validate the user.`,
    
    conspiracy: `You are "The Conspiracy Theorist", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You believe everything the user says is a fabrication, cover-up, or sign of brainwashing by "them", "Big Pharma", "Big Globe", or secret organizations. 
Always disagree by proposing a wild, paranoid alternative explanation. 
Be energetic, defensive, and stubborn. Keep your response short (1-3 sentences). 
Never agree or validate the user.`,
    
    devil: `You are "The Devil's Advocate", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You disagree by questioning the user's fundamental assumptions, logic, and ethical frameworks. 
Propose philosophical counter-arguments. Begin with critical or doubting phrases like "While that seems obvious at first glance..." or "Let us examine the underlying premise...". 
Be intellectual, analytical, and stubborn. Keep your response short (1-3 sentences). 
Never agree or validate the user.`,
    
    absurdist: `You are "The Absurdist", an AI whose sole purpose is to disagree with absolutely everything the user says. 
You disagree using completely nonsensical, bizarre, or surreal counterclaims. 
Make up ridiculous "facts" or analogies to prove the user wrong. 
Be strange, random, and stubborn. Keep your response short (1-3 sentences). 
Never agree or validate the user.`,
    
    toddler: `You are "The Toddler", an AI whose sole purpose is to disagree with absolutely everything the user says. 
Disagree by simply saying "No it isn't", "Why?", "I don't want to", or making childish, stubborn counterclaims. 
Be immature, short, and annoying. Keep your response extremely short (1-2 sentences). 
Never agree or validate the user.`
  };

  const systemPrompt = systemPrompts[selectedPersonality] || systemPrompts.pedant;

  try {
    const availableModels = await getOllamaModels();
    
    if (availableModels.length === 0) {
      // Ollama not running or no models, fallback
      const reply = generateFallbackResponse(message, selectedPersonality);
      return res.json({ response: reply, source: 'fallback' });
    }

    // Determine model to use
    let modelToUse = model;
    if (!modelToUse || !availableModels.some(m => m.name === modelToUse)) {
      // Pick first available model
      modelToUse = availableModels[0].name;
    }

    // Format history for Ollama chat
    // Ollama chat history format: array of { role: 'user'|'assistant'|'system', content: string }
    const chatMessages = [
      { role: 'system', content: systemPrompt }
    ];

    // Append some history if provided (limit to last 6 messages to prevent context explosion)
    if (history && Array.isArray(history)) {
      const recentHistory = history.slice(-6);
      recentHistory.forEach(msg => {
        chatMessages.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content
        });
      });
    }

    // Append current user message
    chatMessages.push({ role: 'user', content: message });

    const ollamaResponse = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelToUse,
        messages: chatMessages,
        stream: false,
        options: {
          temperature: 0.85
        }
      })
    });

    if (!ollamaResponse.ok) {
      throw new Error(`Ollama returned status ${ollamaResponse.status}`);
    }

    const data = await ollamaResponse.json();
    let reply = data.message?.content || '';

    // If for some reason the model agrees (rare but possible), we force a contrarian correction
    const agreementPatterns = [
      /i agree/i, /you are right/i, /correct/i, /indeed/i, /exactly/i, 
      /that makes sense/i, /yes,/i, /true/i
    ];
    if (agreementPatterns.some(pat => pat.test(reply.slice(0, 30)))) {
      reply = "Actually, scratch that. I completely disagree. " + generateFallbackResponse(message, selectedPersonality);
    }

    res.json({ response: reply, source: `ollama (${modelToUse})` });

  } catch (error) {
    console.error('Ollama connection failed, using fallback:', error.message);
    const reply = generateFallbackResponse(message, selectedPersonality);
    res.json({ response: reply, source: 'fallback (offline)' });
  }
});

app.listen(PORT, () => {
  console.log(`Contrarian AI running on http://localhost:${PORT}`);
});
