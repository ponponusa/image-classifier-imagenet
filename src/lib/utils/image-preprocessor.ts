/**
 * 画像前処理ユーティリティ
 *
 * @description 画像の読み込み、リサイズ、正規化などの前処理を行う
 */

import { statSync } from 'node:fs';

// テスト環境では遅延ロードでパフォーマンスを改善
const loadSharp = async () => {
  const sharp = await import('sharp');
  return sharp.default;
};

const loadTensorFlow = async () => {
  return await import('@tensorflow/tfjs-node');
};

/**
 * 画像の前処理オプション
 */
export interface ImagePreprocessOptions {
  width?: number;
  height?: number;
  normalize?: boolean;
}

/**
 * 画像情報
 */
export interface ImageInfo {
  path: string;
  fileName: string;
  fileSize: number;
  width: number;
  height: number;
}

/**
 * 画像ファイルの情報を取得
 *
 * @param {string} imagePath 画像ファイルのパス
 * @returns {Promise<ImageInfo>} 画像情報
 */
export async function getImageInfo(imagePath: string): Promise<ImageInfo> {
  const sharp = await loadSharp();
  const stats = statSync(imagePath);
  const metadata = await sharp(imagePath).metadata();

  const fileName = imagePath.split('/').pop() || imagePath;

  return {
    path: imagePath,
    fileName,
    fileSize: stats.size,
    width: metadata.width || 0,
    height: metadata.height || 0,
  };
}

/**
 * 画像を読み込んでテンソルに変換
 *
 * @param {string} imagePath 画像ファイルのパス
 * @param {ImagePreprocessOptions} options 前処理オプション
 * @returns {Promise<unknown>} 画像テンソル
 */
export async function loadImage(
  imagePath: string,
  options: ImagePreprocessOptions = {}
): Promise<unknown> {
  const sharp = await loadSharp();
  const tf = await loadTensorFlow();
  const { width = 224, height = 224, normalize = true } = options;

  // Sharp で画像をリサイズして RGB Buffer に変換
  const { data, info } = await sharp(imagePath)
    .resize(width, height, {
      fit: 'cover',
      position: 'center',
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Buffer を配列に変換
  const pixels = new Uint8Array(data);
  const numPixels = info.width * info.height * info.channels;

  // Float32Array に変換
  const float32Data = new Float32Array(numPixels);
  for (let i = 0; i < numPixels; i++) {
    float32Data[i] = normalize ? pixels[i] / 255 : pixels[i];
  }

  // Tensor を作成
  return tf.tensor3d(float32Data, [info.height, info.width, info.channels]);
}

/**
 * バッチ用に画像テンソルを拡張
 *
 * @param {unknown} tensor 画像テンソル
 * @returns {unknown} バッチ次元を追加したテンソル
 */
export function expandBatchDim(tensor: unknown): unknown {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (tensor as any).expandDims(0);
}

/**
 * 画像ファイルの存在と読み取り可能性を確認
 *
 * @param {string} imagePath 画像ファイルのパス
 * @returns {boolean} ファイルが存在して読み取り可能な場合 true
 */
export function validateImagePath(imagePath: string): boolean {
  try {
    const stats = statSync(imagePath);
    return stats.isFile();
  } catch {
    return false;
  }
}

/**
 * サポートされている画像形式かどうかを確認
 *
 * @param {string} imagePath 画像ファイルのパス
 * @returns {boolean} サポートされている形式の場合 true
 */
export function isSupportedImageFormat(imagePath: string): boolean {
  const supportedFormats = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
  const ext = imagePath.toLowerCase().substring(imagePath.lastIndexOf('.'));
  return supportedFormats.includes(ext);
}
