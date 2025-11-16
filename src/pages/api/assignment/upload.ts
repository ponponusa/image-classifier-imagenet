/**
 * 課題仕様準拠 画像アップロードAPI
 *
 * @description 課題の仕様に準拠したレスポンス形式を返すエンドポイント
 */
import type { APIRoute } from 'astro';
import { getAnalyzer } from '../../../lib/analyzers/factory';
import { getDatabase } from '../../../lib/database';
import imagenetLabels from '../../../lib/analyzers/imagenet-labels.json';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const requestTimestamp = new Date().toISOString();
  const db = await getDatabase();

  try {
    const formData = await request.formData();
    const imagePath = formData.get('image_path') as string;

    if (!imagePath) {
      // エラー時のログ
      await db
        .insertInto('ai_analysis_log')
        .values({
          image_path: null,
          success: 0,
          message: 'Error:E50012',
          class: null,
          confidence: null,
          request_timestamp: requestTimestamp,
          response_timestamp: new Date().toISOString(),
        })
        .execute();

      return new Response(
        JSON.stringify({
          success: false,
          message: 'Error:E50012',
          estimated_data: {},
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // 画像を分析（mockアナライザーで適当な値を返す）
    const analyzer = getAnalyzer('mock');
    console.log('[Assignment API] Using analyzer:', analyzer.getName());
    await analyzer.initialize();
    // mockアナライザーはimage_pathを使わないので空文字でもOK
    const analysis = await analyzer.analyze(imagePath || '');
    await analyzer.cleanup();

    // メモリ解放を促す
    if (global.gc) {
      global.gc();
    }

    // クラス名をクラスインデックスに変換
    const classIndex = imagenetLabels.indexOf(analysis.predictedClass);
    const classNumber = classIndex >= 0 ? classIndex : 0;

    // 成功時のログ
    await db
      .insertInto('ai_analysis_log')
      .values({
        image_path: imagePath,
        success: 1,
        message: 'success',
        class: classNumber,
        confidence: analysis.confidence,
        request_timestamp: requestTimestamp,
        response_timestamp: new Date().toISOString(),
      })
      .execute();

    return new Response(
      JSON.stringify({
        success: true,
        message: 'success',
        estimated_data: {
          class: classNumber,
          confidence: parseFloat(analysis.confidence.toFixed(4)),
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Assignment upload error:', error);

    // エラー時のログ
    await db
      .insertInto('ai_analysis_log')
      .values({
        image_path: null,
        success: 0,
        message: 'Error:E50012',
        class: null,
        confidence: null,
        request_timestamp: requestTimestamp,
        response_timestamp: new Date().toISOString(),
      })
      .execute();

    return new Response(
      JSON.stringify({
        success: false,
        message: 'Error:E50012',
        estimated_data: {},
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
