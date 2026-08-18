import React, { useState, useCallback } from "react";
import { ActionFeedback } from "./components/action-feedback";
import { QuranReaderView } from "./components/QuranReaderView";
import { KhatmahView } from "./components/KhatmahView";
import { IstikharaView } from "./components/IstikharaView";
import { DevotionsView } from "./components/DevotionsView";
import { CalculatorsView } from "./components/CalculatorsView";
import { RisalahView } from "./components/RisalahView";
import { MehdiAIChatModal } from "./components/MehdiAIChatModal";
import { PrayerWidget } from "./components/PrayerWidget";
import {
  BookOpen,
  Users,
  Compass,
  BookMarked,
  Calculator,
  BookCopy,
  Bot,
  Menu,
  X,
} from "lucide-react";

type ViewType =
  | "home"
  | "quran"
  | "khatmah"
  | "istikhara"
  | "devotions"
  | "calculators"
  | "risalah";

const menuItems: { id: ViewType; label: string; icon: React.ReactNode; description: string }[] = [
  { id: "quran", label: "القرآن الكريم", icon: <BookOpen className="w-6 h-6" />, description: "قراءة القرآن مع التفسير والعلامات" },
  { id: "khatmah", label: "الختمات الجماعية", icon: <Users className="w-6 h-6" />, description: "شارك في ختم القرآن مع المسلمين" },
  { id: "istikhara", label: "الاستخارة", icon: <Compass className="w-6 h-6" />, description: "استخارة القرآن بالصفحات الفردية" },
  { id: "devotions", label: "الأدعية والزيارات", icon: <BookMarked className="w-6 h-6" />, description: "أدعية وزيارات والصحيفة السجادية" },
  { id: "risalah", label: "الرسائل الفقهية", icon: <BookCopy className="w-6 h-6" />, description: "رسائل 23 مرجع فقهي - 97 كتاب" },
  { id: "calculators", label: "الحاسبات الفقهية", icon: <Calculator className="w-6 h-6" />, description: "المسبحة والقضاء والمواريث والخمس" },
];

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>("home");
  const [showMehdiChat, setShowMehdiChat] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; message: string }>({ visible: false, message: "" });
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const showFeedback = useCallback((msg: string) => {
    setFeedback({ visible: true, message: msg });
    setTimeout(() => setFeedback({ visible: false, message: "" }), 2500);
  }, []);

  const renderView = () => {
    switch (currentView) {
      case "quran":
        return <QuranReaderView showFeedback={showFeedback} />;
      case "khatmah":
        return <KhatmahView showFeedback={showFeedback} />;
      case "istikhara":
        return <IstikharaView showFeedback={showFeedback} />;
      case "devotions":
        return <DevotionsView showFeedback={showFeedback} />;
      case "calculators":
        return <CalculatorsView showFeedback={showFeedback} />;
      case "risalah":
        return <RisalahView showFeedback={showFeedback} />;
      default:
        return renderHome();
    }
  };

  const renderHome = () => (
    <div className="space-y-6 pb-12">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#4A5D4E] to-[#3d4d40] p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
        </div>
        <div className="relative z-10 text-center space-y-5">
          <PrayerWidget />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F9F7F5]">
      {/* Top Nav */}
      <header className="sticky top-0 z-30 bg-[#F9F7F5]/90 backdrop-blur-md border-b border-[#E6E0D8]">
        <div className="max-w-4xl mx-auto px-4 py-3 grid grid-cols-3 items-center">
          <button type="button" onClick={() => setSidebarOpen(!sidebarOpen)} className="justify-self-start p-2 rounded-xl text-[#8C7E6E] hover:text-[#2D241E] hover:bg-[#E6E0D8] transition-colors cursor-pointer">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <h1
            className="justify-self-center text-lg font-bold font-serif text-[#2D241E] cursor-pointer"
            onClick={() => { setCurrentView("home"); setSidebarOpen(false); }}
          >
            نسيم
          </h1>
          <div className="justify-self-end w-9" />
        </div>
      </header>

      {/* Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-20" onClick={() => setSidebarOpen(false)}>
          <div className="absolute inset-0 bg-[#2D241E]/40" />
          <div className="absolute top-0 right-0 w-72 h-full bg-white border-l border-[#E6E0D8] shadow-xl p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[#2D241E] mb-4">القائمة</h3>
            <button
              type="button"
              onClick={() => { setCurrentView("home"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-right cursor-pointer transition-colors ${currentView === "home" ? "bg-[#F1EFEC] text-[#4A5D4E]" : "text-[#8C7E6E] hover:bg-[#F1EFEC]"}`}
            >
              <span className="text-sm font-bold">الرئيسية</span>
            </button>
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setCurrentView(item.id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-right cursor-pointer transition-colors ${currentView === item.id ? "bg-[#F1EFEC] text-[#4A5D4E]" : "text-[#8C7E6E] hover:bg-[#F1EFEC]"}`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="text-sm font-bold">{item.label}</span>
              </button>
            ))}
            <div className="border-t border-[#E6E0D8] pt-3 mt-3">
              <button
                type="button"
                onClick={() => { setShowMehdiChat(true); setSidebarOpen(false); }}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-right cursor-pointer transition-colors text-[#8C7E6E] hover:bg-[#F1EFEC] hover:text-[#4A5D4E]"
              >
                <span className="shrink-0"><Bot className="w-6 h-6" /></span>
                <span className="text-sm font-bold">مجيب - المساعد الذكي</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-6">
        {renderView()}
      </main>

      {/* AI Chat Modal */}
      <MehdiAIChatModal visible={showMehdiChat} onClose={() => setShowMehdiChat(false)} />

      {/* Feedback Toast */}
      <ActionFeedback visible={feedback.visible} message={feedback.message} />
    </div>
  );
}
