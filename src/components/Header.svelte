<script lang="ts">
  export let showBackButton: boolean = false;

  // 開発環境かどうかを判定
  const isDev = import.meta.env.DEV || import.meta.env.MODE === 'development';

  function handleReload() {
    window.location.reload();
  }

  function handleUpload() {
    const event = new CustomEvent('open-upload-modal');
    window.dispatchEvent(event);
  }

  function handleBack() {
    window.location.href = '/';
  }
</script>

<nav class="header">
  <div class="header-container">
    <div class="header-left">
      {#if showBackButton}
        <button class="back-btn" on:click={handleBack} title="ホームに戻る">
          <i class="fas fa-arrow-left"></i>
        </button>
      {/if}
      <a href="/" class="logo-link">
        <img src="/images/logo.png" alt="Logo" class="logo" />
        <span class="title">Assignment</span>
        {#if isDev}
          <span class="dev-badge">DEV</span>
        {/if}
      </a>
    </div>
    <div class="header-right">
      <button class="upload-btn" on:click={handleUpload} title="画像をアップロード">
        <i class="fas fa-plus"></i>
      </button>
      <button class="reload-btn" on:click={handleReload} title="ページを再読み込み">
        <i class="fas fa-sync-alt"></i>
      </button>
    </div>
  </div>
</nav>

<style>
  .header {
    position: sticky;
    top: 0;
    left: 0;
    width: 100%;
    height: 60px;
    background: white;
    border-bottom: 1px solid #e0e0e0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    z-index: 1000;
  }

  .header-container {
    max-width: 1400px;
    height: 100%;
    margin: 0 auto;
    padding: 0 1.5rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .back-btn {
    width: 40px;
    height: 40px;
    border: none;
    background: transparent;
    color: #666;
    font-size: 1.125rem;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .back-btn:hover {
    background: #f5f5f5;
    color: #1976d2;
  }

  .logo-link {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    text-decoration: none;
    transition: opacity 0.2s;
  }

  .logo-link:hover {
    opacity: 0.8;
  }

  .logo {
    height: 25px;
    width: auto;
  }

  .title {
    font-size: 1.25rem;
    font-weight: 600;
    color: #333;
  }

  .dev-badge {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
    color: white;
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.5px;
    border-radius: 4px;
    margin-left: 0.5rem;
    box-shadow: 0 2px 4px rgba(238, 90, 111, 0.3);
    animation: pulse 2s ease-in-out infinite;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.9;
      transform: scale(1.05);
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .upload-btn,
  .reload-btn {
    width: 40px;
    height: 40px;
    border: none;
    background: transparent;
    color: #666;
    font-size: 1.125rem;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .reload-btn:hover {
    background: #f5f5f5;
    color: #1976d2;
  }

  .reload-btn:active {
    transform: rotate(180deg);
  }

  .upload-btn:active {
    transform: scale(0.9);
  }

  @media (max-width: 768px) {
    .header-container {
      padding: 0 1rem;
    }

    .logo {
      height: 32px;
    }

    .title {
      font-size: 1.125rem;
    }

    .upload-btn,
    .reload-btn {
      width: 36px;
      height: 36px;
      font-size: 1rem;
    }
  }
</style>
