/**
 * アナライザー一覧API
 */
import type { APIRoute } from 'astro';
import { getAllAnalyzers, getAnalyzersByRuntime } from '../../lib/analyzers/factory';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  try {
    const runtime = url.searchParams.get('runtime') as 'tensorflow' | 'onnx' | null;

    let analyzers;
    if (runtime) {
      // ランタイムでフィルタリング
      const types = getAnalyzersByRuntime(runtime);
      analyzers = types.map((type) => ({
        type,
        ...getAllAnalyzers().find((a) => a.type === type),
      }));
    } else {
      // すべてのアナライザー
      analyzers = getAllAnalyzers();
    }

    return new Response(
      JSON.stringify({
        analyzers,
        total: analyzers.length,
        runtime: runtime || 'all',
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
        error: error instanceof Error ? error.message : 'アナライザーの取得に失敗しました',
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
