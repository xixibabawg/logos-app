import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

/**
 * 将长篇 Markdown 论文清洗并按自然段/句号切分为适合 Android 原生 TTS 的安全片段（每段 ≤ 260 字）
 */
export function splitTextForTts(rawText: string): string[] {
  const cleaned = rawText
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#>*`_~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\r\n/g, '\n');

  const rawParagraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const chunks: string[] = [];
  for (const para of rawParagraphs) {
    if (para.length <= 260) {
      chunks.push(para);
    } else {
      // 按中文句末标点再细分，确保每段不超过 Android TTS 限制
      const sentences = para.split(/(?<=[。！？；;!?])/);
      let buf = '';
      for (const s of sentences) {
        if ((buf + s).length > 260 && buf.length > 0) {
          chunks.push(buf.trim());
          buf = s;
        } else {
          buf += s;
        }
      }
      if (buf.trim()) chunks.push(buf.trim());
    }
  }
  return chunks;
}

export async function speakChunk(text: string, rate: number): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await TextToSpeech.speak({
      text,
      lang: 'zh-CN',
      rate,
      pitch: 1.0,
      volume: 1.0,
      category: 'ambient',
    });
    return;
  }

  // Web 浏览器回退
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    throw new Error('当前环境不支持语音合成，请在安卓真机或现代桌面浏览器中使用。');
  }

  await new Promise<void>((resolve, reject) => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = rate;
    utter.onend = () => resolve();
    utter.onerror = (ev) => {
      if (ev.error === 'interrupted' || ev.error === 'canceled') {
        resolve();
      } else {
        reject(new Error(`浏览器语音播放失败 (${ev.error})`));
      }
    };
    synth.speak(utter);
  });
}

export async function stopSpeaking(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await TextToSpeech.stop();
    } catch {
      // ignore
    }
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
