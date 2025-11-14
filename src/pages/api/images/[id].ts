/**
 * 画像詳細API
 */

import type { APIRoute } from 'astro';
import { getRepository } from '../../../lib/repository.js';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  try {
    const id = parseInt(params.id || '0');
    if (isNaN(id)) {
      return new Response(
        JSON.stringify({
          error: 'Invalid ID',
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const repository = await getRepository();
    const image = await repository.findById(id);

    if (!image) {
      return new Response(
        JSON.stringify({
          error: 'Image not found',
        }),
        {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    return new Response(JSON.stringify(image), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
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
