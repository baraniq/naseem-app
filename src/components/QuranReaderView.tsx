import React, { useState, useEffect, useCallback, useRef } from "react";
import { QuranAyah } from "../types";
import { surahs, getAyahsByPage } from "../data/quranData";
import { tafseerSources, getPageTafseer, getAyahTafseer } from "../data/tafseerData";
import { getBookmarks, saveBookmark, removeBookmark, getNotes, saveNote } from "../lib/storage";
import { haptic } from "../lib/haptics";
import AppButton from "./AppButton";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image,
  List,
  Search,
  ZoomIn,
  ZoomOut,
  X,
  BookOpen,
} from "lucide-react";

interface IrabWord {
  t: string;
  tr: string;
  en: string;
}

interface QuranReaderViewProps {
  showFeedback: (msg: string) => void;
}

export const QuranReaderView: React.FC<QuranReaderViewProps> = ({ showFeedback }) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [viewMode, setViewMode] = useState<"image" | "text">("image");
  const [bookmarks, setBookmarks] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [showSurahList, setShowSurahList] = useState<boolean>(false);
  const [showBookmarksList, setShowBookmarksList] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [noteInput, setNoteInput] = useState<string>("");
  const [imageZoom, setImageZoom] = useState<number>(100);

  const [selectedTafseerSource, setSelectedTafseerSource] = useState<string>("mizan");
  const [pageTafseer, setPageTafseer] = useState<string>("");
  const [loadingPageTafseer, setLoadingPageTafseer] = useState<boolean>(false);
  const [showPageTafseer, setShowPageTafseer] = useState<boolean>(false);

  const [selectedAyahTafseer, setSelectedAyahTafseer] = useState<number | null>(null);
  const [ayahTafseerText, setAyahTafseerText] = useState<string>("");
  const [loadingAyahTafseer, setLoadingAyahTafseer] = useState<boolean>(false);

  const [irabData, setIrabData] = useState<Record<string, IrabWord[]>>({});
  const [selectedIrabWord, setSelectedIrabWord] = useState<IrabWord | null>(null);
  const [loadingIrab, setLoadingIrab] = useState<boolean>(false);
  const [irabLoaded, setIrabLoaded] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const TOTAL_PAGES = 604;

  useEffect(() => {
    setBookmarks(getBookmarks());
    setNotes(getNotes());
  }, []);

  useEffect(() => {
    const loadAyahs = async () => {
      try {
        const result = await getAyahsByPage(currentPage);
        setAyahs(result);
      } catch {
        setAyahs([]);
      }
    };
    loadAyahs();
    setNoteInput(notes[currentPage] || "");
    setSelectedAyahTafseer(null);
    setAyahTafseerText("");
    setShowPageTafseer(false);
    setPageTafseer("");
  }, [currentPage, notes]);

  const loadIrabData = async () => {
    if (irabLoaded) return;
    setLoadingIrab(true);
    try {
      const res = await fetch("/data/irab/words.json");
      const data = await res.json();
      setIrabData(data);
      setIrabLoaded(true);
    } catch {
      console.error("Failed to load irab data");
    } finally {
      setLoadingIrab(false);
    }
  };

  useEffect(() => {
    if (viewMode === "text") {
      loadIrabData();
    }
  }, [viewMode]);

  const toggleBookmark = useCallback(() => {
    if (bookmarks[currentPage]) {
      removeBookmark(currentPage);
      setBookmarks(getBookmarks());
      haptic.light();
      showFeedback("تم إزالة العلامة");
    } else {
      saveBookmark(currentPage, `صفحة ${currentPage}`);
      setBookmarks(getBookmarks());
      haptic.success();
      showFeedback("تم حفظ العلامة");
    }
  }, [currentPage, bookmarks, showFeedback]);

  const saveNoteForPage = useCallback(() => {
    saveNote(currentPage, noteInput);
    setNotes(getNotes());
    haptic.success();
    showFeedback("تم حفظ الملاحظة");
  }, [currentPage, noteInput, showFeedback]);

  const loadPageTafseer = async () => {
    if (showPageTafseer) {
      setShowPageTafseer(false);
      return;
    }
    setShowPageTafseer(true);
    setLoadingPageTafseer(true);
    try {
      const text = await getPageTafseer(currentPage, selectedTafseerSource);
      setPageTafseer(text);
    } catch {
      setPageTafseer("حدث خطأ في تحميل التفسير");
    } finally {
      setLoadingPageTafseer(false);
    }
  };

  const loadAyahTafseer = async (ayah: QuranAyah) => {
    if (selectedAyahTafseer === ayah.id) {
      setSelectedAyahTafseer(null);
      return;
    }
    setSelectedAyahTafseer(ayah.id);
    setLoadingAyahTafseer(true);
    try {
      const text = await getAyahTafseer(ayah.idSurah, ayah.ayahNumber, selectedTafseerSource);
      setAyahTafseerText(text);
    } catch {
      setAyahTafseerText("حدث خطأ في تحميل التفسير");
    } finally {
      setLoadingAyahTafseer(false);
    }
  };

  const handleWordTap = (word: IrabWord) => {
    haptic.light();
    setSelectedIrabWord(word);
  };

  const navigatePage = (delta: number) => {
    const next = currentPage + delta;
    if (next >= 1 && next <= TOTAL_PAGES) {
      setCurrentPage(next);
      haptic.light();
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    }
  };

  const currentSurahsOnPage = ayahs.length > 0
    ? [...new Set(ayahs.map((a) => a.idSurah))].map((id) => surahs.find((s) => s.id === id)).filter(Boolean)
    : [];

  return (
    <div id="quran-reader-container" className="space-y-4 pb-12">
      {/* Top Controls Bar */}
      <div className="rounded-[24px] bg-white border border-[#E6E0D8] p-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <AppButton variant="ghost" size="sm" icon={<List className="w-4 h-4" />} onPress={() => { setShowSurahList(!showSurahList); setShowBookmarksList(false); }}>
              الفهرس
            </AppButton>
            <AppButton variant="ghost" size="sm" icon={<Bookmark className="w-4 h-4" />} onPress={() => { setShowBookmarksList(!showBookmarksList); setShowSurahList(false); }}>
              ({Object.keys(bookmarks).length})
            </AppButton>
          </div>

          <div className="text-center flex-1">
            <span className="text-sm font-bold text-[#2D241E] font-serif">صفحة {currentPage}</span>
            {currentSurahsOnPage.length > 0 && (
              <span className="text-[10px] text-[#8C7E6E] block">
                {currentSurahsOnPage.map((s) => s!.name).join(" - ")}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button type="button" onClick={() => { setViewMode("image"); haptic.light(); }} className={`p-2 rounded-xl transition-all cursor-pointer ${viewMode === "image" ? "bg-[#4A5D4E] text-white" : "text-[#8C7E6E] hover:bg-[#F1EFEC]"}`} title="عرض صورة المصحف">
              <Image className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => { setViewMode("text"); haptic.light(); }} className={`p-2 rounded-xl transition-all cursor-pointer ${viewMode === "text" ? "bg-[#4A5D4E] text-white" : "text-[#8C7E6E] hover:bg-[#F1EFEC]"}`} title="عرض النص">
              <FileText className="w-4 h-4" />
            </button>
            <button type="button" onClick={toggleBookmark} className={`p-2 rounded-xl transition-all cursor-pointer ${bookmarks[currentPage] ? "text-[#4A5D4E]" : "text-[#8C7E6E] hover:bg-[#F1EFEC]"}`} title="علامة">
              {bookmarks[currentPage] ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Surah List Drawer */}
      {showSurahList && (
        <div className="rounded-[24px] bg-white border border-[#E6E0D8] p-4 shadow-xs max-h-80 overflow-y-auto">
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[#8C7E6E] absolute right-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="ابحث عن سورة..." className="w-full pl-4 pr-10 py-2 rounded-xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs focus:outline-none focus:border-[#4A5D4E]" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
            {surahs.filter((s) => !searchQuery || s.name.includes(searchQuery) || s.englishName.toLowerCase().includes(searchQuery.toLowerCase())).map((surah) => (
              <button key={surah.id} type="button" onClick={() => { setCurrentPage(1); setShowSurahList(false); haptic.light(); }} className="flex items-center gap-2 p-2 hover:bg-[#F1EFEC] rounded-xl cursor-pointer text-right transition-colors">
                <span className="w-7 h-7 rounded-lg bg-[#F1EFEC] border border-[#E6E0D8] text-[10px] font-bold text-[#4A5D4E] flex items-center justify-center shrink-0">{surah.id}</span>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#2D241E] block truncate">{surah.name}</span>
                  <span className="text-[9px] text-[#8C7E6E]">{surah.ayahCount} آية</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bookmarks List */}
      {showBookmarksList && (
        <div className="rounded-[24px] bg-white border border-[#E6E0D8] p-4 shadow-xs max-h-60 overflow-y-auto">
          <h3 className="text-xs font-bold text-[#2D241E] mb-3">العلامات المحفوظة:</h3>
          {Object.entries(bookmarks).length === 0 ? (
            <p className="text-xs text-[#8C7E6E] text-center py-4">لا توجد علامات</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {Object.entries(bookmarks).sort(([a], [b]) => Number(a) - Number(b)).map(([page]) => (
                <button key={page} type="button" onClick={() => { setCurrentPage(parseInt(page)); setShowBookmarksList(false); haptic.light(); }} className="p-2 rounded-xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs font-bold text-[#4A5D4E] hover:bg-[#D4E2D5] cursor-pointer text-center transition-colors">
                  ص {page}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tafseer Source Selector + Page Tafseer Toggle */}
      <div className="rounded-[24px] bg-white border border-[#E6E0D8] p-3 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] text-[#8C7E6E] font-bold shrink-0">التفسير:</span>
          {tafseerSources.map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => { setSelectedTafseerSource(src.id); haptic.light(); if (showPageTafseer) { setShowPageTafseer(false); setPageTafseer(""); } }}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${selectedTafseerSource === src.id ? "bg-[#4A5D4E] text-white" : "bg-[#F1EFEC] text-[#8C7E6E] hover:bg-[#E6E0D8]"}`}
            >
              {src.name}
            </button>
          ))}
          <button
            type="button"
            onClick={loadPageTafseer}
            className={`mr-auto px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${showPageTafseer ? "bg-[#D4E2D5] text-[#2D4232]" : "bg-[#F1EFEC] text-[#4A5D4E] hover:bg-[#E6E0D8]"}`}
          >
            <BookOpen className="w-3 h-3" />
            تفسير الصفحة
          </button>
        </div>
      </div>

      {/* Page Tafseer Panel */}
      {showPageTafseer && (
        <div className="rounded-[24px] bg-white border border-[#E6E0D8] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E6E0D8]/60 bg-[#FAF8F5] flex items-center justify-between">
            <span className="text-xs font-bold text-[#2D241E]">
              تفسير {tafseerSources.find((s) => s.id === selectedTafseerSource)?.name} - صفحة {currentPage}
            </span>
            <button type="button" onClick={() => { setShowPageTafseer(false); setPageTafseer(""); }} className="p-1 rounded-lg text-[#8C7E6E] hover:text-[#2D241E] hover:bg-[#E6E0D8] cursor-pointer transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 max-h-[50vh] overflow-y-auto">
            {loadingPageTafseer ? (
              <div className="text-center py-8 text-[#8C7E6E] text-sm">جاري تحميل التفسير...</div>
            ) : (
              <div className="text-sm text-[#2D241E] leading-[2.2] font-serif whitespace-pre-wrap">{pageTafseer}</div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div ref={scrollRef} className="rounded-[24px] bg-white border border-[#E6E0D8] shadow-xs overflow-hidden">
        {viewMode === "image" ? (
          /* IMAGE MODE - Mushaf Page */
          <div className="relative">
            <div className="flex items-center justify-center bg-[#2D241E] p-2 gap-2">
              <button type="button" onClick={() => setImageZoom(Math.max(50, imageZoom - 10))} className="p-1 rounded text-white/70 hover:text-white cursor-pointer"><ZoomOut className="w-4 h-4" /></button>
              <span className="text-[10px] text-white/50">{imageZoom}%</span>
              <button type="button" onClick={() => setImageZoom(Math.min(200, imageZoom + 10))} className="p-1 rounded text-white/70 hover:text-white cursor-pointer"><ZoomIn className="w-4 h-4" /></button>
            </div>
            <div className="overflow-auto max-h-[70vh] bg-[#F9F7F5] flex justify-center p-2">
              <img
                src={`/quran-pages/ar-${String(currentPage).padStart(3, "0")}.png`}
                alt={`صفحة ${currentPage}`}
                className="h-auto max-w-none transition-transform duration-200"
                style={{ width: `${imageZoom}%` }}
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                  setViewMode("text");
                }}
              />
            </div>
          </div>
        ) : (
          /* TEXT MODE - Ayah Text with Irab */
          <div className="p-5 sm:p-8 space-y-4">
            {ayahs.length === 0 ? (
              <div className="text-center py-12 text-[#8C7E6E] text-sm">جاري تحميل الآيات...</div>
            ) : (
              ayahs.map((ayah) => {
                const irabKey = `${ayah.idSurah}:${ayah.ayahNumber}`;
                const words = irabData[irabKey];

                return (
                  <div key={ayah.id} className={`border-b border-[#E6E0D8]/40 pb-4 last:border-0 ${selectedAyahTafseer === ayah.id ? "bg-[#F9F7F5] -mx-3 px-3 py-3 rounded-2xl" : ""}`}>
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => loadAyahTafseer(ayah)}
                        className="shrink-0 w-9 h-9 rounded-full bg-[#F1EFEC] border border-[#E6E0D8] text-[10px] font-bold text-[#4A5D4E] flex items-center justify-center hover:bg-[#D4E2D5] transition-colors cursor-pointer"
                        title="اضغط لعرض التفسير"
                      >
                        {ayah.ayahNumber}
                      </button>
                      <div className="flex-1 min-w-0">
                        {words && words.length > 0 ? (
                          <p className="text-xl sm:text-2xl font-serif text-[#1A1A1A] leading-[2.5] text-right">
                            {words.map((w, i) => (
                              <span
                                key={i}
                                onClick={() => handleWordTap(w)}
                                className="cursor-pointer hover:bg-[#D4E2D5] hover:rounded px-0.5 transition-colors inline-block"
                                title={`${w.tr} - ${w.en}`}
                              >
                                {w.t}
                              </span>
                            ))}
                            <span className="text-[#4A5D4E] text-base mr-1 opacity-80"> ﴿{ayah.ayahNumber}﴾ </span>
                          </p>
                        ) : (
                          <p className="text-xl sm:text-2xl font-serif text-[#1A1A1A] leading-[2.5] text-right">
                            {ayah.simpleMinimal || ayah.originalText}
                            <span className="text-[#4A5D4E] text-base mr-1 opacity-80"> ﴿{ayah.ayahNumber}﴾ </span>
                          </p>
                        )}

                        {/* Ayah Tafseer */}
                        {selectedAyahTafseer === ayah.id && (
                          <div className="mt-3 p-4 rounded-2xl bg-[#F9F7F5] border border-[#E6E0D8] text-xs text-[#2D241E] leading-relaxed">
                            <span className="font-bold text-[#4A5D4E] block mb-2">
                              تفسير {tafseerSources.find((s) => s.id === selectedTafseerSource)?.name}:
                            </span>
                            {loadingAyahTafseer ? (
                              <span className="text-[#8C7E6E]">جاري تحميل التفسير...</span>
                            ) : (
                              <div className="whitespace-pre-wrap font-serif leading-[2]">{ayahTafseerText}</div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Irab Word Popup */}
      {selectedIrabWord && (
        <div className="fixed inset-0 z-50 bg-[#2D241E]/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSelectedIrabWord(null)}>
          <div className="w-full max-w-sm rounded-[24px] bg-white border border-[#E6E0D8] shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 bg-[#FAF8F5] border-b border-[#E6E0D8] flex items-center justify-between">
              <span className="text-lg font-bold font-serif text-[#4A5D4E]">{selectedIrabWord.t}</span>
              <button type="button" onClick={() => setSelectedIrabWord(null)} className="p-1.5 rounded-xl text-[#8C7E6E] hover:text-[#2D241E] hover:bg-[#E6E0D8] cursor-pointer transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F1EFEC]">
                <span className="text-[10px] font-bold text-[#8C7E6E] w-12">النحو:</span>
                <span className="text-sm font-bold text-[#2D241E] font-serif">{selectedIrabWord.tr}</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F1EFEC]">
                <span className="text-[10px] font-bold text-[#8C7E6E] w-12">المعنى:</span>
                <span className="text-sm text-[#2D241E]">{selectedIrabWord.en}</span>
              </div>
              {loadingIrab && (
                <p className="text-[10px] text-[#8C7E6E] text-center">جاري تحميل بيانات الإعراب...</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="rounded-[24px] bg-white border border-[#E6E0D8] p-4 shadow-xs space-y-3">
        <label className="block text-xs font-bold text-[#2D241E]">ملاحظاتي على الصفحة {currentPage}:</label>
        <textarea rows={2} value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="اكتب ملاحظاتك هنا..." className="w-full p-3 rounded-xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs focus:outline-none focus:border-[#4A5D4E]" />
        <div className="flex justify-end">
          <AppButton variant="primary" size="sm" onPress={saveNoteForPage}>حفظ</AppButton>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => navigatePage(-1)} disabled={currentPage <= 1} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-[#E6E0D8] text-sm font-bold text-[#4A5D4E] hover:bg-[#F1EFEC] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors">
          <ChevronRight className="w-4 h-4" /> السابق
        </button>

        <div className="flex items-center gap-2">
          <input type="number" min="1" max={TOTAL_PAGES} value={currentPage} onChange={(e) => { const p = parseInt(e.target.value); if (p >= 1 && p <= TOTAL_PAGES) setCurrentPage(p); }} className="w-16 text-center px-2 py-1.5 rounded-xl bg-[#F1EFEC] border border-[#E6E0D8] text-xs font-bold focus:outline-none focus:border-[#4A5D4E]" />
          <span className="text-xs text-[#8C7E6E]">/ {TOTAL_PAGES}</span>
        </div>

        <button type="button" onClick={() => navigatePage(1)} disabled={currentPage >= TOTAL_PAGES} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#4A5D4E] text-sm font-bold text-white hover:bg-[#3d4d40] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors">
          التالي <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default QuranReaderView;
