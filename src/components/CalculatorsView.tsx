import React, { useState, useEffect } from "react";
import { QadaState, ReflectionChecklist } from "../types";
import {
  getQada,
  saveQada,
  getReflection,
  saveReflection,
  getTasbeeh,
  saveTasbeeh,
} from "../lib/storage";
import { haptic } from "../lib/haptics";
import AppButton from "./AppButton";
import {
  Calculator,
  HeartHandshake,
  Plus,
  Minus,
  RotateCcw,
  CheckCircle2,
  Calendar,
  CheckSquare,
  Square,
  Award,
  CircleDot,
  Coins,
  Scale,
} from "lucide-react";

interface CalculatorsViewProps {
  showFeedback: (msg: string) => void;
  defaultSection?: "tasbeeh" | "qada" | "inheritance" | "khums" | "reflection";
}

export const CalculatorsView: React.FC<CalculatorsViewProps> = ({
  showFeedback,
  defaultSection = "tasbeeh",
}) => {
  const [activeSection, setActiveSection] = useState<"tasbeeh" | "qada" | "inheritance" | "khums" | "reflection">(defaultSection);

  useEffect(() => {
    if (defaultSection) {
      setActiveSection(defaultSection);
    }
  }, [defaultSection]);

  const [estateAmount, setEstateAmount] = useState<number>(100000);
  const [hasFather, setHasFather] = useState<boolean>(true);
  const [hasMother, setHasMother] = useState<boolean>(true);
  const [hasSpouse, setHasSpouse] = useState<boolean>(true);
  const [spouseType, setSpouseType] = useState<"husband" | "wife">("wife");
  const [sonsCount, setSonsCount] = useState<number>(2);
  const [daughtersCount, setDaughtersCount] = useState<number>(1);

  const [cashSavings, setCashSavings] = useState<number>(5000);
  const [surplusGoods, setSurplusGoods] = useState<number>(1000);
  const [debtsOwedToUser, setDebtsOwedToUser] = useState<number>(0);
  const [immediateDebts, setImmediateDebts] = useState<number>(1000);

  const [tasbeeh, setTasbeeh] = useState<number>(0);
  const [targetTasbeeh, setTargetTasbeeh] = useState<number>(33);
  const [tasbeehDhikr, setTasbeehDhikr] = useState<string>("سُبْحَانَ اللَّهِ");

  const [qada, setQada] = useState<QadaState>({
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
    fasting: 0,
  });

  const [reflection, setReflection] = useState<ReflectionChecklist>({
    fajrOnTime: false,
    dhuhrAsrOnTime: false,
    maghribIshaOnTime: false,
    quranRead: false,
    tasbeehDone: false,
    charityOrHelp: false,
    tongueGuarded: false,
    parentsRespect: false,
    notes: "",
    date: new Date().toISOString().split("T")[0],
  });

  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    getTasbeeh().then(setTasbeeh);
    getQada().then(setQada);
    getReflection().then(setReflection);
  }, []);

  const changeTasbeeh = async (amount: number) => {
    const next = Math.max(0, tasbeeh + amount);
    setTasbeeh(next);
    haptic.light();
    await saveTasbeeh(next);
  };

  const saveQadaForm = async () => {
    await saveQada(qada);
    haptic.success();
    setMessage("حُفظ سجل القضاء على هذا الجهاز.");
    showFeedback("حُفظ سجل القضاء على هذا الجهاز.");
    setTimeout(() => setMessage(""), 3000);
  };

  const saveReflectionForm = async () => {
    await saveReflection(reflection);
    haptic.success();
    setMessage("حُفظت محاسبة اليوم محليًا.");
    showFeedback("حُفظت محاسبة اليوم محليًا.");
    setTimeout(() => setMessage(""), 3000);
  };

  const handleResetTasbeeh = async () => {
    haptic.warning();
    setTasbeeh(0);
    await saveTasbeeh(0);
    showFeedback("تم تصفير عداد التسبيح");
  };

  const qadaFields = [
    { key: "fajr" as const, label: "صلاة الفجر (الصبح)", color: "text-[#4A5D4E]" },
    { key: "dhuhr" as const, label: "صلاة الظهر", color: "text-[#4A5D4E]" },
    { key: "asr" as const, label: "صلاة العصر", color: "text-[#4A5D4E]" },
    { key: "maghrib" as const, label: "صلاة المغرب", color: "text-[#4A5D4E]" },
    { key: "isha" as const, label: "صلاة العشاء", color: "text-[#4A5D4E]" },
    { key: "fasting" as const, label: "صيام الأيام (القضاء)", color: "text-[#8C4E3E]" },
  ];

  const reflectionItems = [
    { key: "fajrOnTime" as const, label: "أداء صلاة الفجر في أول وقتها حاضرًا" },
    { key: "dhuhrAsrOnTime" as const, label: "أداء صلاتي الظهر والعصر بخشوع وتوجه" },
    { key: "maghribIshaOnTime" as const, label: "أداء صلاتي المغرب والعشاء وتعقيباتها" },
    { key: "quranRead" as const, label: "تلاوة ورد يومي من القرآن الكريم مع التدبر" },
    { key: "tasbeehDone" as const, label: "تسبيح الزهراء (ع) أو الاستغفار والصلاة على النبي وآله" },
    { key: "charityOrHelp" as const, label: "بذل صدقة أو مساعدة محتاج أو إدخال سرور" },
    { key: "tongueGuarded" as const, label: "حفظ اللسان من الغيبة والكذب والمراء" },
    { key: "parentsRespect" as const, label: "بر الوالدين وصلة الرحم والإحسان للأهل" },
  ];

  const totalPrayersCount =
    qada.fajr + qada.dhuhr + qada.asr + qada.maghrib + qada.isha;

  const completedReflectionCount = reflectionItems.filter(
    (item) => reflection[item.key]
  ).length;

  return (
    <div id="calculators-container" className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center p-1 rounded-2xl sm:rounded-full bg-[#F1EFEC] border border-[#E6E0D8] shadow-xs gap-1">
        <button
          id="tab-tasbeeh-btn"
          type="button"
          onClick={() => { setActiveSection("tasbeeh"); haptic.light(); }}
          className={`flex-1 min-w-[110px] py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === "tasbeeh" ? "bg-[#4A5D4E] text-white shadow-xs" : "text-[#8C7E6E] hover:text-[#2D241E]"
          }`}
        >
          <CircleDot className="w-3.5 h-3.5" />
          <span>المسبحة</span>
        </button>
        <button
          id="tab-qada-btn"
          type="button"
          onClick={() => { setActiveSection("qada"); haptic.light(); }}
          className={`flex-1 min-w-[110px] py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === "qada" ? "bg-[#4A5D4E] text-white shadow-xs" : "text-[#8C7E6E] hover:text-[#2D241E]"
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>صلوات القضاء</span>
        </button>
        <button
          id="tab-inheritance-btn"
          type="button"
          onClick={() => { setActiveSection("inheritance"); haptic.light(); }}
          className={`flex-1 min-w-[110px] py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === "inheritance" ? "bg-[#4A5D4E] text-white shadow-xs" : "text-[#8C7E6E] hover:text-[#2D241E]"
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>المواريث</span>
        </button>
        <button
          id="tab-khums-btn"
          type="button"
          onClick={() => { setActiveSection("khums"); haptic.light(); }}
          className={`flex-1 min-w-[110px] py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === "khums" ? "bg-[#4A5D4E] text-white shadow-xs" : "text-[#8C7E6E] hover:text-[#2D241E]"
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          <span>حاسبة الخمس</span>
        </button>
        <button
          id="tab-reflection-btn"
          type="button"
          onClick={() => { setActiveSection("reflection"); haptic.light(); }}
          className={`flex-1 min-w-[110px] py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === "reflection" ? "bg-[#4A5D4E] text-white shadow-xs" : "text-[#8C7E6E] hover:text-[#2D241E]"
          }`}
        >
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>المحاسبة</span>
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-[#D4E2D5] border border-[#B8CEBA] text-[#2D4232] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#4A5D4E] shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {activeSection === "tasbeeh" && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {[
              { label: "سُبْحَانَ اللَّهِ", target: 33 },
              { label: "الْحَمْدُ لِلَّهِ", target: 33 },
              { label: "اللَّهُ أَكْبَرُ", target: 34 },
              { label: "لَا إِلٰهَ إِلَّا اللَّهُ", target: 100 },
              { label: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", target: 70 },
              { label: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ", target: 100 },
            ].map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => { setTasbeehDhikr(d.label); setTargetTasbeeh(d.target); haptic.light(); }}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  tasbeehDhikr === d.label ? "bg-[#4A5D4E] border-[#4A5D4E] text-white shadow-xs" : "bg-white border-[#E6E0D8] text-[#8C7E6E] hover:text-[#2D241E]"
                }`}
              >
                {d.label} ({d.target})
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center justify-center p-8 md:p-12 rounded-[32px] bg-white border border-[#E6E0D8] shadow-xs space-y-6">
            <span className="font-serif text-2xl md:text-3xl font-bold text-[#4A5D4E]">
              {tasbeehDhikr}
            </span>
            <div className="relative">
              <button
                id="tasbeeh-tap-btn"
                type="button"
                onClick={() => changeTasbeeh(1)}
                className="w-56 h-56 sm:w-64 sm:h-64 rounded-full bg-[#4A5D4E] hover:bg-[#3d4d40] text-white shadow-lg border-4 border-[#E6E0D8] flex flex-col items-center justify-center active:scale-95 transition-all duration-100 cursor-pointer select-none group"
              >
                <span className="text-5xl sm:text-6xl font-mono font-extrabold tracking-tight text-white drop-shadow-xs">
                  {tasbeeh}
                </span>
                <span className="text-xs font-semibold text-[#D4E2D5] mt-2">
                  الهدف: {targetTasbeeh} • انقر للتسبيح
                </span>
              </button>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#F1EFEC] border border-[#E6E0D8] text-[11px] font-bold text-[#4A5D4E] shadow-xs">
                الدورة: {Math.floor(tasbeeh / targetTasbeeh)}
              </div>
            </div>
            <div className="flex items-center gap-3 pt-4">
              <AppButton id="tasbeeh-decrement-btn" variant="secondary" size="md" icon={<Minus className="w-4 h-4" />} onPress={() => changeTasbeeh(-1)}>
                إنقاص (1-)
              </AppButton>
              <AppButton id="tasbeeh-reset-btn" variant="outline" size="md" icon={<RotateCcw className="w-4 h-4" />} onPress={handleResetTasbeeh}>
                تصفير
              </AppButton>
              <AppButton id="tasbeeh-increment-btn" variant="primary" size="md" icon={<Plus className="w-4 h-4" />} onPress={() => changeTasbeeh(1)}>
                زيادة (1+)
              </AppButton>
            </div>
          </div>
        </div>
      )}

      {activeSection === "qada" && (
        <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E0D8] pb-5">
            <div>
              <h3 className="text-xl font-bold text-[#2D241E] flex items-center gap-2 font-serif">
                <Calculator className="w-5 h-5 text-[#4A5D4E]" />
                سجل وحاسبة قضاء الصلوات والصيام
              </h3>
              <p className="text-xs text-[#8C7E6E] mt-1">
                تتبع الصلوات والصيام الفائت، وسجّل ما تقضيه يومياً لنيل براءة الذمة
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#2D4232] font-bold px-4 py-2 rounded-full bg-[#D4E2D5]">
              <span>مجموع الصلوات المطلوبة: {totalPrayersCount}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {qadaFields.map((field) => (
              <div key={field.key} className="p-5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${field.color}`}>{field.label}</span>
                  <span className="font-mono text-xl font-extrabold text-[#2D241E]">{qada[field.key]}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { setQada((q) => ({ ...q, [field.key]: Math.max(0, q[field.key] - 1) })); haptic.light(); }}
                    className="flex-1 py-2 rounded-xl bg-white hover:bg-[#E6E0D8] text-[#2D241E] text-xs font-bold border border-[#E6E0D8] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    قضيت صلاة
                  </button>
                  <button
                    type="button"
                    onClick={() => { setQada((q) => ({ ...q, [field.key]: q[field.key] + 1 })); haptic.light(); }}
                    className="p-2 rounded-xl bg-[#4A5D4E] hover:bg-[#3d4d40] text-white cursor-pointer transition-colors"
                    title="إضافة صلاة قضاء"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-2">
            <AppButton id="save-qada-btn" variant="primary" size="lg" icon={<CheckCircle2 className="w-4 h-4" />} onPress={saveQadaForm}>
              حفظ سجل القضاء
            </AppButton>
          </div>
        </div>
      )}

      {activeSection === "reflection" && (
        <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E0D8] pb-5">
            <div>
              <h3 className="text-xl font-bold text-[#2D241E] flex items-center gap-2 font-serif">
                <HeartHandshake className="w-5 h-5 text-[#4A5D4E]" />
                محاسبة النفس اليومية
              </h3>
              <p className="text-xs text-[#8C7E6E] mt-1">
                «حاسبوا أنفسكم قبل أن تحاسبوا» - تقييم يومي للأعمال والعبادات
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-full bg-[#D4E2D5] text-[#2D4232]">
              <Award className="w-4 h-4 text-[#4A5D4E]" />
              <span>التقييم: {completedReflectionCount} من {reflectionItems.length} ({Math.round((completedReflectionCount / reflectionItems.length) * 100)}%)</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {reflectionItems.map((item) => {
              const checked = reflection[item.key];
              return (
                <div
                  key={item.key}
                  onClick={() => { setReflection((r) => ({ ...r, [item.key]: !checked })); haptic.light(); }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${
                    checked ? "bg-[#D4E2D5]/40 border-[#B8CEBA] text-[#2D4232]" : "bg-[#F1EFEC] border-[#E6E0D8] text-[#2D241E] hover:border-[#D4CEBE]"
                  }`}
                >
                  <span className="shrink-0 text-[#4A5D4E]">
                    {checked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-[#8C7E6E]" />}
                  </span>
                  <span className="text-xs font-bold leading-snug">{item.label}</span>
                </div>
              );
            })}
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#2D241E]">خواطر وملاحظات محاسبة اليوم:</label>
            <textarea
              id="reflection-notes-textarea"
              rows={3}
              value={reflection.notes}
              onChange={(e) => setReflection((r) => ({ ...r, notes: e.target.value }))}
              placeholder="اكتب تقييمك لليوم، ما أحسنت فيه فاحمد الله، وما قصرت فيه فاستغفر وتب..."
              className="w-full p-4 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs text-[#2D241E] placeholder-[#8C7E6E] focus:outline-none focus:border-[#4A5D4E]"
            />
          </div>
          <div className="flex justify-end pt-2">
            <AppButton id="save-reflection-btn" variant="primary" size="lg" icon={<CheckCircle2 className="w-4 h-4" />} onPress={saveReflectionForm}>
              حفظ محاسبة اليوم
            </AppButton>
          </div>
        </div>
      )}

      {activeSection === "inheritance" && (
        <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-[#E6E0D8] pb-5">
            <h3 className="text-xl font-bold text-[#2D241E] flex items-center gap-2 font-serif">
              <Award className="w-5 h-5 text-[#4A5D4E]" />
              حاسبة المواريث الشرعية (الطبقة الأولى - الفقه الجعفري)
            </h3>
            <p className="text-xs text-[#8C7E6E] mt-1">
              حساب حصص الورثة بدقة وفق فقه أهل البيت (عليهم السلام) لأفراد الطبقة الأولى
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#2D241E] mb-1.5">قيمة التركة الصافية:</label>
                <div className="flex items-center rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] px-4 py-2.5">
                  <input type="number" min="0" step="100" value={estateAmount} onChange={(e) => setEstateAmount(Math.max(0, Number(e.target.value)))} className="w-full bg-transparent text-sm font-bold text-[#2D241E] focus:outline-none" />
                  <span className="text-xs font-bold text-[#8C7E6E]">د.ع / ريال</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6E0D8] space-y-3">
                <div className="text-xs font-bold text-[#4A5D4E] mb-2">أفراد الطبقة الأولى الموجودون:</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-[#2D241E] cursor-pointer">
                    <input type="checkbox" checked={hasFather} onChange={(e) => setHasFather(e.target.checked)} className="rounded accent-[#4A5D4E] w-4 h-4" />
                    الأب على قيد الحياة
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#2D241E] cursor-pointer">
                    <input type="checkbox" checked={hasMother} onChange={(e) => setHasMother(e.target.checked)} className="rounded accent-[#4A5D4E] w-4 h-4" />
                    الأم على قيد الحياة
                  </label>
                </div>
                <div className="pt-2 border-t border-[#E6E0D8]/60 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-[#2D241E] cursor-pointer">
                    <input type="checkbox" checked={hasSpouse} onChange={(e) => setHasSpouse(e.target.checked)} className="rounded accent-[#4A5D4E] w-4 h-4" />
                    يوجد زوج / زوجة
                  </label>
                  {hasSpouse && (
                    <div className="flex items-center gap-4 pr-6 pt-1">
                      <label className="flex items-center gap-1.5 text-xs text-[#2D241E] cursor-pointer">
                        <input type="radio" name="spouseType" checked={spouseType === "wife"} onChange={() => setSpouseType("wife")} className="accent-[#4A5D4E]" />
                        الزوجة
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-[#2D241E] cursor-pointer">
                        <input type="radio" name="spouseType" checked={spouseType === "husband"} onChange={() => setSpouseType("husband")} className="accent-[#4A5D4E]" />
                        الزوج
                      </label>
                    </div>
                  )}
                </div>
                <div className="pt-2 border-t border-[#E6E0D8]/60 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#2D241E] mb-1">عدد الأبناء (ذكور):</label>
                    <input type="number" min="0" value={sonsCount} onChange={(e) => setSonsCount(Math.max(0, parseInt(e.target.value) || 0))} className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#E6E0D8] text-xs font-bold text-[#2D241E]" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#2D241E] mb-1">عدد البنات (إناث):</label>
                    <input type="number" min="0" value={daughtersCount} onChange={(e) => setDaughtersCount(Math.max(0, parseInt(e.target.value) || 0))} className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#E6E0D8] text-xs font-bold text-[#2D241E]" />
                  </div>
                </div>
              </div>
            </div>
            {(() => {
              const totalChildren = sonsCount + daughtersCount;
              const hasChildren = totalChildren > 0;
              let spouseShareFrac = 0;
              let spouseLabel = "";
              if (hasSpouse) {
                if (spouseType === "wife") {
                  spouseShareFrac = hasChildren ? 1 / 8 : 1 / 4;
                  spouseLabel = hasChildren ? "الزوجة (1/8)" : "الزوجة (1/4)";
                } else {
                  spouseShareFrac = hasChildren ? 1 / 4 : 1 / 2;
                  spouseLabel = hasChildren ? "الزوج (1/4)" : "الزوج (1/2)";
                }
              }
              const spouseAmount = estateAmount * spouseShareFrac;
              const fatherAmount = hasFather ? estateAmount * (hasChildren ? 1 / 6 : 1 / 6) : 0;
              const motherAmount = hasMother ? estateAmount * (hasChildren ? 1 / 6 : 1 / 3) : 0;
              const remainderAfterFixed = Math.max(0, estateAmount - spouseAmount - (hasFather ? fatherAmount : 0) - (hasMother ? motherAmount : 0));
              const totalParts = (sonsCount * 2) + daughtersCount;
              const perSonAmount = totalParts > 0 ? (remainderAfterFixed * 2) / totalParts : 0;
              const perDaughterAmount = totalParts > 0 ? (remainderAfterFixed * 1) / totalParts : 0;
              return (
                <div className="p-5 rounded-2xl bg-[#F5F2EE] border border-[#E6E0D8] space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E6E0D8] pb-3">
                    <span className="text-xs font-bold text-[#4A5D4E]">تفصيل الحصص الشرعية:</span>
                    <span className="text-xs font-bold text-[#2D241E] font-mono">{estateAmount.toLocaleString()} إجمالي</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {hasSpouse && (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E6E0D8]/70">
                        <span>{spouseLabel}</span>
                        <span className="font-bold text-[#2D4232]">{Math.round(spouseAmount).toLocaleString()}</span>
                      </div>
                    )}
                    {hasFather && (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E6E0D8]/70">
                        <span>الأب (السدس 1/6)</span>
                        <span className="font-bold text-[#2D4232]">{Math.round(fatherAmount).toLocaleString()}</span>
                      </div>
                    )}
                    {hasMother && (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E6E0D8]/70">
                        <span>الأم (السدس 1/6)</span>
                        <span className="font-bold text-[#2D4232]">{Math.round(motherAmount).toLocaleString()}</span>
                      </div>
                    )}
                    {sonsCount > 0 && (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E6E0D8]/70">
                        <span>الأبناء ({sonsCount} × 2)</span>
                        <span className="font-bold text-[#2D4232]">{Math.round(perSonAmount * sonsCount).toLocaleString()}</span>
                      </div>
                    )}
                    {daughtersCount > 0 && (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E6E0D8]/70">
                        <span>البنات ({daughtersCount} × 1)</span>
                        <span className="font-bold text-[#2D4232]">{Math.round(perDaughterAmount * daughtersCount).toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-[#D4E2D5]/40 border border-[#B8CEBA] text-[11px] text-[#2D4232] leading-relaxed">
                    تنبيه: حساب تقريبي للطبقة الأولى فقط. يُنصح بمراجعة مكتب المرجع الشرعي.
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {activeSection === "khums" && (
        <div className="rounded-[32px] bg-white border border-[#E6E0D8] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-[#E6E0D8] pb-5">
            <h3 className="text-xl font-bold text-[#2D241E] flex items-center gap-2 font-serif">
              <Scale className="w-5 h-5 text-[#4A5D4E]" />
              حاسبة الخمس ورأس السنة الخمسية
            </h3>
            <p className="text-xs text-[#8C7E6E] mt-1">
              احتساب خمس أرباح المكاسب والفوائض السنوية (20%)
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#2D241E] mb-1">1. الأموال النقدية والمدخرات:</label>
                <input type="number" min="0" value={cashSavings} onChange={(e) => setCashSavings(Math.max(0, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs font-bold text-[#2D241E] focus:outline-none focus:border-[#4A5D4E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D241E] mb-1">2. قيمة المؤونة والبضائع الفائضة:</label>
                <input type="number" min="0" value={surplusGoods} onChange={(e) => setSurplusGoods(Math.max(0, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs font-bold text-[#2D241E] focus:outline-none focus:border-[#4A5D4E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D241E] mb-1">3. ديون مؤونة واجبة السداد:</label>
                <input type="number" min="0" value={immediateDebts} onChange={(e) => setImmediateDebts(Math.max(0, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs font-bold text-[#2D241E] focus:outline-none focus:border-[#4A5D4E]" />
              </div>
            </div>
            {(() => {
              const netSurplus = Math.max(0, cashSavings + surplusGoods - immediateDebts);
              const totalKhums = netSurplus * 0.20;
              const imamShare = totalKhums / 2;
              const sadatShare = totalKhums / 2;
              return (
                <div className="p-6 rounded-2xl bg-[#F5F2EE] border border-[#E6E0D8] flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-[#4A5D4E]">نتيجة الحساب الخُمسي:</div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#E6E0D8] flex items-center justify-between text-xs">
                      <span>صافي الفائض:</span>
                      <span className="font-bold text-[#2D241E]">{Math.round(netSurplus).toLocaleString()}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-[#4A5D4E] text-white flex items-center justify-between shadow-sm">
                      <span className="text-xs font-bold">الخمس الواجب (20%):</span>
                      <span className="text-lg font-bold font-serif">{Math.round(totalKhums).toLocaleString()}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-3 rounded-xl bg-white border border-[#E6E0D8] text-center">
                        <span className="text-[10px] text-[#8C7E6E] block">سهم الإمام (عج):</span>
                        <span className="text-xs font-bold text-[#2D4232]">{Math.round(imamShare).toLocaleString()}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-[#E6E0D8] text-center">
                        <span className="text-[10px] text-[#8C7E6E] block">سهم السادة:</span>
                        <span className="text-xs font-bold text-[#2D4232]">{Math.round(sadatShare).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] text-[#8C7E6E] leading-relaxed">
                    «وَاعْلَمُوا أَنَّمَا غَنِمْتُم مِّن شَيْءٍ فَأَنَّ لِلَّهِ خُمُسَهُ» (الأنفال: 41)
                  </p>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default CalculatorsView;
