const charset = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32 chars
const base = charset.length;

export const encode = (num: number) => {
  let out = "";
  for (let i = 0; i < 4; i++) {
    out = charset[num % base] + out;
    num = Math.floor(num / base);
  }
  return out;
};

export const decode = (str: string) => {
  if(str.length > 4){
    return null;
  }
  let num = 0;
  for (let i = 0; i < 4; i++) {
    num = num * base + charset.indexOf(str[i]);
  }
  return num;
};

export const formatDuration = (value?: number | string) => {
  if (value === undefined || value === null) {
    return "00:00:00";
  }
  const minutes = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(minutes)) {
    return "00:00:00";
  }
  const totalSeconds = Math.max(0, Math.round(minutes * 60));
  const hours = Math.floor(totalSeconds / 3600);
  const remainingSeconds = totalSeconds % 3600;
  const displayMinutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  return [hours, displayMinutes, seconds]
    .map((unit) => unit.toString().padStart(2, "0"))
    .join(":");
};

