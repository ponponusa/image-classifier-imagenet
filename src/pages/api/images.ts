/**
 * 画像一覧API
 */

import type { APIRoute } from 'astro';
import { getRepository } from '../../lib/repository.js';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const sortBy = (url.searchParams.get('sortBy') || 'id') as 'id' | 'analyzed_at' | 'confidence';
    const order = (url.searchParams.get('order') || 'desc') as 'asc' | 'desc';
    const includeMetadata = url.searchParams.get('metadata') === 'true';
    const mode = url.searchParams.get('mode') || 'extended'; // 'assignment' or 'extended'

    console.log('[API /api/images] Received mode parameter:', mode);
    console.log('[API /api/images] Full URL:', request.url);

    const repository = await getRepository();

    // Assignmentモードの場合はai_analysis_logテーブルから取得
    if (mode === 'assignment') {
      console.log('[API /api/images] Entering assignment mode branch');
      const logs = await repository.listAiAnalysisLog({ limit, offset, sortBy, order });
      const total = await repository.countAiAnalysisLog();

      console.log('[Assignment Mode] Retrieved logs:', logs.length, 'Total:', total);

      return new Response(
        JSON.stringify({
          images: logs,
          total,
          limit,
          offset,
          mode: 'assignment',
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    console.log('[API /api/images] Entering extended mode branch (default)');
    // Extendedモード（デフォルト）
    const images = await repository.list({ limit, offset, sortBy, order });
    const total = await repository.count();

    // メタデータも含める場合
    let imagesWithMetadata = images;
    if (includeMetadata) {
      imagesWithMetadata = await Promise.all(
        images.map(async (image) => {
          const metadata = await repository.findMetadataByImageAnalysisId(image.id);
          return {
            ...image,
            metadata: metadata || null,
          };
        })
      );
    }

    return new Response(
      JSON.stringify({
        images: imagesWithMetadata,
        total,
        limit,
        offset,
        mode: 'extended',
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : '画像の取得に失敗しました',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
};
