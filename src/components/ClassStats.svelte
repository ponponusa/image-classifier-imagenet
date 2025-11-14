<script lang="ts">
  import { onMount } from 'svelte';
  import { imageUpdateStore } from '../lib/stores/images';

  interface ClassStat {
    class_name: string;
    image_count: number;
    avg_confidence: number | null;
    min_confidence: number | null;
    max_confidence: number | null;
  }

  let stats: ClassStat[] = [];
  let loading = true;
  let error = '';
  let sortBy:
    | 'avg_confidence'
    | 'max_confidence'
    | 'min_confidence'
    | 'image_count'
    | 'class_name' = 'avg_confidence';
  let sortOrder: 'asc' | 'desc' = 'desc';

  // ストアの変更を監視して自動リロード
  $: ($imageUpdateStore, fetchStats());

  // ソート済みの統計データ
  $: sortedStats = [...stats].sort((a, b) => {
    let aVal: number | string;
    let bVal: number | string;

    if (sortBy === 'class_name') {
      aVal = a.class_name;
      bVal = b.class_name;
    } else {
      aVal = a[sortBy] ?? -Infinity;
      bVal = b[sortBy] ?? -Infinity;
    }

    if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  async function fetchStats() {
    loading = true;
    error = '';
    try {
      const response = await fetch('/api/classes');
      if (!response.ok) {
        throw new Error('統計情報の取得に失敗しました');
      }
      const data = await response.json();
      stats = data.classes;
    } catch (e) {
      error = e instanceof Error ? e.message : '統計情報の取得に失敗しました';
    } finally {
      loading = false;
    }
  }

  function toggleSortOrder() {
    sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
  }

  onMount(() => {
    fetchStats();
  });
</script>

<div class="class-stats">
  <div class="stats-header">
    <h2>統計</h2>
    <div class="sort-controls">
      <select bind:value={sortBy} class="sort-select">
        <option value="avg_confidence">平均信頼度</option>
        <option value="max_confidence">最大信頼度</option>
        <option value="min_confidence">最小信頼度</option>
        <option value="image_count">件数</option>
        <option value="class_name">クラス名</option>
      </select>
      <button on:click={toggleSortOrder} class="sort-order-btn" title="ソート順を切り替え">
        <i class="fas fa-sort-amount-{sortOrder === 'desc' ? 'down' : 'up'}"></i>
      </button>
    </div>
  </div>

  {#if loading}
    <div class="loading">読み込み中...</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if stats.length === 0}
    <div class="empty">統計情報がありません</div>
  {:else}
    <div class="stats-list">
      {#each sortedStats as stat (stat.class_name)}
        <div class="stat-row">
          <a href={`/classes/${stat.class_name}`} class="class-name">{stat.class_name}</a>
          <div class="confidence-bar">
            <div
              class="bar max-bar"
              style="width: {stat.max_confidence ? stat.max_confidence * 100 : 0}%"
              title="最大: {stat.max_confidence ? (stat.max_confidence * 100).toFixed(2) : 'N/A'}%"
            ></div>
            <div
              class="bar avg-bar"
              style="width: {stat.avg_confidence ? stat.avg_confidence * 100 : 0}%"
              title="平均: {stat.avg_confidence ? (stat.avg_confidence * 100).toFixed(2) : 'N/A'}%"
            ></div>
            <div
              class="bar min-bar"
              style="width: {stat.min_confidence ? stat.min_confidence * 100 : 0}%"
              title="最小: {stat.min_confidence ? (stat.min_confidence * 100).toFixed(2) : 'N/A'}%"
            ></div>
          </div>
          <span class="count">{stat.image_count}</span>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .class-stats {
    width: 100%;
    background: white;
    padding: 1.5rem;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .stats-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
  }

  h2 {
    margin: 0;
    color: #333;
  }

  .sort-controls {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .sort-select {
    padding: 0.5rem 0.75rem;
    border: none;
    border-radius: 4px;
    background: transparent;
    font-size: 0.875rem;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .sort-select:hover {
    background: #f5f5f5;
  }

  .sort-select:focus {
    outline: none;
    background: #f5f5f5;
  }

  .sort-order-btn {
    width: 36px;
    height: 36px;
    border: none;
    background: transparent;
    color: #666;
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .sort-order-btn:hover {
    background: #f5f5f5;
    color: #1976d2;
  }

  .loading,
  .error,
  .empty {
    text-align: center;
    padding: 2rem;
    color: #666;
    background: white;
    border-radius: 8px;
  }

  .error {
    color: #d32f2f;
    background-color: #ffebee;
  }

  .stats-list {
    background: transparent;
    border-radius: 0;
    padding: 0;
    box-shadow: none;
  }

  .stat-row {
    display: grid;
    grid-template-columns: 70px 1fr 24px;
    gap: 1rem;
    align-items: center;
    padding: 0.75rem 0.5rem;
    border-bottom: 1px solid #f0f0f0;
  }

  .stat-row:last-child {
    border-bottom: none;
  }

  .class-name {
    font-weight: 600;
    color: #1976d2;
    text-decoration: none;
    transition: color 0.2s;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .class-name:hover {
    color: #1565c0;
    text-decoration: underline;
  }

  .confidence-bar {
    position: relative;
    height: 24px;
    background: #f0f0f0;
    border-radius: 4px;
    overflow: hidden;
  }

  .bar {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    transition: width 0.3s ease;
  }

  .max-bar {
    background: linear-gradient(90deg, #4caf50 0%, #66bb6a 100%);
    opacity: 0.3;
  }

  .avg-bar {
    background: linear-gradient(90deg, #2196f3 0%, #42a5f5 100%);
    opacity: 0.6;
  }

  .min-bar {
    background: linear-gradient(90deg, #ff9800 0%, #ffa726 100%);
    opacity: 0.9;
  }

  .count {
    text-align: right;
    font-weight: 600;
    color: #666;
    font-size: 0.875rem;
  }

  @media (max-width: 768px) {
    .stat-row {
      grid-template-columns: 60px 1fr 20px;
      gap: 0.5rem;
      padding: 0.5rem;
    }

    .sort-select {
      font-size: 0.75rem;
      padding: 0.375rem 0.5rem;
    }

    .sort-order-btn {
      width: 32px;
      height: 32px;
    }
  }
</style>
