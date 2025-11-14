/**
 * クラス別画像一覧API
 */

import type { APIRoute } from 'astro';
import { getRepository } from '../../../../lib/repository.js';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  try {
    const className = params.className || '';

    const repository = await getRepository();
    const images = await repository.listByClass({
      className,
      limit: 100,
      offset: 0,
      sortBy: 'confidence',
      order: 'desc',
    });
    const total = await repository.countByClass(className);

    return new Response(
      JSON.stringify({
        images,
        total,
        className,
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
