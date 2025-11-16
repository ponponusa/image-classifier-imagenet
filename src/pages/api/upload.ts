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

    // 画像を分析（ワーカースレッドを使用してC++メモリを確実に解放）
    const startTime = Date.now();
    const memBefore = process.memoryUsage().heapUsed;

    console.log(`[Worker] Starting analysis with ${analyzerType}`);
    const analysis = await analyzeWithWorker(fullPath, analyzerType);
    console.log(`[Worker] Analysis completed: ${analysis.predictedClass}`);

    const processingTime = Date.now() - startTime;
    const memAfter = process.memoryUsage().heapUsed;
    const memoryUsage = (memAfter - memBefore) / 1024 / 1024; // MB

    // データベースに保存
    const repository = await getRepository();
    const id = await repository.insert({
      image_path: filePath,
      file_name: originalName,
      file_size: image.size,
      predicted_class: analysis.predictedClass,
      confidence: analysis.confidence,
    });

    // メタデータを保存
    await repository.insertMetadata({
      image_analysis_id: id,
      runtime: analysis.runtime,
      model_name: analysis.modelName,
      model_version: analysis.modelVersion,
      processing_time_ms: processingTime,
      memory_usage_mb: memoryUsage > 0 ? memoryUsage : null,
    });

    return new Response(
      JSON.stringify({
        id,
        message: '画像の登録が完了しました',
        analyzer: {
          type: analyzerType,
          runtime: analysis.runtime,
          model: analysis.modelName,
        },
        performance: {
          processingTime: `${processingTime}ms`,
          memoryUsage: memoryUsage > 0 ? `${memoryUsage.toFixed(2)}MB` : null,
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
