/**
 * 画像一覧のストア
 */
import { writable } from 'svelte/store';

export interface ImageData {
  id: number;
  image_path: string;
  file_name: string;
  file_size: number | null;
  predicted_class: string;
  confidence: number;
  analyzed_at: string;
  created_at: string;
}

export type DisplayMode = 'assignment' | 'extended';

export interface ImageUpdateEvent {
  counter: number;
  mode?: DisplayMode;
}

// 画像が追加・削除された時に通知するためのストア
function createImageStore() {
  const { subscribe, set, update } = writable<ImageUpdateEvent>({ counter: 0 });

  return {
    subscribe,
    // 画像が追加されたことを通知（モード情報付き）
    notifyAdded: (mode?: DisplayMode) => update((state) => ({ counter: state.counter + 1, mode })),
    // 画像が削除されたことを通知
    notifyDeleted: () => update((state) => ({ counter: state.counter + 1 })),
    // モード情報のみクリア
    clearMode: () => update((state) => ({ ...state, mode: undefined })),
    // リセット
    reset: () => set({ counter: 0 }),
  };
}

export const imageUpdateStore = createImageStore();
