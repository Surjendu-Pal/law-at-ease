export type Language = "en" | "hi" | "bn";

export const translations: Record<Language, Record<string, string>> = {
  en: {
    home: "Home", services: "Legal services", assistant: "AI assistant", rights: "Know your rights",
    about: "About", emergency: "Emergency help", language: "Language", theme: "Theme",
    heroEyebrow: "AI-powered legal awareness platform", heroTitle: "Understand the law. Protect your rights.",
    heroText: "Clear legal information, official help and practical next steps, in one calm place.",
    askAssistant: "Ask the legal assistant", exploreServices: "Explore services",
    legalInfo: "General information only. This platform is not a law firm and does not replace a qualified lawyer.",
    search: "Search", filters: "Filters", verified: "Source checked", notVerified: "Needs verification",
    call: "Call", copy: "Copy number", copied: "Copied", officialSource: "Official source",
    send: "Send", newConversation: "New conversation", clear: "Clear", analyze: "Analyze document",
    noAi: "Live AI requires an API key. The directories and official links remain available.",
    chooseFile: "Choose a PDF or image", consent: "I understand that extracted text will be sent to an external AI provider for analysis.",
    continue: "Continue", cancel: "Cancel"
  },
  hi: {
    home: "मुखपृष्ठ", services: "कानूनी सेवाएँ", assistant: "AI सहायक", rights: "अपने अधिकार जानें",
    about: "परिचय", emergency: "आपातकालीन सहायता", language: "भाषा", theme: "थीम",
    heroEyebrow: "AI-संचालित कानूनी जागरूकता मंच", heroTitle: "कानून समझें। अपने अधिकार सुरक्षित रखें।",
    heroText: "स्पष्ट कानूनी जानकारी, आधिकारिक सहायता और अगले व्यावहारिक कदम — एक ही जगह।",
    askAssistant: "कानूनी सहायक से पूछें", exploreServices: "सेवाएँ देखें",
    legalInfo: "यह केवल सामान्य जानकारी है। यह मंच कानूनी फर्म नहीं है और योग्य वकील की सलाह का विकल्प नहीं है।",
    search: "खोजें", filters: "फ़िल्टर", verified: "स्रोत जाँचा गया", notVerified: "सत्यापन आवश्यक",
    call: "कॉल करें", copy: "नंबर कॉपी करें", copied: "कॉपी किया गया", officialSource: "आधिकारिक स्रोत",
    send: "भेजें", newConversation: "नई बातचीत", clear: "साफ़ करें", analyze: "दस्तावेज़ का विश्लेषण करें",
    noAi: "लाइव AI के लिए API कुंजी आवश्यक है। निर्देशिकाएँ और आधिकारिक लिंक उपलब्ध रहेंगे।",
    chooseFile: "PDF या छवि चुनें", consent: "मैं समझता/समझती हूँ कि निकाला गया पाठ विश्लेषण के लिए बाहरी AI प्रदाता को भेजा जाएगा।",
    continue: "आगे बढ़ें", cancel: "रद्द करें"
  },
  bn: {
    home: "হোম", services: "আইনি পরিষেবা", assistant: "AI সহায়ক", rights: "আপনার অধিকার জানুন",
    about: "পরিচিতি", emergency: "জরুরি সহায়তা", language: "ভাষা", theme: "থিম",
    heroEyebrow: "AI-চালিত আইনি সচেতনতা প্ল্যাটফর্ম", heroTitle: "আইন বুঝুন। আপনার অধিকার রক্ষা করুন।",
    heroText: "সহজ আইনি তথ্য, সরকারি সহায়তা এবং পরবর্তী পদক্ষেপ—এক জায়গায়।",
    askAssistant: "আইনি সহায়ককে জিজ্ঞাসা করুন", exploreServices: "পরিষেবাগুলি দেখুন",
    legalInfo: "এটি সাধারণ তথ্য মাত্র। এই প্ল্যাটফর্ম আইন সংস্থা নয় এবং যোগ্য আইনজীবীর বিকল্প নয়।",
    search: "খুঁজুন", filters: "ফিল্টার", verified: "উৎস যাচাই করা হয়েছে", notVerified: "যাচাই প্রয়োজন",
    call: "কল করুন", copy: "নম্বর কপি করুন", copied: "কপি হয়েছে", officialSource: "সরকারি উৎস",
    send: "পাঠান", newConversation: "নতুন কথোপকথন", clear: "মুছুন", analyze: "নথি বিশ্লেষণ করুন",
    noAi: "লাইভ AI ব্যবহারে API কী প্রয়োজন। ডিরেক্টরি ও সরকারি লিঙ্ক উপলব্ধ থাকবে।",
    chooseFile: "PDF বা ছবি বাছুন", consent: "আমি বুঝেছি যে বিশ্লেষণের জন্য নিষ্কাশিত লেখা বাহ্যিক AI প্রদানকারীর কাছে পাঠানো হবে।",
    continue: "চালিয়ে যান", cancel: "বাতিল"
  }
};
