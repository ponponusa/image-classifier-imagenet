/**
 * 画像アップロードAPI
 */
import type { APIRoute } from 'astro';
import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { getRepository } from '../../lib/repository';
import { analyzeWithWorker } from '../../lib/worker-helper';

export const prerender = false;

type AnalyzerType =
  | 'mock'
  | 'mobilenet'
  | 'mobilenet-v2'
  | 'inception-v3'
  | 'squeezenet-onnx'
  | 'mobilenet-v2-onnx'
  | 'resnet50-onnx';

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const formData = await request.formData();
    const image = formData.get('image') as File;
    const analyzerType = (url.searchParams.get('analyzer') || 'mobilenet') as AnalyzerType;
    const isClientExecution = url.searchParams.get('client') === 'true';

    if (!image) {
      return new Response(JSON.stringify({ error: 'ファイルが指定されていません' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ファイル名をタイムスタンプ + 元のファイル名で生成
    const timestamp = Date.now();
    const originalName = image.name;
    const fileName = `${timestamp}-${originalName}`;
    const uploadDir = 'uploads';
    const filePath = join(uploadDir, fileName);
    const fullPath = join(process.cwd(), 'public', filePath);

    // uploadsディレクトリが存在しない場合は作成
    const uploadsPath = join(process.cwd(), 'public', uploadDir);
    await mkdir(uploadsPath, { recursive: true });

    // ファイルを保存
    const arrayBuffer = await image.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(fullPath, buffer);

    let predictedClass: string;
    let confidence: number;
    let runtime: 'tensorflow' | 'onnx' | 'onnx-web';
    let modelName: string;
    let modelVersion: string | null;
    let processingTime: number;
    let memoryUsage: number | null = null;

    if (isClientExecution) {
      // クライアント実行: フォームデータから分析結果を取得
      predictedClass = formData.get('predicted_class') as string;
      confidence = parseFloat(formData.get('confidence') as string);
      runtime = 'onnx-web';

      // analyzerTypeに基づいてモデル名を設定
      switch (analyzerType) {
        case 'squeezenet-onnx':
          modelName = 'SqueezeNet';
          modelVersion = '1.1';
          break;
        case 'mobilenet-v2-onnx':
          modelName = 'MobileNetV2';
          modelVersion = '1.2';
          break;
        case 'resnet50-onnx':
          modelName = 'ResNet-50';
          modelVersion = '2.0';
          break;
        default:
          modelName = 'Unknown';
          modelVersion = null;
      }

      processingTime = 0; // クライアント側で測定済み
      memoryUsage = null; // サーバーメモリ使用なし

      console.log(`[Client] Result received: ${predictedClass} (${confidence}) [${analyzerType}]`);
    } else {
      // サーバー実行: ワーカースレッドで画像を分析
      const startTime = Date.now();
      const memBefore = process.memoryUsage().heapUsed;

      console.log(`[Worker] Starting analysis with ${analyzerType}`);
      const analysis = await analyzeWithWorker(fullPath, analyzerType);
      console.log(`[Worker] Analysis completed: ${analysis.predictedClass}`);

      processingTime = Date.now() - startTime;
      const memAfter = process.memoryUsage().heapUsed;
      const memDiff = (memAfter - memBefore) / 1024 / 1024; // MB

      predictedClass = analysis.predictedClass;
      confidence = analysis.confidence;
      runtime = analysis.runtime;
      modelName = analysis.modelName;
      modelVersion = analysis.modelVersion;
      memoryUsage = memDiff > 0 ? memDiff : null;
    }

    // データベースに保存
    const repository = await getRepository();
    const id = await repository.insert({
      image_path: filePath,
      file_name: originalName,
      file_size: image.size,
      predicted_class: predictedClass,
      confidence: confidence,
    });

    // メタデータを保存
    await repository.insertMetadata({
      image_analysis_id: id,
      runtime: runtime,
      model_name: modelName,
      model_version: modelVersion,
      processing_time_ms: processingTime,
      memory_usage_mb: memoryUsage,
    });

    return new Response(
      JSON.stringify({
        id,
        message: '画像の登録が完了しました',
        analyzer: {
          type: analyzerType,
          runtime: runtime,
          model: modelName,
        },
        performance: {
          processingTime: processingTime > 0 ? `${processingTime}ms` : 'N/A (Client)',
          memoryUsage: memoryUsage ? `${memoryUsage.toFixed(2)}MB` : null,
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Upload error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'アップロードに失敗しました',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
