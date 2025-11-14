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

  // ストアの変更を監視して自動リロード
  $: ($imageUpdateStore, fetchStats());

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

  onMount(() => {
    fetchStats();
  });
</script>

<div class="class-stats">
  <h2>クラス別統計</h2>

  {#if loading}
    <div class="loading">読み込み中...</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if stats.length === 0}
    <div class="empty">統計情報がありません</div>
  {:else}
    <div class="stats-grid">
      {#each stats as stat (stat.class_name)}
        <div class="stat-card">
          <div class="stat-header">
            <h3>{stat.class_name}</h3>
            <span class="count">{stat.image_count} 件</span>
          </div>
          <div class="stat-body">
            <div class="stat-item">
              <span class="label">平均信頼度</span>
              <span class="value">
                {stat.avg_confidence ? `${(stat.avg_confidence * 100).toFixed(2)}%` : 'N/A'}
              </span>
            </div>
            <div class="stat-item">
              <span class="label">最小</span>
              <span class="value">
                {stat.min_confidence ? `${(stat.min_confidence * 100).toFixed(2)}%` : 'N/A'}
              </span>
            </div>
            <div class="stat-item">
              <span class="label">最大</span>
              <span class="value">
                {stat.max_confidence ? `${(stat.max_confidence * 100).toFixed(2)}%` : 'N/A'}
              </span>
            </div>
          </div>
          <div class="stat-footer">
            <a href={`/classes/${stat.class_name}`} class="view-link"> 画像を見る → </a>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .class-stats {
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
  }

  h2 {
    margin-bottom: 1.5rem;
    color: #333;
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

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1.5rem;
  }

  .stat-card {
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    transition:
      transform 0.2s,
      box-shadow 0.2s;
  }

  .stat-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  }

  .stat-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 1.25rem;
    background-color: #f5f5f5;
    border-bottom: 1px solid #e0e0e0;
  }

  h3 {
    margin: 0;
    font-size: 1.125rem;
    color: #333;
  }

  .count {
    background-color: #1976d2;
    color: white;
    padding: 0.25rem 0.75rem;
    border-radius: 12px;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .stat-body {
    padding: 1.25rem;
  }

  .stat-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0;
  }

  .stat-item:not(:last-child) {
    border-bottom: 1px solid #f0f0f0;
  }

  .label {
    color: #666;
    font-size: 0.875rem;
  }

  .value {
    font-weight: 600;
    color: #2e7d32;
  }

  .stat-footer {
    padding: 0.75rem 1.25rem;
    background-color: #fafafa;
    border-top: 1px solid #e0e0e0;
  }

  .view-link {
    color: #1976d2;
    text-decoration: none;
    font-size: 0.875rem;
    font-weight: 500;
    transition: color 0.2s;
  }

  .view-link:hover {
    color: #1565c0;
  }
</style>
