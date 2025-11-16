import type { MiddlewareHandler } from 'astro';

// Basic認証のミドルウェア
export const onRequest: MiddlewareHandler = async (context, next) => {
  // Basic認証が有効な場合のみチェック
  // Renderでは process.env を使用（実行時環境変数）
  const basicAuthEnabled = process.env.BASIC_AUTH_ENABLED === 'true';

  if (!basicAuthEnabled) {
    return next();
  }

  const basicAuthUser = process.env.BASIC_AUTH_USER;
  const basicAuthPassword = process.env.BASIC_AUTH_PASSWORD;

  // 認証情報が設定されていない場合はスキップ
  if (!basicAuthUser || !basicAuthPassword) {
    console.warn('Basic auth enabled but credentials not set');
    return next();
  }

  // Authorizationヘッダーを取得
  const authHeader = context.request.headers.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Basic ')) {
    // 認証情報がない場合は401を返す
    return new Response('Authentication required', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Secure Area"',
      },
    });
  }

  // Base64デコード
  const base64Credentials = authHeader.slice(6);
  const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
  const [username, password] = credentials.split(':');

  // 認証チェック
  if (username === basicAuthUser && password === basicAuthPassword) {
    // 認証成功
    return next();
  }

  // 認証失敗
  return new Response('Invalid credentials', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Secure Area"',
    },
  });
};
