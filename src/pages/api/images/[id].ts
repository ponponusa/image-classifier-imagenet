/**
 * 画像詳細API
 */

import type { APIRoute } from 'astro';
import { getRepository } from '../../../lib/repository.js';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';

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

    // メタデータも取得
    const metadata = await repository.findMetadataByImageAnalysisId(id);

    return new Response(
      JSON.stringify({
        ...image,
        metadata: metadata || null,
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

export const DELETE: APIRoute = async ({ params }) => {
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

    // ファイルを削除
    const filePath = join(process.cwd(), 'public', image.image_path);
    try {
      await unlink(filePath);
    } catch (error) {
      console.error('Failed to delete file:', error);
      // ファイル削除失敗してもDBからは削除する
    }

    // DBから削除
    await repository.delete(id);

    return new Response(JSON.stringify({ message: '画像を削除しました' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Delete error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : '削除に失敗しました',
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
