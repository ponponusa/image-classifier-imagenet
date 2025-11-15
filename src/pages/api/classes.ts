/**
 * クラス統計API
 */

import type { APIRoute } from 'astro';
import { getRepository } from '../../lib/repository.js';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const repository = await getRepository();
    const classes = await repository.listClasses({
      sortBy: 'image_count',
      order: 'desc',
    });

    return new Response(
      JSON.stringify({
        classes,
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
        error: error instanceof Error ? error.message : '統計情報の取得に失敗しました',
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
