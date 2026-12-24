export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return toDateKey(dt);
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatIndonesianDate(dateKey: string, opts?: { weekday?: boolean; year?: boolean }): string {
  const dt = parseDateKey(dateKey);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: opts?.weekday ? 'long' : undefined,
    day: 'numeric',
    month: 'short',
    year: opts?.year ? 'numeric' : undefined,
  }).format(dt);
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1));
}

export function getShortDayLabel(dateKey: string): string {
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return days[parseDateKey(dateKey).getDay()];
}

export function getLastNDays(n: number, fromDateKey: string = toDateKey()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDays(fromDateKey, -i));
  }
  return result;
}

export function getGreeting(): { text: string; sub: string } {
  const hour = new Date().getHours();
  if (hour < 11) {
    return { text: 'Selamat Pagi!', sub: 'Awali hari dengan energi penuh & langkah kecil yang pasti.' };
  }
  if (hour < 15) {
    return { text: 'Selamat Siang!', sub: 'Jaga momentum terbaikmu, satu tugas demi satu tugas.' };
  }
  if (hour < 19) {
    return { text: 'Selamat Sore!', sub: 'Tuntaskan prioritas utama sebelum hari berakhir.' };
  }
  return { text: 'Selamat Malam!', sub: 'Apresiasi progres hari ini dan siapkan kemenangan besok.' };
}

export function calculateHabitStreak(completedDates: string[], todayKey: string = toDateKey()): {
  current: number;
  best: number;
} {
  if (!completedDates.length) return { current: 0, best: 0 };
  const unique = Array.from(new Set(completedDates)).sort();
  const dateSet = new Set(unique);

  // Current streak (counts today or yesterday as active)
  let current = 0;
  let cursor = dateSet.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (dateSet.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  // Best streak across history
  let best = 0;
  let run = 0;
  for (let i = 0; i < unique.length; i++) {
    if (i === 0) {
      run = 1;
    } else {
      const expected = addDays(unique[i - 1], 1);
      run = unique[i] === expected ? run + 1 : 1;
    }
    if (run > best) best = run;
  }

  return { current, best };
}

export function getISOWeekInfo(date: Date = new Date()): { key: string; label: string } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const monthShort = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date);
  return {
    key: `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    label: `Minggu ${weekNo} • ${monthShort} ${d.getUTCFullYear()}`,
  };
}

export function getMonthInfo(date: Date = new Date()): { key: string; label: string } {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const label = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
  return {
    key: `${year}-${month}`,
    label: label.charAt(0).toUpperCase() + label.slice(1),
  };
}

export const MOTIVATIONAL_QUOTES = [
  'Konsistensi kecil setiap hari mengalahkan semangat besar yang hanya sesekali.',
  'Masa depanmu dibentuk dari apa yang kamu kerjakan hari ini, bukan besok.',
  'Fokus pada progres, bukan kesempurnaan. Setiap centang adalah kemenangan!',
  'Energi positif datang dari aksi nyata. Mulai 5 menit pertama sekarang!',
  'Target besar selalu tercapai lewat kebiasaan harian yang kamu jaga.',
  'Jangan menunggu mood bagus—ciptakan momentum lewat satu tugas kecil dulu.',
];

export function getDailyQuote(dateKey: string = toDateKey()): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 997;
  }
  return MOTIVATIONAL_QUOTES[hash % MOTIVATIONAL_QUOTES.length];
}
