import type { APIRoute } from 'astro';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

// アップロードされた画像を配信するエンドポイント
export const GET: APIRoute = async ({ params }) => {
  const { filename } = params;

  if (!filename) {
    return new Response('Filename required', { status: 400 });
  }

  // ファイルパスを構築
  const filePath = join(process.cwd(), 'public', 'uploads', filename);

  // ファイルの存在確認
  if (!existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    return new Response('File not found', { status: 404 });
  }

  try {
    // ファイルを読み込み
    const fileBuffer = await readFile(filePath);

    // MIMEタイプを推測
    const ext = filename.split('.').pop()?.toLowerCase();
    const mimeTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
    };
    const contentType = mimeTypes[ext || ''] || 'application/octet-stream';

    // レスポンスを返す
    return new Response(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Error serving image:', error);
    return new Response('Internal server error', { status: 500 });
  }
};

export const prerender = false;
