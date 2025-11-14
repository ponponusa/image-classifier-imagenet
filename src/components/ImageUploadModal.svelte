<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { imageUpdateStore } from '../lib/stores/images';

  export let show = false;

  const dispatch = createEventDispatcher();

  let selectedFile: File | null = null;
  let dragActive = false;
  let uploading = false;
  let analyzing = false;
  let error = '';
  let uploadProgress = 0;
  let selectedAnalyzer: 'mock' | 'mobilenet' = 'mock';
  let analysisResult: {
    id: number;
    predicted_class: string;
    confidence: number;
  } | null = null;

  onMount(() => {
    // カスタムイベントでモーダルを開く
    const handleOpenModal = () => {
      show = true;
    };
    window.addEventListener('open-upload-modal', handleOpenModal);

    return () => {
      window.removeEventListener('open-upload-modal', handleOpenModal);
    };
  });

  function handleFileSelect(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      selectedFile = target.files[0];
      error = '';
      analysisResult = null;
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragActive = false;
    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      selectedFile = event.dataTransfer.files[0];
      error = '';
      analysisResult = null;
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    dragActive = true;
  }

  function handleDragLeave() {
    dragActive = false;
  }

  async function handleSubmit() {
    if (!selectedFile) {
      error = 'ファイルを選択してください';
      return;
    }

    uploading = true;
    analyzing = false;
    error = '';
    uploadProgress = 0;
    analysisResult = null;

    try {
      // アップロード進捗をシミュレート
      const progressInterval = setInterval(() => {
        uploadProgress += 10;
        if (uploadProgress >= 90) {
          clearInterval(progressInterval);
        }
      }, 100);

      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await fetch(`/api/upload?analyzer=${selectedAnalyzer}`, {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      uploadProgress = 100;

      if (!response.ok) {
        throw new Error('アップロードに失敗しました');
      }

      // 分析フェーズに移行
      analyzing = true;
      uploading = false;

      const data = await response.json();

      // 分析結果を取得
      const imageResponse = await fetch(`/api/images/${data.id}`);
      if (!imageResponse.ok) {
        throw new Error('画像情報の取得に失敗しました');
      }

      const imageData = await imageResponse.json();

      // 結果を表示
      analysisResult = {
        id: imageData.id,
        predicted_class: imageData.predicted_class,
        confidence: imageData.confidence,
      };

      // ストアを更新して他のコンポーネントに通知
      imageUpdateStore.notifyAdded();

      analyzing = false;
    } catch (e) {
      error = e instanceof Error ? e.message : 'アップロードに失敗しました';
      uploading = false;
      analyzing = false;
      uploadProgress = 0;
    }
  }

  function close() {
    show = false;
    selectedFile = null;
    error = '';
    uploading = false;
    analyzing = false;
    uploadProgress = 0;
    analysisResult = null;
    dispatch('close');
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget && !uploading && !analyzing) {
      close();
    }
  }
</script>

{#if show}
  <div class="modal-backdrop" on:click={handleBackdropClick} role="presentation">
    <div class="modal">
      <div class="modal-header">
        <h3>画像を登録</h3>
        <button class="close-btn" on:click={close} disabled={uploading || analyzing} title="閉じる">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="modal-body">
        {#if error}
          <div class="alert alert-error">{error}</div>
        {/if}

        {#if analysisResult}
          <!-- 分析結果表示 -->
          <div class="result-container">
            <div class="result-header">
              <i class="fas fa-check-circle"></i>
              <h4>登録完了</h4>
            </div>
            <div class="result-body">
              <div class="result-row">
                <span class="result-label">画像ID</span>
                <span class="result-value">#{analysisResult.id}</span>
              </div>
              <div class="result-row">
                <span class="result-label">予測クラス</span>
                <span class="result-value class-badge">{analysisResult.predicted_class}</span>
              </div>
              <div class="result-row">
                <span class="result-label">信頼度</span>
                <span class="result-value confidence">
                  {(analysisResult.confidence * 100).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
        {:else if uploading || analyzing}
          <!-- プログレス表示 -->
          <div class="progress-container">
            {#if uploading}
              <div class="progress-header">
                <i class="fas fa-cloud-upload-alt spinning"></i>
                <p>アップロード中...</p>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" style="width: {uploadProgress}%"></div>
              </div>
              <p class="progress-text">{uploadProgress}%</p>
            {:else if analyzing}
              <div class="progress-header">
                <i class="fas fa-brain spinning"></i>
                <p>画像を分析中...</p>
              </div>
              <div class="spinner"></div>
            {/if}
          </div>
        {:else}
          <!-- ファイル選択UI -->
          <div
            class="dropzone"
            class:active={dragActive}
            on:drop={handleDrop}
            on:dragover={handleDragOver}
            on:dragleave={handleDragLeave}
            role="button"
            tabindex="0"
          >
            <input type="file" id="file-input" accept="image/*" on:change={handleFileSelect} />
            <label for="file-input">
              <i class="fas fa-cloud-upload-alt"></i>
              <p>ファイルをドラッグ＆ドロップ</p>
              <p class="or">または</p>
              <span class="btn-select">ファイルを選択</span>
            </label>
          </div>

          {#if selectedFile}
            <div class="selected-file">
              <i class="fas fa-file-image"></i>
              <span>{selectedFile.name}</span>
              <span class="file-size">
                ({(selectedFile.size / 1024).toFixed(2)} KB)
              </span>
            </div>
          {/if}

          <!-- モデル選択 -->
          <div class="analyzer-select">
            <label for="analyzer">
              <i class="fas fa-brain"></i>
              分析モデル
            </label>
            <select id="analyzer" bind:value={selectedAnalyzer}>
              <option value="mock">Mock（高速・開発用）</option>
              <option value="mobilenet">MobileNet（高精度・本番用）</option>
            </select>
            <p class="analyzer-description">
              {#if selectedAnalyzer === 'mock'}
                <i class="fas fa-info-circle"></i>
                決定論的なハッシュベース分類器（テスト用）
              {:else}
                <i class="fas fa-info-circle"></i>
                TensorFlow.js MobileNet（ImageNet事前学習済み、1000クラス対応）
              {/if}
            </p>
          </div>
        {/if}
      </div>

      <div class="modal-footer">
        {#if analysisResult}
          <button class="btn btn-primary" on:click={close}> 閉じる </button>
        {:else}
          <button class="btn btn-secondary" on:click={close} disabled={uploading || analyzing}>
            キャンセル
          </button>
          <button
            class="btn btn-primary"
            on:click={handleSubmit}
            disabled={!selectedFile || uploading || analyzing}
          >
            {uploading || analyzing ? '処理中...' : '登録'}
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    padding: 1rem;
  }

  .modal {
    background: white;
    border-radius: 12px;
    width: 100%;
    max-width: 500px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.5rem;
    border-bottom: 1px solid #e0e0e0;
  }

  .modal-header h3 {
    margin: 0;
    color: #333;
    font-size: 1.4em;
  }

  .close-btn {
    background: none;
    border: none;
    font-size: 1.125rem;
    color: #666;
    cursor: pointer;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    transition: all 0.2s;
  }

  .close-btn:hover:not(:disabled) {
    background: #f5f5f5;
    color: #333;
  }

  .close-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .modal-body {
    padding: 1.5rem;
    min-height: 250px;
  }

  .alert {
    padding: 0.75rem 1rem;
    border-radius: 6px;
    margin-bottom: 1rem;
  }

  .alert-error {
    background: #ffebee;
    color: #c62828;
    border: 1px solid #ef9a9a;
  }

  /* プログレス表示 */
  .progress-container {
    text-align: center;
    padding: 2rem 0;
  }

  .progress-header {
    margin-bottom: 1.5rem;
  }

  .progress-header i {
    font-size: 3rem;
    color: #1976d2;
    margin-bottom: 1rem;
  }

  .progress-header p {
    font-size: 1rem;
    color: #666;
    margin: 0;
  }

  .spinning {
    animation: spin 2s linear infinite;
  }

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }

  .progress-bar {
    width: 100%;
    height: 8px;
    background: #e0e0e0;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 0.5rem;
  }

  .progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #1976d2, #42a5f5);
    transition: width 0.3s ease;
  }

  .progress-text {
    font-size: 0.875rem;
    color: #666;
    margin: 0;
  }

  .spinner {
    width: 40px;
    height: 40px;
    border: 4px solid #e0e0e0;
    border-top-color: #1976d2;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 1rem auto;
  }

  /* 分析結果表示 */
  .result-container {
    background: #f9f9f9;
    border-radius: 8px;
    overflow: hidden;
  }

  .result-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 1.5rem;
    text-align: center;
  }

  .result-header i {
    font-size: 3rem;
    margin-bottom: 0.5rem;
  }

  .result-header h4 {
    margin: 0;
    font-size: 1.125rem;
  }

  .result-body {
    padding: 1.5rem;
  }

  .result-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.75rem 0;
    border-bottom: 1px solid #e0e0e0;
  }

  .result-row:last-child {
    border-bottom: none;
  }

  .result-label {
    font-weight: 500;
    color: #666;
  }

  .result-value {
    font-weight: 600;
    color: #333;
  }

  .class-badge {
    padding: 0.25rem 0.75rem;
    background: #1976d2;
    color: white;
    border-radius: 12px;
    font-size: 0.875rem;
  }

  .confidence {
    color: #2e7d32;
    font-size: 1.125rem;
  }

  .dropzone {
    border: 2px dashed #ccc;
    border-radius: 8px;
    padding: 2rem;
    text-align: center;
    transition: all 0.2s;
    cursor: pointer;
  }

  .dropzone:hover,
  .dropzone.active {
    border-color: #1976d2;
    background: #f0f7ff;
  }

  .dropzone input[type='file'] {
    display: none;
  }

  .dropzone label {
    cursor: pointer;
    display: block;
  }

  .dropzone i {
    font-size: 3rem;
    color: #1976d2;
    margin-bottom: 1rem;
  }

  .dropzone p {
    margin: 0.5rem 0;
    color: #666;
  }

  .dropzone .or {
    font-size: 0.875rem;
    color: #999;
  }

  .btn-select {
    display: inline-block;
    padding: 0.5rem 1.5rem;
    background: #1976d2;
    color: white;
    border-radius: 6px;
    margin-top: 1rem;
    transition: background 0.2s;
  }

  .btn-select:hover {
    background: #1565c0;
  }

  .selected-file {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    background: #f5f5f5;
    border-radius: 6px;
    margin-top: 1rem;
  }

  .selected-file i {
    font-size: 1.5rem;
    color: #1976d2;
  }

  .file-size {
    color: #666;
    font-size: 0.875rem;
  }

  .analyzer-select {
    margin-top: 1.5rem;
    padding: 1rem;
    background: #f8f9fa;
    border-radius: 8px;
    border: 1px solid #e0e0e0;
  }

  .analyzer-select label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-weight: 600;
    color: #333;
    margin-bottom: 0.75rem;
    font-size: 0.9rem;
  }

  .analyzer-select label i {
    color: #1976d2;
  }

  .analyzer-select select {
    width: 100%;
    padding: 0.75rem;
    border: 1px solid #d0d0d0;
    border-radius: 6px;
    font-size: 0.9rem;
    background: white;
    cursor: pointer;
    transition: border-color 0.2s;
  }

  .analyzer-select select:focus {
    outline: none;
    border-color: #1976d2;
    box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.1);
  }

  .analyzer-description {
    margin-top: 0.75rem;
    padding: 0.5rem 0.75rem;
    background: white;
    border-left: 3px solid #1976d2;
    border-radius: 4px;
    font-size: 0.8rem;
    color: #555;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .analyzer-description i {
    color: #1976d2;
    font-size: 0.9rem;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 1rem;
    padding: 1.5rem;
    border-top: 1px solid #e0e0e0;
  }

  .btn {
    padding: 0.75rem 1.5rem;
    border: none;
    border-radius: 6px;
    font-size: 0.875rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-secondary {
    background: #f5f5f5;
    color: #333;
  }

  .btn-secondary:hover:not(:disabled) {
    background: #e0e0e0;
  }

  .btn-primary {
    background: #1976d2;
    color: white;
  }

  .btn-primary:hover:not(:disabled) {
    background: #1565c0;
  }
</style>
