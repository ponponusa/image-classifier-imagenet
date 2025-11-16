<script lang="ts">
  import { onMount } from 'svelte';
  import { imageUpdateStore } from '../lib/stores/images';
  import type { DisplayMode } from '../lib/stores/images';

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

  interface AiAnalysisLogData {
    id: number;
    image_path: string | null;
    success: number;
    message: string | null;
    class: number | null;
    confidence: number | null;
    request_timestamp: string | null;
    response_timestamp: string | null;
  }

  let images: (ImageData | AiAnalysisLogData)[] = [];
  let loading = true;
  let error = '';
  let currentPage = 1;
  let totalCount = 0;
  const limit = 10;

  let sortBy: 'id' | 'analyzed_at' | 'confidence' = 'id';
  let order: 'asc' | 'desc' = 'desc';
  let viewMode: 'table' | 'thumbnail' = 'table';
  let displayMode: DisplayMode = 'extended'; // Assignment/Extendedモード切り替え

  // ストアの変更を監視して自動リロード（displayModeが変更された時は除く）
  let previousDisplayMode: DisplayMode = displayMode;
  $: {
    // モード情報が含まれている場合は自動切り替え
    if ($imageUpdateStore.mode && $imageUpdateStore.mode !== displayMode) {
      displayMode = $imageUpdateStore.mode;
      previousDisplayMode = displayMode;
      currentPage = 1;
      fetchImages();
    } else if ($imageUpdateStore.counter > 0 && displayMode === previousDisplayMode) {
      fetchImages();
    }
  }

  // モード変更時の処理
  $: {
    if (displayMode !== previousDisplayMode) {
      previousDisplayMode = displayMode;
      // ユーザーが手動で切り替えた場合はストアのモード情報をクリア
      imageUpdateStore.clearMode();
      if (displayMode === 'assignment') {
        viewMode = 'table'; // Assignmentモードは強制的にテーブル表示
      }
      currentPage = 1; // ページをリセット
      fetchImages();
    }
  }

  async function fetchImages() {
    loading = true;
    error = '';
    try {
      const offset = (currentPage - 1) * limit;
      const url = `/api/images?limit=${limit}&offset=${offset}&sortBy=${sortBy}&order=${order}&mode=${displayMode}`;
      console.log('[Frontend] Fetching:', url);
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('画像の取得に失敗しました');
      }
      const data = await response.json();
      console.log('[Frontend] Received mode:', data.mode, 'Records:', data.images.length);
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
    <div class="header-controls">
      <!-- モード選択ドロップダウン -->
      <select bind:value={displayMode} class="mode-select">
        <option value="extended">拡張モード</option>
        <option value="assignment">課題モード</option>
      </select>

      <!-- View Toggle (Assignmentモードでは非活性) -->
      <div class="view-toggle">
        <button
          class:active={viewMode === 'table'}
          on:click={() => (viewMode = 'table')}
          title="テーブル表示"
          disabled={displayMode === 'assignment'}
        >
          <i class="fas fa-list"></i>
        </button>
        <button
          class:active={viewMode === 'thumbnail'}
          on:click={() => (viewMode = 'thumbnail')}
          title="サムネイル表示"
          disabled={displayMode === 'assignment'}
        >
          <i class="fas fa-th"></i>
        </button>
      </div>
      <div class="stats">全 {totalCount} 件</div>
    </div>
  </div>

  {#if loading}
    <div class="loading">読み込み中...</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if images.length === 0}
    <div class="empty">画像が登録されていません</div>
  {:else if displayMode === 'assignment'}
    <!-- Assignmentモード: ai_analysis_logテーブル表示 -->
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>
              <button on:click={() => handleSort('id')} class="sort-button">
                ID {sortBy === 'id' ? (order === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>画像パス</th>
            <th>成功</th>
            <th>クラス</th>
            <th>
              <button on:click={() => handleSort('confidence')} class="sort-button">
                信頼度 {sortBy === 'confidence' ? (order === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>メッセージ</th>
            <th>リクエスト日時</th>
            <th>レスポンス日時</th>
          </tr>
        </thead>
        <tbody>
          {#each images as log (log.id)}
            <tr>
              <td>{log.id}</td>
              <td class="file-name">{'image_path' in log ? log.image_path || '-' : '-'}</td>
              <td>
                <span
                  class="badge"
                  class:success={'success' in log && log.success === 1}
                  class:failure={'success' in log && log.success === 0}
                >
                  {'success' in log ? (log.success === 1 ? '成功' : '失敗') : '-'}
                </span>
              </td>
              <td>{'class' in log && log.class !== null ? log.class : '-'}</td>
              <td>
                <span class="confidence">
                  {'confidence' in log && log.confidence !== null
                    ? (log.confidence * 100).toFixed(2) + '%'
                    : '-'}
                </span>
              </td>
              <td class="message">{'message' in log ? log.message || '-' : '-'}</td>
              <td class="timestamp">
                {#if 'request_timestamp' in log && log.request_timestamp}
                  {new Date(log.request_timestamp).toLocaleDateString('ja-JP')}<br />
                  {new Date(log.request_timestamp).toLocaleTimeString('ja-JP')}
                {:else}
                  -
                {/if}
              </td>
              <td class="timestamp">
                {#if 'response_timestamp' in log && log.response_timestamp}
                  {new Date(log.response_timestamp).toLocaleDateString('ja-JP')}<br />
                  {new Date(log.response_timestamp).toLocaleTimeString('ja-JP')}
                {:else}
                  -
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if viewMode === 'thumbnail'}
    <!-- Extendedモード: サムネイル表示 -->
    <div class="thumbnail-grid">
      {#each images as image (image.id)}
        <div class="thumbnail-card">
          <a href={`/images/${image.id}`} class="thumbnail-link">
            <div class="thumbnail-image">
              <img
                src={`/${'image_path' in image ? image.image_path : ''}`}
                alt={'file_name' in image ? image.file_name : ''}
              />
            </div>
            <div class="thumbnail-info">
              <div class="thumbnail-header">
                <span class="thumbnail-id">#{image.id}</span>
                {#if 'predicted_class' in image && image.predicted_class}
                  <a
                    href="/classes/{encodeURIComponent(image.predicted_class)}"
                    class="badge badge-link"
                  >
                    {image.predicted_class}
                  </a>
                {:else}
                  <span class="badge"></span>
                {/if}
              </div>
              <div class="thumbnail-filename">
                {'file_name' in image ? image.file_name : ''}
              </div>
              <div class="thumbnail-confidence">
                信頼度: {'confidence' in image && image.confidence !== null
                  ? (image.confidence * 100).toFixed(2)
                  : '0'}%
              </div>
            </div>
          </a>
        </div>
      {/each}
    </div>

    <!-- ページネーション -->
    <div class="pagination">
      <button on:click={prevPage} disabled={currentPage === 1} class="btn"> 前へ </button>
      <span class="page-info">
        {currentPage} / {totalPages} ページ
      </span>
      <button on:click={nextPage} disabled={currentPage >= totalPages} class="btn"> 次へ </button>
    </div>
  {:else}
    <!-- Extendedモード: テーブル表示 -->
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
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each images as image (image.id)}
            <tr>
              <td>{image.id}</td>
              <td class="file-name">{'file_name' in image ? image.file_name : ''}</td>
              <td>
                {#if 'predicted_class' in image && image.predicted_class}
                  <a
                    href="/classes/{encodeURIComponent(image.predicted_class)}"
                    class="badge badge-link"
                  >
                    {image.predicted_class}
                  </a>
                {:else}
                  <span class="badge"></span>
                {/if}
              </td>
              <td>
                <span class="confidence">
                  {'confidence' in image && image.confidence !== null
                    ? (image.confidence * 100).toFixed(2)
                    : '0'}%
                </span>
              </td>
              <td class="analyzed-at">
                {'analyzed_at' in image
                  ? new Date(image.analyzed_at).toLocaleDateString('ja-JP')
                  : ''}<br />
                {'analyzed_at' in image
                  ? new Date(image.analyzed_at).toLocaleTimeString('ja-JP')
                  : ''}
              </td>
              <td>
                <a href={`/images/${image.id}`} class="icon-btn" title="詳細を見る">
                  <i class="fas fa-eye"></i>
                </a>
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

  .header-controls {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .mode-select {
    padding: 0.5rem 0.75rem;
    border: none;
    border-radius: 4px;
    background: transparent;
    font-size: 0.875rem;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .mode-select:hover {
    background: #f5f5f5;
  }

  .mode-select:focus {
    outline: none;
    background: #f5f5f5;
  }

  .view-toggle {
    display: flex;
    gap: 0.5rem;
    background: #f5f5f5;
    padding: 0.25rem;
    border-radius: 6px;
  }

  .view-toggle button {
    padding: 0.5rem 0.75rem;
    background: transparent;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    color: #666;
    font-size: 1rem;
    transition: all 0.2s;
  }

  .view-toggle button:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .view-toggle button:hover {
    background: #e0e0e0;
  }

  .view-toggle button.active {
    background: white;
    color: #1976d2;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  }

  .stats {
    color: #666;
    font-size: 0.9rem;
  }

  .loading,
  .error,
  .empty {
    text-align: center;
    padding: 3rem;
    color: #666;
  }

  /* Thumbnail Grid Styles */
  .thumbnail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 1rem;
    padding: 1rem 0;
  }

  .thumbnail-card {
    background: white;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    transition: all 0.2s ease;
  }

  .thumbnail-card:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    transform: translateY(-2px);
  }

  .thumbnail-link {
    text-decoration: none;
    color: inherit;
    display: block;
  }

  .thumbnail-image {
    width: 100%;
    height: 124px;
    overflow: hidden;
    background: #f5f5f5;
  }

  .thumbnail-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .thumbnail-info {
    padding: 1rem;
  }

  .thumbnail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.5rem;
  }

  .thumbnail-id {
    font-size: 0.875rem;
    color: #666;
    font-weight: 500;
  }

  .thumbnail-filename {
    font-size: 0.875rem;
    font-weight: 500;
    color: #333;
    margin-bottom: 0.5rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .thumbnail-confidence {
    font-size: 0.75rem;
    color: #666;
  }

  /* Responsive adjustments */
  @media (max-width: 768px) {
    .thumbnail-grid {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 0.75rem;
    }

    .thumbnail-info {
      padding: 0.75rem;
    }
  }

  @media (max-width: 480px) {
    .thumbnail-grid {
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 0.5rem;
    }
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
    white-space: nowrap;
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

  .analyzed-at {
    font-size: 0.95em;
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

  .badge-link {
    text-decoration: none;
    transition: all 0.2s;
  }

  .badge-link:hover {
    background-color: #1976d2;
    color: white;
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .badge.success {
    background-color: #e8f5e9;
    color: #2e7d32;
    white-space: nowrap;
    font-size: 0.8125rem;
  }

  .badge.failure {
    background-color: #ffebee;
    color: #c62828;
    white-space: nowrap;
    font-size: 0.8125rem;
  }

  .message {
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.875rem;
    color: #666;
  }

  .timestamp {
    font-size: 0.875rem;
    white-space: nowrap;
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

  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    background-color: white;
    color: #666;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
    transition: all 0.2s;
    text-decoration: none;
  }

  .icon-btn:hover {
    background-color: #f5f5f5;
    color: #1976d2;
  }
</style>
