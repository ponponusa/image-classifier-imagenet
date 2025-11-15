/**
 * AI分析ログのサンプルデータを挿入するスクリプト
 *
 * @description 課題モード（ai_analysis_log）のテスト用にサンプルデータを生成
 */

import { getDatabase } from '../lib/database';

async function seedAiAnalysisLog() {
  const db = await getDatabase();

  console.log('🌱 AI分析ログにサンプルデータを挿入中...');

  const sampleLogs = [
    {
      image_path: 'public/uploads/sample1.jpg',
      success: 1,
      message: 'success',
      class: 285, // Egyptian cat
      confidence: 0.9234,
      request_timestamp: new Date(Date.now() - 3600000).toISOString(),
      response_timestamp: new Date(Date.now() - 3599000).toISOString(),
    },
    {
      image_path: 'public/uploads/sample2.jpg',
      success: 1,
      message: 'success',
      class: 207, // Golden retriever
      confidence: 0.8756,
      request_timestamp: new Date(Date.now() - 7200000).toISOString(),
      response_timestamp: new Date(Date.now() - 7199000).toISOString(),
    },
    {
      image_path: 'public/uploads/sample3.jpg',
      success: 0,
      message: 'Error:E50012',
      class: null,
      confidence: null,
      request_timestamp: new Date(Date.now() - 10800000).toISOString(),
      response_timestamp: new Date(Date.now() - 10799000).toISOString(),
    },
    {
      image_path: 'public/uploads/car.jpg',
      success: 1,
      message: 'success',
      class: 817, // Sports car
      confidence: 0.9512,
      request_timestamp: new Date(Date.now() - 14400000).toISOString(),
      response_timestamp: new Date(Date.now() - 14399000).toISOString(),
    },
    {
      image_path: 'public/uploads/bird.jpg',
      success: 1,
      message: 'success',
      class: 14, // Indigo bunting
      confidence: 0.8234,
      request_timestamp: new Date(Date.now() - 18000000).toISOString(),
      response_timestamp: new Date(Date.now() - 17999000).toISOString(),
    },
    {
      image_path: null,
      success: 0,
      message: 'Error:E50012',
      class: null,
      confidence: null,
      request_timestamp: new Date(Date.now() - 21600000).toISOString(),
      response_timestamp: new Date(Date.now() - 21599000).toISOString(),
    },
    {
      image_path: 'public/uploads/airplane.jpg',
      success: 1,
      message: 'success',
      class: 404, // Airliner
      confidence: 0.9123,
      request_timestamp: new Date(Date.now() - 25200000).toISOString(),
      response_timestamp: new Date(Date.now() - 25199000).toISOString(),
    },
    {
      image_path: 'public/uploads/flower.jpg',
      success: 1,
      message: 'success',
      class: 985, // Daisy
      confidence: 0.8967,
      request_timestamp: new Date(Date.now() - 28800000).toISOString(),
      response_timestamp: new Date(Date.now() - 28799000).toISOString(),
    },
  ];

  for (const log of sampleLogs) {
    await db.insertInto('ai_analysis_log').values(log).execute();
  }

  // 挿入されたデータの確認
  const count = await db
    .selectFrom('ai_analysis_log')
    .select(({ fn }) => fn.count<number>('id').as('count'))
    .executeTakeFirst();

  console.log(`✅ ${sampleLogs.length}件のサンプルデータを挿入しました`);
  console.log(`📊 ai_analysis_logテーブルの総件数: ${count?.count || 0}件`);

  process.exit(0);
}

seedAiAnalysisLog().catch((error) => {
  console.error('❌ エラー:', error);
  process.exit(1);
});
