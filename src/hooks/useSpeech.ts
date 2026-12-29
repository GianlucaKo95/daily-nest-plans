import { useCallback, useEffect, useRef, useState } from "react";
import type { Sentence } from "@/lib/kidsDay";

const speech = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

/** Whether the device can read German aloud. Unknown until it has listed its voices. */
export function useGermanVoice(): { voice: SpeechSynthesisVoice | null; known: boolean } {
  const [voices, setVoices] = useState(() => speech?.getVoices() ?? []);
  const [waited, setWaited] = useState(!speech);
  useEffect(() => {
    if (!speech) return;
    const update = () => setVoices(speech.getVoices());
    update();
    speech.addEventListener("voiceschanged", update);
    const timer = setTimeout(() => setWaited(true), 3000);
    return () => { speech.removeEventListener("voiceschanged", update); clearTimeout(timer); };
  }, []);
  const german = voices.filter((v) => v.lang.toLowerCase().startsWith("de"));
  const voice = german.find((v) => /natural|premium|enhanced|google/i.test(v.name)) ?? german.find((v) => v.localService) ?? german[0] ?? null;
  return { voice, known: waited || voices.length > 0 };
}

/** Reads sentence by sentence and says which one it is at. */
export function useSpeech() {
  const { voice, known } = useGermanVoice();
  const [at, setAt] = useState<Sentence | null>(null);
  const round = useRef(0);

  const stop = useCallback(() => {
    round.current++;
    speech?.cancel();
    setAt(null);
  }, []);
  useEffect(() => stop, [stop]);

  const say = useCallback((sentences: Sentence[]) => {
    stop();
    if (!speech || !voice) return;
    const mine = round.current;
    sentences.forEach((s, i) => {
      const u = new SpeechSynthesisUtterance(s.text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.9; // slowly, for small ears
      u.onstart = () => { if (mine === round.current) setAt(s); };
      u.onend = u.onerror = () => { if (mine === round.current && i === sentences.length - 1) setAt(null); };
      speech.speak(u);
    });
  }, [voice, stop]);

  return { can: !!voice, known, at, say, stop };
}
