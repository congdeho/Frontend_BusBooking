// Utility to map schedule info (busName, busCode) to a static image path in /public/buses
// Strategy: prefer explicit sch.busImage (if backend supplies). Otherwise, slugify busName or busCode
// and return `/buses/<slug>.jpg`. Keep a small mapping object for known carriers you want to ship images for.

function slugify(str = '') {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}


// For this project we only have 4 bus types; implement simple rules to map them to
// static images shipped in public/buses/*.svg (these are created as placeholders).
const TYPE_MAP = [
  { check: (s) => /giuong|giuongnam/i.test(s) && /40|\b40\b/.test(s), base: 'giuong-nam-40-cho' },
  { check: (s) => /ghe|ghe-ngoi|ghengoi|gh[eèéẻẽêếềế]/i.test(s) && /29|\b29\b/.test(s), base: 'ghe-ngoi-29-cho' },
  { check: (s) => /giuong|giuongnam/i.test(s) && /34|\b34\b/.test(s), base: 'giuong-nam-34-cho' },
  { check: (s) => /ghe|ghe-ngoi|ghengoi|gh[eèéẻẽêếềế]/i.test(s) && /45|\b45\b/.test(s), base: 'ghe-ngoi-45-cho' },
]

function normalizeText(str = '') {
  // remove diacritics and to lower
  try {
    return str
      .toString()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
  } catch (e) {
    // fallback for environments without Unicode property escapes
    return str
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  }
}

export function getBusImageFromSchedule(sch = {}) {
  // 1) If backend already returned a fully qualified URL or relative path, use it
  if (sch.busImage) return sch.busImage

  const candidates = [sch.busType, sch.description, sch.busName, sch.busCode].filter(Boolean).join(' ')
  const text = normalizeText(candidates)

  for (const item of TYPE_MAP) {
    try {
      if (item.check(text)) {
        // prefer common raster formats first (jpg, webp, png) then svg
        const exts = ['.jpg', '.webp', '.png', '.svg']
        for (const ext of exts) {
          // return candidate path; onError in <img> will fallback if file missing
          return `/buses/${item.base}${ext}`
        }
      }
    } catch (e) {
      // ignore and continue
    }
  }

  // fallback: try slug from name/code
  const key = (sch.busCode || sch.busName || '').toString().trim()
  if (!key) return '/bus-default.jpg'
  const slug = slugify(key)
  return `/buses/${slug}.jpg`
}

export default getBusImageFromSchedule
