/**
 * グローバル型定義
 *
 * @description CDN経由で読み込まれるライブラリのグローバル変数型定義
 */

declare global {
  namespace ort {
    /**
     * ONNX テンソル
     */
    class Tensor {
      constructor(type: string, data: Float32Array | Uint8Array | Int32Array, dims: number[]);
      readonly data: Float32Array | Uint8Array | Int32Array;
      readonly dims: number[];
      readonly type: string;
    }

    /**
     * 推論セッション
     */
    namespace InferenceSession {
      interface SessionOptions {
        executionProviders?: string[];
        graphOptimizationLevel?: 'disabled' | 'basic' | 'extended' | 'all';
        enableCpuMemArena?: boolean;
        enableMemPattern?: boolean;
      }

      interface InferenceSession {
        readonly inputNames: readonly string[];
        readonly outputNames: readonly string[];
        run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>>;
        release(): Promise<void>;
      }

      function create(modelPath: string, options?: SessionOptions): Promise<InferenceSession>;
    }

    /**
     * ONNX Runtime環境設定
     */
    namespace env {
      namespace wasm {
        let wasmPaths: string | undefined;
        let numThreads: number | undefined;
        let simd: boolean | undefined;
      }
      let logLevel: 'verbose' | 'info' | 'warning' | 'error' | 'fatal';
      let debug: boolean;
    }
  }

  /**
   * TensorFlow.js (CDN版) - 将来の利用に備えて定義
   * @see https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js
   */
  namespace tf {
    // 必要に応じて定義を追加
  }

  interface Window {
    ort: typeof ort;
    tf?: typeof tf;
  }
}

export {};
