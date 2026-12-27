/** 5400 -> "1 h 30 min". Seconds are only shown for spans under a minute. */
export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  if (total < 60) return `${total} s`;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(" ");
}

/** Discord renders this in every reader's own time zone. */
export const timestamp = (ms, style = "t") => `<t:${Math.floor(ms / 1000)}:${style}>`;
