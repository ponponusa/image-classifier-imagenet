/**
 * 画像アップロードAPI
 */
import type { APIRoute } from 'astro';
import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { analyzeImage } from '../../lib/api-client';
import { getRepository } from '../../lib/repository';

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const formData = await request.formData();
    const image = formData.get('image') as File;
    const analyzerType = url.searchParams.get('analyzer') || undefined;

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

    // 画像を分析（絶対パスを渡す）
    const analysis = await analyzeImage(fullPath, analyzerType);

    // データベースに保存
    const repository = await getRepository();
    const id = await repository.insert({
      image_path: filePath,
      file_name: originalName,
      file_size: image.size,
      predicted_class: analysis.predicted_class,
      confidence: analysis.confidence,
    });

    return new Response(
      JSON.stringify({
        id,
        message: '画像の登録が完了しました',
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
