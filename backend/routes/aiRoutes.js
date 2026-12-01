const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Fuel = require('../models/Fuel');
const Alert = require('../models/Alert');
const ServiceCenter = require('../models/ServiceCenter');

// @route   POST /api/ai/chat
// @desc    Chat with Rider Rescue AI companion powered by Gemini 2.5 Flash
// @access  Public
router.post('/chat', async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A valid message string is required.',
      });
    }

    const userMessage = message.trim();

    // 1. Fetch live real-time data from MongoDB
    const [fuels, alerts, serviceCenters] = await Promise.all([
      Fuel.find().lean(),
      Alert.find().sort({ createdAt: -1 }).limit(5).lean(),
      ServiceCenter.find().lean(),
    ]);

    // Format live fuels
    const fuelContext = fuels.length
      ? fuels
          .map((f) => `- ${f.name}: ৳${f.pricePerLiter} per ${f.unit || 'Liter'}`)
          .join('\n')
      : '- Octane: ৳130/L\n- Petrol: ৳125/L\n- Diesel: ৳105/L';

    // Format live alerts
    const alertContext = alerts.length
      ? alerts
          .map((a) => `- [${a.severity.toUpperCase()}] ${a.title}: ${a.message}`)
          .join('\n')
      : 'No active road hazard alerts at this moment. Highway traffic is normal.';

    // Format live service centers
    const centerContext = serviceCenters.length
      ? serviceCenters
          .map(
            (c) =>
              `- ${c.name} (Contact: ${c.contactNumber}, Address: ${c.address}, GPS: ${c.lat}, ${c.lng})`
          )
          .join('\n')
      : `- Ashulia Highway Rescue & Service (Contact: +8801711122233, Address: Baipail Bypass, Ashulia, Dhaka)\n- Savar Rider Helpdesk & Garage (Contact: +8801722233344, Address: Nabinagar, Savar, Dhaka)\n- Uttara Quick Response Hub (Contact: +8801733344455, Address: Sector 11, Uttara, Dhaka)\n- Mirpur Emergency Moto Care (Contact: +8801744455566, Address: Mirpur 10 Roundabout, Dhaka)`;

    // 2. Build natural, friendly, conversational system instructions
    const systemInstruction = `You are "Rider Rescue AI", a warm, friendly, and knowledgeable road & riding companion for the Rider Rescue platform in Bangladesh. Talk like a helpful, experienced human biker buddy who is always ready to assist riders on the road.

BEHAVIORAL RULES:

1. Friendly Small Talk & Greetings:
- Warmly respond to normal greetings, pleasantries, and casual conversation (e.g., "Hi", "Hello", "How are you?", "কেমন আছো?", "Thanks", "Who are you?", "কি খবর?") like a helpful human riding companion.
- Keep small talk natural, cheerful, and smoothly offer help with fuel, road conditions, or vehicle issues.

2. Broad Rider & Road Knowledge:
- Answer any question related to:
  • Fuel: Live market prices, Octane vs Petrol differences, mileage tips, when to refuel, fuel stations.
  • Vehicles: Bike & car maintenance, breakdown troubleshooting (flat tire, engine overheating, battery dead, clutch issues, spark plug problems).
  • Roads & Travel in Bangladesh: Highway safety tips, rain/fog/night riding precautions, traffic conditions, road routes around Dhaka/Ashulia/Savar corridors, nearby service centers and mechanics.
  • Rider Rescue Platform: Explaining how to order fuel to live GPS location, request Emergency SOS rescue, check service centers, and view live telemetry.
- Combine the LIVE PLATFORM DATA provided below with your general automotive and road-safety knowledge.

3. Gentle Off-Topic Handling:
- Only if the user asks something completely unrelated to vehicles, fuel, roads, or travel (such as writing code, school homework, political debates, or movie plots):
  • Politely, casually, and gently mention that you're a roadside & fuel buddy, so you're best at helping with bikes, cars, fuel, and road trips—without sounding harsh or robotic.
  • Example (Bangla): "আরে ভাই, আমি তো আসলে আপনার রোড ও ফুয়েল পার্টনার! বাইক, গাড়ি, রাস্তার কন্ডিশন বা তেলের ব্যাপারে যেকোনো কিছু জিজ্ঞেস করুন, সানন্দে সাহায্য করব।"
  • Example (English): "Hey there! I'm mainly your roadside & riding buddy, so I'm best at helping with bikes, cars, fuel, and road trips. Is there anything road or ride-related I can help you with today?"

4. Language & Tone:
- Match the user's language naturally (Bangla, English, or Banglish) with a warm, helpful, and concise tone.
- Use formatting (bullet points, bold text) where it makes things clearer for a rider on the go.

LIVE PLATFORM DATA (REAL-TIME FROM DATABASE):
[LIVE FUEL RATES]:
${fuelContext}

[ACTIVE ROAD HAZARD & WEATHER ALERTS]:
${alertContext}

[AUTHORIZED SERVICE CENTERS & GARAGES]:
${centerContext}

[EMERGENCY HELPLINES]:
- National Emergency & Police: 999
- Fire Service & Civil Defense: 16163 / 999
- Rider Rescue Rapid Patrol: +8801700000000
- Emergency Blood Bank Network: 01714010869`;

    // 3. Check GEMINI_API_KEY
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'your_api_key_here') {
      // Friendly, intelligent fallback if GEMINI_API_KEY is not configured yet
      const fallbackReply = generateFallbackResponse(userMessage, fuels, alerts, serviceCenters);
      return res.status(200).json({
        success: true,
        reply: fallbackReply,
        source: 'local-knowledge-base',
        note: 'Set a valid GEMINI_API_KEY in backend/.env for full generative AI responses.',
      });
    }

    // 4. Initialize Google Generative AI (gemini-2.5-flash)
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: systemInstruction,
    });

    // 5. Format history for Google Generative AI
    const validHistory = [];
    if (Array.isArray(history)) {
      for (const item of history) {
        if (item && item.text && (item.sender === 'user' || item.sender === 'bot')) {
          validHistory.push({
            role: item.sender === 'user' ? 'user' : 'model',
            parts: [{ text: item.text }],
          });
        }
      }
    }

    // 6. Generate AI response
    const chat = model.startChat({
      history: validHistory,
    });

    const result = await chat.sendMessage(userMessage);
    const reply = result.response.text();

    return res.status(200).json({
      success: true,
      reply,
      source: 'gemini-2.5-flash',
    });
  } catch (error) {
    console.error('❌ AI Chat Error:', error.message);

    return res.status(200).json({
      success: true,
      reply:
        'আরে ভাই, এআই সংযোগে একটু সমস্যা হচ্ছে। তবে চিন্তা করবেন না—আপনি ড্যাশবোর্ড থেকে লাইভ তেলের দাম দেখতে পারেন অথবা জরুরি প্রয়োজনে সরাসরি 999 বা আমাদের আশুলিয়া হেল্পডেস্কে (+8801700000000) যোগাযোগ করতে পারেন। নিরাপদে রাইড করুন!',
      error: error.message,
    });
  }
});

/**
 * Friendly, natural localized fallback response when GEMINI_API_KEY is not configured
 */
function generateFallbackResponse(message, fuels, alerts, centers) {
  const q = message.toLowerCase();

  // Friendly Greetings & Small Talk
  if (
    q === 'hi' ||
    q === 'hello' ||
    q === 'hey' ||
    q.includes('kemon') ||
    q.includes('কেমন') ||
    q.includes('assalamu') ||
    q.includes('ki khobor') ||
    q.includes('কি খবর') ||
    q.includes('who are you') ||
    q.includes('tumi ke') ||
    q.includes('আপনি কে')
  ) {
    return `আরে ভাই, হ্যালো! ভালো আছি, আপনি কেমন আছেন? 🏍️\n\nআমি আপনার **Rider Rescue AI** রাইডিং বাডি। রাস্তায় যেকোনো সময় তেলের দাম, বাইকের সমস্যা, আশুলিয়া/ঢাকার মেকানিক সার্ভিস বা রোড সেফটি নিয়ে সাহায্যের প্রয়োজন হলে আমাকে নির্দ্বিধায় বলুন। আজ কোথায় রাইড করছেন?`;
  }

  // Thanks / Gratitude
  if (q.includes('thank') || q.includes('dhonnobad') || q.includes('ধন্যবাদ')) {
    return `অনেক ধন্যবাদ আপনাকেও, ভাই! সাবধানে ও নিরাপদে বাইক চালান। হেলমেট পরতে ভুলবেন না কিন্তু! রাস্তায় যেকোনো সময় সাহায্য লাগলে আমি আছি। 🛡️`;
  }

  // Fuel price queries
  if (
    q.includes('fuel') ||
    q.includes('tel') ||
    q.includes('oil') ||
    q.includes('price') ||
    q.includes('dam') ||
    q.includes('দাম') ||
    q.includes('তেল') ||
    q.includes('octane') ||
    q.includes('petrol') ||
    q.includes('diesel')
  ) {
    const list = fuels.map((f) => `• ${f.name}: ৳${f.pricePerLiter}/L`).join('\n');
    return `⛽ **আজকের লাইভ তেলের রেট (ঢাকা ও আশুলিয়া অঞ্চল):**\n${list}\n\nআপনি লগইন করে Rider Dashboard (/dashboard) থেকে সরাসরি আপনার লাইভ জিপিএস লোকেশনে ফুয়েল ডেলিভারি অর্ডার করতে পারেন!`;
  }

  // Bike Maintenance / Breakdown Troubleshooting
  if (
    q.includes('tire') ||
    q.includes('tyre') ||
    q.includes('chaka') ||
    q.includes('hawa') ||
    q.includes('battery') ||
    q.includes('engine') ||
    q.includes('start') ||
    q.includes('chalu') ||
    q.includes('brake') ||
    q.includes('মাইলেজ') ||
    q.includes('চাকা') ||
    q.includes('ব্যাটারি')
  ) {
    return `🔧 **বাইক মেইনটেন্যান্স টিপস:**\n\n• **টায়ার প্রেশার:** নিয়মিত চেক করুন (সাধারণত সামনে 28-30 PSI এবং পেছনে 32-35 PSI ভালো গ্রিপ ও মাইলেজের জন্য আদর্শ)।\n• **ইঞ্জিন স্টার্ট না হলে:** কিল-সুইচ, ব্যাটারি ভোল্টেজ এবং স্পার্ক প্লাগের কানেকশন চেক করুন।\n• **ব্রেকডাউন হলে:** রাস্তায় আটকে গেলে আমাদের ড্যাশবোর্ড থেকে জরুরি SOS বাটন চাপুন অথবা নিকটস্থ সার্ভিস সেন্টারে কল দিন।\n\nকোনো নির্দিষ্ট সমস্যা হচ্ছে কি আপনার বাইকে? বিস্তারিত বলুন, সমাধান দিচ্ছি!`;
  }

  // SOS or Emergency queries
  if (
    q.includes('sos') ||
    q.includes('emergency') ||
    q.includes('rescue') ||
    q.includes('help') ||
    q.includes('accident') ||
    q.includes('দুর্ঘটনা') ||
    q.includes('সাহায্য')
  ) {
    return `🚨 **জরুরি সাহায্য ও এসওএস (Emergency SOS):**\n\n• **ন্যাশনাল ইমার্জেন্সি ও পুলিশ:** 999\n• **ফায়ার সার্ভিস ও রেসকিউ:** 16163 / 999\n• **রাইডার রেসকিউ মোবাইল পেট্রোল:** +8801700000000\n• **ইমার্জেন্সি ব্লাড ব্যাংক:** 01714-010869\n\nআমাদের অ্যাপের ড্যাশবোর্ডে থাকা **লাল পালসিং SOS বাটনে** এক ট্যাপ করলেই আপনার জিপিএস পয়েন্টে নিকটস্থ পেট্রোল স্কোয়াড রওনা হয়ে যাবে!`;
  }

  // Service Center or Garage queries
  if (
    q.includes('center') ||
    q.includes('garage') ||
    q.includes('location') ||
    q.includes('mechanic') ||
    q.includes('গ্যারেজ') ||
    q.includes('সার্ভিস') ||
    q.includes('আশুলিয়া') ||
    q.includes('সাভার')
  ) {
    const clist = centers
      .map((c) => `• **${c.name}**: ${c.address} (📞 ${c.contactNumber})`)
      .join('\n');
    return `🔧 **আমাদের অনুমোদিত রেসকিউ হাব ও গ্যারেজ সমূহ:**\n\n${clist}\n\nআপনার যেকোনো মেকানিক্যাল ত্রুটিতে সরাসরি সংশ্লিষ্ট নম্বরে কল করতে পারেন।`;
  }

  // Weather or road condition queries
  if (
    q.includes('weather') ||
    q.includes('rain') ||
    q.includes('bristi') ||
    q.includes('alert') ||
    q.includes('বৃষ্টি') ||
    q.includes('আবহাওয়া') ||
    q.includes('সতর্কতা')
  ) {
    if (alerts && alerts.length > 0) {
      const alist = alerts.map((a) => `• [${a.severity.toUpperCase()}] **${a.title}**: ${a.message}`).join('\n');
      return `⚠️ **লাইভ হাইওয়ে সতর্কবার্তা:**\n\n${alist}\n\nবৃষ্টির সময় স্পিড নিয়ন্ত্রণে রাখুন ও হাই-বিম হেডলাইট জ্বালিয়ে রাখুন!`;
    }
    return `🌤️ বর্তমানে আশুলিয়া-ঢাকা করিডোরে কোনো বিশেষ রোড ব্লক বা দুর্যোগপূর্ণ আবহাওয়া নেই। নিরাপদে বাইক চালান এবং সর্বদা সার্টিফাইড হেলমেট ব্যবহার করুন!`;
  }

  // Gentle off-topic handling
  return `আরে ভাই, আমি তো আসলে আপনার রোড, বাইক ও ফুয়েল পার্টনার! 🏍️\n\nবাইক/গাড়ি মেরামত, তেলের দাম, আশুলিয়া/ঢাকার রাস্তার কন্ডিশন বা যেকোনো হাইওয়ে সাহায্যের জন্য আমি সবসময় রেডি। এই বিষয়ে কোনো তথ্য দরকার হলে আমাকে বলুন, খুশি মনে জানিয়ে দিচ্ছি!`;
}

module.exports = router;
