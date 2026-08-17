import React, { useState, useEffect } from "react";
import {
  getCoordinates,
  getNextPrayerInfo,
  getHijriDate,
  getGregorianDate,
  formatCountdown,
  formatTime,
  NextPrayer,
  PrayerTimes,
  Coordinates,
} from "../lib/prayerTimes";
import { Clock } from "lucide-react";

export const PrayerWidget: React.FC = () => {
  const [now, setNow] = useState<Date>(new Date());
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [next, setNext] = useState<NextPrayer | null>(null);
  const [today, setToday] = useState<PrayerTimes | null>(null);
  const [hijri, setHijri] = useState<string>("");
  const [gregorian, setGregorian] = useState<string>("");

  useEffect(() => {
    getCoordinates().then(setCoords);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!coords) return;
    const tzOffset = -new Date().getTimezoneOffset() / 60;
    const { next: n, today: t } = getNextPrayerInfo(
      coords.latitude,
      coords.longitude,
      tzOffset,
      now
    );
    setNext(n);
    setToday(t);
  }, [coords, now]);

  useEffect(() => {
    setHijri(getHijriDate(now));
    setGregorian(getGregorianDate(now));
  }, [now]);

  if (!coords || !next || !today) {
    return (
      <div className="mt-6 rounded-2xl bg-white/10 border border-white/20 p-5 text-center text-sm text-[#D4E2D5]">
        جاري حساب مواقيت الصلاة...
      </div>
    );
  }

  const timeRow: { name: string; time: Date }[] = [
    { name: "الفجر", time: today.fajr },
    { name: "الظهر", time: today.dhuhr },
    { name: "العصر", time: today.asr },
    { name: "المغرب", time: today.maghrib },
    { name: "العشاء", time: today.isha },
  ];

  return (
    <div className="mt-8 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md p-5 sm:p-6 text-white text-right">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xl sm:text-2xl font-bold font-serif">{hijri}</div>
          <div className="text-sm text-[#D4E2D5]">{gregorian}</div>
        </div>
        <span className="shrink-0 w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
          <Clock className="w-5 h-5" />
        </span>
      </div>

      <div className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs text-[#D4E2D5]">المتبقي لصلاة {next.name}</div>
          <div className="text-3xl sm:text-4xl font-bold tabular-nums leading-tight" dir="ltr">
            {formatCountdown(next.remainingMs)}
          </div>
        </div>
        <div className="text-left">
          <div className="text-xs text-[#D4E2D5]">موعدها</div>
          <div className="text-2xl font-bold">{formatTime(next.time)}</div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-white/15 grid grid-cols-5 gap-1 text-center">
        {timeRow.map((p) => (
          <div key={p.name} className="space-y-0.5">
            <div className="text-[11px] text-[#D4E2D5]">{p.name}</div>
            <div className="text-sm font-bold">{formatTime(p.time)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PrayerWidget;