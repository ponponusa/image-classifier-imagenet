<script lang="ts">
  import { onMount } from 'svelte';

  export let className: string;

  interface ImageData {
    id: number;
    file_name: string;
    confidence: number;
    analyzed_at: string;
  }

  let images: ImageData[] = [];
  let loading = true;
  let error = '';
  let totalCount = 0;

  async function fetchImages() {
    loading = true;
    error = '';
    try {
      const response = await fetch(`/api/classes/${className}/images`);
      if (!response.ok) {
        throw new Error('画像の取得に失敗しました');
      }
      const data = await response.json();
      images = data.images;
      totalCount = data.total;
    } catch (e) {
      error = e instanceof Error ? e.message : '画像の取得に失敗しました';
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    fetchImages();
  });
</script>

<div class="class-images">
  <div class="header">
    <h2>クラス「{className}」の画像</h2>
    <div class="stats">全 {totalCount} 件</div>
  </div>

  {#if loading}
    <div class="loading">読み込み中...</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if images.length === 0}
    <div class="empty">画像が見つかりません</div>
  {:else}
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>ファイル名</th>
            <th>信頼度</th>
            <th>分析日時</th>
            <th>アクション</th>
          </tr>
        </thead>
        <tbody>
          {#each images as image (image.id)}
            <tr>
              <td>{image.id}</td>
              <td class="file-name">{image.file_name}</td>
              <td>
                <span class="confidence">
                  {(image.confidence * 100).toFixed(2)}%
                </span>
              </td>
              <td>{new Date(image.analyzed_at).toLocaleString('ja-JP')}</td>
              <td>
                <a href={`/images/${image.id}`} class="btn btn-small">詳細</a>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style>
  .class-images {
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
  }

  h2 {
    margin: 0;
    color: #333;
  }

  .stats {
    color: #666;
    font-size: 0.9rem;
  }

  .loading,
  .error,
  .empty {
    text-align: center;
    padding: 2rem;
    color: #666;
  }

  .error {
    color: #d32f2f;
    background-color: #ffebee;
    border-radius: 4px;
  }

  .table-container {
    overflow-x: auto;
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  thead {
    background-color: #f5f5f5;
  }

  th {
    padding: 1rem;
    text-align: left;
    font-weight: 600;
    color: #333;
    border-bottom: 2px solid #e0e0e0;
  }

  td {
    padding: 1rem;
    border-bottom: 1px solid #e0e0e0;
  }

  tbody tr:hover {
    background-color: #f9f9f9;
  }

  .file-name {
    max-width: 400px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .confidence {
    font-weight: 600;
    color: #2e7d32;
  }

  .btn {
    padding: 0.5rem 1rem;
    background-color: #1976d2;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
    text-decoration: none;
    display: inline-block;
    transition: background-color 0.2s;
  }

  .btn:hover {
    background-color: #1565c0;
  }

  .btn-small {
    padding: 0.25rem 0.75rem;
  }
</style>
