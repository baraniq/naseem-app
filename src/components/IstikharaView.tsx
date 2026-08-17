import React, { useState, useEffect } from "react";
import { IstikharaEntry, IstikharaHistoryItem } from "../types";
import {
  getIstikharaHistory,
  addIstikharaHistory,
  clearIstikharaHistory,
} from "../lib/storage";
import { haptic } from "../lib/haptics";
import AppButton from "./AppButton";
import {
  BookOpen,
  AlertTriangle,
  History,
  HelpCircle,
  Clock,
  Trash2,
  CheckCircle2,
  Compass,
  ArrowLeftRight,
} from "lucide-react";

interface IstikharaViewProps {
  showFeedback: (msg: string) => void;
}

export const IstikharaView: React.FC<IstikharaViewProps> = ({ showFeedback }) => {
  const [pageInput, setPageInput] = useState<string>("");
  const [result, setResult] = useState<IstikharaEntry | null>(null);
  const [allResults, setAllResults] = useState<{ business: string; transaction: string; marriage: string; ayahText: string; pageNumber: number } | null>(null);
  const [message, setMessage] = useState<string>("");
  const [history, setHistory] = useState<IstikharaHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [istikharaData, setIstikharaData] = useState<Record<string, string[]>>({});

  useEffect(() => {
    getIstikharaHistory().then(setHistory);
  }, []);

  useEffect(() => {
    fetch("/data/istikharah/results.json")
      .then(res => res.json())
      .then(setIstikharaData)
      .catch(() => {});
  }, []);

  const handlePerformIstikhara = async () => {
    const pageNum = parseInt(pageInput, 10);
    if (!pageNum || pageNum < 1 || pageNum > 603 || pageNum % 2 === 0) {
      setMessage("أدخل صفحة فردية من 1 إلى 603.");
      setResult(null);
      haptic.warning();
      return;
    }
    const entry = istikharaData[String(pageNum)];
    if (!entry || !Array.isArray(entry) || entry.length < 4) {
      setMessage("لا توجد نتيجة لهذه الصفحة في الجدول.");
      setResult(null);
      haptic.warning();
      return;
    }

    const ayahInfo = entry[0] || "";

    const resultEntry: IstikharaEntry = {
      pageNumber: pageNum,
      surahName: ayahInfo.split("من سورة ")[1]?.split(":")[0] || "",
      ayahNumber: pageNum,
      ayahText: ayahInfo,
      verdict: "",
      summary: "",
      advice: "",
    };

    setResult(resultEntry);
    setAllResults({
      business: entry[1] || "",
      transaction: entry[2] || "",
      marriage: entry[3] || "",
      ayahText: ayahInfo,
      pageNumber: pageNum,
    });
    const updatedHistory = await addIstikharaHistory("استخارة", pageNum, resultEntry);
    setHistory(updatedHistory);
    setMessage("");
    haptic.success();
    showFeedback("ظهرت نتيجة الجدول وحُفظ السجل محليًا");
  };

  const handleClearHistory = async () => {
    await clearIstikharaHistory();
    setHistory([]);
    haptic.light();
    showFeedback("تم مسح سجل الاستخارات");
  };

  const quickPages = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 45, 101, 201, 293, 401, 441, 501, 561, 601, 603];

  const getVerdictStyle = (verdict: string) => {
    switch (verdict) {
      case "جيدة جداً":
        return { bg: "bg-[#D4E2D5]/40 border-[#4A5D4E] text-[#2D4232]", tag: "bg-[#4A5D4E] text-white", header: "text-[#2D4232]" };
      case "جيدة":
        return { bg: "bg-[#D4E2D5]/20 border-[#B8CEBA] text-[#2D4232]", tag: "bg-[#D4E2D5] text-[#2D4232] border border-[#B8CEBA]", header: "text-[#2D4232]" };
      case "فيها مشقة ثم فرج":
        return { bg: "bg-[#FFE5D9]/40 border-[#FFD0BD] text-[#8C4E3E]", tag: "bg-[#FFE5D9] text-[#8C4E3E] border border-[#FFD0BD]", header: "text-[#8C4E3E]" };
      default:
        return { bg: "bg-rose-50 border-rose-200 text-rose-800", tag: "bg-rose-100 text-rose-800 border border-rose-200", header: "text-rose-800" };
    }
  };

  return (
    <div id="istikhara-container" className="space-y-6 pb-12">
      <div className="relative overflow-hidden rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-4">
        <div className="absolute top-0 left-0 w-1.5 bg-[#4A5D4E] h-full" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#F1EFEC] text-[#4A5D4E] flex items-center justify-center font-bold">
              <Compass className="w-6 h-6" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-[#2D241E] font-serif">استخارة القرآن الكريم</h2>
              <p className="text-xs text-[#8C7E6E]">جدول كشف الاستخارة بالصفحات الفردية من 1 إلى 603 مع بيان النتيجة والنصيحة</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AppButton variant="outline" size="sm" icon={<HelpCircle className="w-3.5 h-3.5" />} onPress={() => setShowGuide(!showGuide)}>
              {showGuide ? "إخفاء الآداب" : "آداب الاستخارة"}
            </AppButton>
            <AppButton variant="secondary" size="sm" icon={<History className="w-3.5 h-3.5" />} onPress={() => setShowHistory(!showHistory)}>
              السجل ({history.length})
            </AppButton>
          </div>
        </div>
        {showGuide && (
          <div className="p-5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs text-[#2D241E] space-y-4 mt-4 leading-relaxed">
            <h4 className="font-bold text-[#4A5D4E] flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4" /> آداب الاستخارة — من سفينة النجاة:
            </h4>
            <div className="bg-white rounded-2xl p-4 border border-[#E6E0D8] font-serif text-base text-[#2D241E] leading-[2.2] text-justify space-y-3">
              <ol className="list-decimal list-inside space-y-2 text-[#2D241E] pr-1">
                <li>اقرأ <strong>سورة التوحيد</strong> (3 مرات).</li>
                <li>صلِّ على <strong>محمد وآل محمد</strong>.</li>
                <li>قل: <strong>أستخير الله برحمته خيرةً في عافية</strong> (3 مرات).</li>
              </ol>
              <div className="pt-2 border-t border-[#E6E0D8]">
                <p className="text-center font-bold text-[#4A5D4E]">يا دليل المتحيرين يا الله، يا من يعلم إهدِ من لا يعلم، إهدنا الصراط المستقيم</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#2D241E]">رقم الصفحة الفردية (1 - 603):</label>
          <input id="istikhara-page-input" type="number" min="1" max="603" step="2" value={pageInput} onChange={(e) => setPageInput(e.target.value)} placeholder="مثال: 1, 5, 293, 441" className="w-full px-4 py-2.5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-sm text-[#2D241E] placeholder-[#8C7E6E] focus:outline-none focus:border-[#4A5D4E] font-mono" />
        </div>

        {message && (
          <div id="istikhara-message-alert" className="p-4 rounded-2xl bg-[#FFE5D9] border border-[#FFD0BD] text-[#8C4E3E] text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#8C4E3E] shrink-0" />
            <span>{message}</span>
          </div>
        )}
        <div className="flex justify-end pt-2">
          <AppButton id="perform-istikhara-btn" variant="primary" size="lg" className="w-full sm:w-auto" icon={<Compass className="w-4 h-4" />} onPress={handlePerformIstikhara}>
            كشف نتيجة الاستخارة
          </AppButton>
        </div>
      </div>

      {result && allResults && (
        <div id="istikhara-result-card" className="space-y-4">
          <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-[#8C7E6E]">نتيجة الصفحة {allResults.pageNumber}</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-center font-serif text-lg text-[#2D241E] leading-loose">
              « {allResults.ayahText} »
            </div>
          </div>

          {[
            { key: "business" as const, label: "عمل ومشروع", icon: "💼", text: allResults.business },
            { key: "transaction" as const, label: "معاملة", icon: "🤝", text: allResults.transaction },
            { key: "marriage" as const, label: "زواج", icon: "💍", text: allResults.marriage },
          ].map((cat) => {
            const vs = getVerdictStyle(cat.text.includes("جيدة جداً") ? "جيدة جداً" : cat.text.includes("جيدة") && !cat.text.includes("غير جيدة") ? "جيدة" : "وسط");
            return (
              <div key={cat.key} className={`rounded-[32px] border p-6 shadow-xs bg-white ${vs.bg}`}>
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-[#E6E0D8]">
                  <span className="text-lg">{cat.icon}</span>
                  <h4 className={`text-base font-bold font-serif ${vs.header}`}>الاستخارة — {cat.label}</h4>
                </div>
                <p className="text-sm text-[#2D241E] leading-relaxed">{cat.text}</p>
              </div>
            );
          })}
        </div>
      )}

      {showHistory && (
        <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2D241E] flex items-center gap-2">
              <History className="w-4 h-4 text-[#4A5D4E]" /> سجل الاستخارات ({history.length})
            </h3>
            {history.length > 0 && (
              <button type="button" onClick={handleClearHistory} className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer font-semibold">
                <Trash2 className="w-3.5 h-3.5" /> مسح السجل
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#8C7E6E] text-center py-8">لا توجد استخارات سابقة مسجلة.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {history.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#2D241E] text-sm font-serif">{item.purpose || "نية عامة"}</span>
                      <span className="text-[#8C7E6E] font-mono">(ص {item.pageNumber})</span>
                    </div>
                    <p className="text-[#8C7E6E] line-clamp-1">{item.entry.summary}</p>
                    <span className="text-[10px] text-[#8C7E6E] block">{new Date(item.timestamp).toLocaleString("ar-EG")}</span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${getVerdictStyle(item.entry.verdict).tag}`}>{item.entry.verdict}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default IstikharaView;
