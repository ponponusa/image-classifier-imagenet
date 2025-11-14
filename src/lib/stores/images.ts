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

// 画像が追加・削除された時に通知するためのストア
function createImageStore() {
  const { subscribe, set, update } = writable<number>(0);

  return {
    subscribe,
    // 画像が追加されたことを通知
    notifyAdded: () => update((n) => n + 1),
    // 画像が削除されたことを通知
    notifyDeleted: () => update((n) => n + 1),
    // リセット
    reset: () => set(0),
  };
}

export const imageUpdateStore = createImageStore();
