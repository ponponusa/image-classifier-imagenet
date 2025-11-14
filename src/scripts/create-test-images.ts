/**
 * テスト画像生成スクリプト
 */

import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const testImagesDir = 'test-images';

// ディレクトリが存在しない場合は作成
if (!fs.existsSync(testImagesDir)) {
  fs.mkdirSync(testImagesDir, { recursive: true });
}

// 3つのテスト画像を生成
const images = [
  { name: 'test1.jpg', color: { r: 100, g: 150, b: 200 } }, // 青系
  { name: 'test2.jpg', color: { r: 200, g: 100, b: 100 } }, // 赤系
  { name: 'test3.jpg', color: { r: 100, g: 200, b: 100 } }, // 緑系
];

async function createTestImages() {
  for (const img of images) {
    const imagePath = path.join(testImagesDir, img.name);

    await sharp({
      create: {
        width: 224,
        height: 224,
        channels: 3,
        background: img.color,
      },
    })
      .jpeg()
      .toFile(imagePath);

    console.log(`✓ Created: ${imagePath}`);
  }

  console.log('\nテスト画像の生成が完了しました');
}

createTestImages().catch(console.error);
