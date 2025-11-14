<script lang="ts">
  import { onMount } from 'svelte';

  interface ImageData {
    id: number;
    image_path: string;
    file_name: string;
    file_size: number | null;
    predicted_class: string;
    confidence: number;
    analyzed_at: string;
    created_at: string;
  }

  let images: ImageData[] = [];
  let loading = true;
  let error = '';
  let currentPage = 1;
  let totalCount = 0;
  const limit = 10;

  let sortBy: 'id' | 'analyzed_at' | 'confidence' = 'id';
  let order: 'asc' | 'desc' = 'desc';

  async function fetchImages() {
    loading = true;
    error = '';
    try {
      const offset = (currentPage - 1) * limit;
      const response = await fetch(
        `/api/images?limit=${limit}&offset=${offset}&sortBy=${sortBy}&order=${order}`
      );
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

  function nextPage() {
    if (currentPage * limit < totalCount) {
      currentPage++;
      fetchImages();
    }
  }

  function prevPage() {
    if (currentPage > 1) {
      currentPage--;
      fetchImages();
    }
  }

  function handleSort(field: typeof sortBy) {
    if (sortBy === field) {
      order = order === 'asc' ? 'desc' : 'asc';
    } else {
      sortBy = field;
      order = 'desc';
    }
    currentPage = 1;
    fetchImages();
  }

  onMount(() => {
    fetchImages();
  });

  $: totalPages = Math.ceil(totalCount / limit);
</script>

<div class="image-list">
  <div class="header">
    <h2>画像一覧</h2>
    <div class="stats">
      全 {totalCount} 件
    </div>
  </div>

  {#if loading}
    <div class="loading">読み込み中...</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if images.length === 0}
    <div class="empty">画像が登録されていません</div>
  {:else}
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>
              <button on:click={() => handleSort('id')} class="sort-button">
                ID {sortBy === 'id' ? (order === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>ファイル名</th>
            <th>クラス</th>
            <th>
              <button on:click={() => handleSort('confidence')} class="sort-button">
                信頼度 {sortBy === 'confidence' ? (order === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>
              <button on:click={() => handleSort('analyzed_at')} class="sort-button">
                分析日時 {sortBy === 'analyzed_at' ? (order === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>アクション</th>
          </tr>
        </thead>
        <tbody>
          {#each images as image (image.id)}
            <tr>
              <td>{image.id}</td>
              <td class="file-name">{image.file_name}</td>
              <td>
                <span class="badge">{image.predicted_class}</span>
              </td>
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

    <div class="pagination">
      <button on:click={prevPage} disabled={currentPage === 1} class="btn"> 前へ </button>
      <span class="page-info">
        {currentPage} / {totalPages} ページ
      </span>
      <button on:click={nextPage} disabled={currentPage >= totalPages} class="btn"> 次へ </button>
    </div>
  {/if}
</div>

<style>
  .image-list {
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
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .badge {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    background-color: #e3f2fd;
    color: #1976d2;
    border-radius: 12px;
    font-size: 0.875rem;
    font-weight: 500;
  }

  .confidence {
    font-weight: 600;
    color: #2e7d32;
  }

  .sort-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    font-weight: 600;
    color: #333;
    font-size: inherit;
  }

  .sort-button:hover {
    color: #1976d2;
  }

  .pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    margin-top: 1.5rem;
  }

  .page-info {
    color: #666;
  }

  .btn {
    padding: 0.5rem 1rem;
    background-color: #1976d2;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
    transition: background-color 0.2s;
  }

  .btn:hover:not(:disabled) {
    background-color: #1565c0;
  }

  .btn:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }

  .btn-small {
    padding: 0.25rem 0.75rem;
    font-size: 0.875rem;
    text-decoration: none;
    display: inline-block;
  }
</style>
