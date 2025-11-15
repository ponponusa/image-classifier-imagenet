<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { imageUpdateStore } from '../lib/stores/images';

  export let show = false;

  const dispatch = createEventDispatcher();

  type Mode = 'assignment' | 'extended';
  let mode: Mode = 'assignment';
  let selectedFile: File | null = null;
  let dragActive = false;
  let uploading = false;
  let analyzing = false;
  let error = '';
  let uploadProgress = 0;
  let selectedAnalyzer:
    | 'mock'
    | 'mobilenet'
    | 'mobilenet-v2'
    | 'inception-v3'
    | 'squeezenet-onnx'
    | 'mobilenet-v2-onnx'
    | 'resnet50-onnx' = 'mobilenet';
  let analyzers: any[] = [];
  let analysisResult: {
    id: number;
    predicted_class: string;
    confidence: number;
    analyzer?: {
      type: string;
      runtime: string;
      model: string;
    };
    performance?: {
      processingTime: string;
      memoryUsage: string | null;
    };
  } | null = null;

  onMount(() => {
    // アナライザー一覧を取得
    fetch('/api/analyzers')
      .then((response) => {
        if (response.ok) {
          return response.json();
        }
        throw new Error('Failed to load analyzers');
      })
      .then((data) => {
        analyzers = data.analyzers;
      })
      .catch((e) => {
        console.error('Failed to load analyzers:', e);
      });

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
    if (!selectedFile && mode === 'extended') {
      error = 'ファイルを選択してください';
      return;
    }

    uploading = true;
    analyzing = false;
    error = '';
    uploadProgress = 0;
    analysisResult = null;

    try {
      if (mode === 'assignment') {
        // 課題モード: /api/assignment/upload を直接使用
        const assignmentFormData = new FormData();
        // image_pathを設定（空でも可）
        assignmentFormData.append('image_path', selectedFile ? selectedFile.name : '');

        analyzing = true;

        const assignmentResponse = await fetch('/api/assignment/upload', {
          method: 'POST',
          body: assignmentFormData,
        });

        if (!assignmentResponse.ok) {
          throw new Error('画像分析に失敗しました');
        }

        const assignmentData = await assignmentResponse.json();

        if (!assignmentData.success) {
          throw new Error(assignmentData.message);
        }

        // Assignment結果を表示形式に変換
        analysisResult = {
          id: 0, // mockなのでID不要
          predicted_class: `class_${assignmentData.estimated_data.class}`,
          confidence: assignmentData.estimated_data.confidence,
        };
      } else {
        // 拡張モード: 既存のフロー
        // アップロード進捗をシミュレート
        const progressInterval = setInterval(() => {
          uploadProgress += 10;
          if (uploadProgress >= 90) {
            clearInterval(progressInterval);
          }
        }, 100);

        const formData = new FormData();
        formData.append('image', selectedFile!);

        // Extended API: analyzerパラメータ付き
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

        // Extended API: 画像情報を取得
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
          analyzer: data.analyzer,
          performance: data.performance,
        };
      }

      // ストアを更新して他のコンポーネントに通知（モード情報付き）
      imageUpdateStore.notifyAdded(mode);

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
    // モード情報をクリア
    imageUpdateStore.clearMode();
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

      <!-- モード選択タブ -->
      <div class="mode-tabs">
        <button
          class="tab"
          class:active={mode === 'assignment'}
          on:click={() => (mode = 'assignment')}
          disabled={uploading || analyzing}
        >
          <i class="fas fa-clipboard-check"></i>
          課題モード
        </button>
        <button
          class="tab"
          class:active={mode === 'extended'}
          on:click={() => (mode = 'extended')}
          disabled={uploading || analyzing}
        >
          <i class="fas fa-sliders-h"></i>
          拡張モード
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
              {#if analysisResult.analyzer}
                <div class="result-row">
                  <span class="result-label">モデル</span>
                  <span class="result-value">
                    <span
                      class="runtime-badge"
                      class:onnx={analysisResult.analyzer.runtime === 'onnx'}
                    >
                      {analysisResult.analyzer.runtime === 'onnx' ? 'ONNX' : 'TensorFlow'}
                    </span>
                    {analysisResult.analyzer.model}
                  </span>
                </div>
              {/if}
              {#if analysisResult.performance}
                <div class="result-row">
                  <span class="result-label">処理時間</span>
                  <span class="result-value">{analysisResult.performance.processingTime}</span>
                </div>
                {#if analysisResult.performance.memoryUsage}
                  <div class="result-row">
                    <span class="result-label">メモリ使用量</span>
                    <span class="result-value">{analysisResult.performance.memoryUsage}</span>
                  </div>
                {/if}
              {/if}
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

          <!-- モード説明 -->
          {#if mode === 'assignment'}
            <div class="mode-description">
              <i class="fas fa-info-circle"></i>
              <p>課題モードでは、MobileNetモデルを使用して画像を分析します。</p>
            </div>
          {/if}

          <!-- モデル選択（拡張モードのみ） -->
          {#if mode === 'extended'}
            <div class="analyzer-select">
              <label for="analyzer">
                <i class="fas fa-brain"></i>
                分析モデル
              </label>
              <select id="analyzer" bind:value={selectedAnalyzer}>
                {#if analyzers.length > 0}
                  <optgroup label="TensorFlow">
                    {#each analyzers.filter((a) => a.runtime === 'tensorflow') as analyzer}
                      <option value={analyzer.type}>
                        {analyzer.name} - {analyzer.performance === 'fast'
                          ? '⚡高速'
                          : analyzer.performance === 'medium'
                            ? '⚖️中速'
                            : '🐢低速'} / {analyzer.accuracy === 'high'
                          ? '🎯高精度'
                          : analyzer.accuracy === 'medium'
                            ? '🎯中精度'
                            : '🎯低精度'}
                      </option>
                    {/each}
                  </optgroup>
                  <optgroup label="ONNX Runtime">
                    {#each analyzers.filter((a) => a.runtime === 'onnx') as analyzer}
                      <option value={analyzer.type}>
                        {analyzer.name} - {analyzer.performance === 'fast'
                          ? '⚡高速'
                          : analyzer.performance === 'medium'
                            ? '⚖️中速'
                            : '🐢低速'} / {analyzer.accuracy === 'high'
                          ? '🎯高精度'
                          : analyzer.accuracy === 'medium'
                            ? '🎯中精度'
                            : '🎯低精度'}
                      </option>
                    {/each}
                  </optgroup>
                {:else}
                  <option value="mobilenet">MobileNet V3（読み込み中...）</option>
                {/if}
              </select>
              {#if analyzers.length > 0}
                {@const currentAnalyzer = analyzers.find((a) => a.type === selectedAnalyzer)}
                {#if currentAnalyzer}
                  <p class="analyzer-description">
                    <i class="fas fa-info-circle"></i>
                    <strong
                      >{currentAnalyzer.runtime === 'tensorflow' ? 'TensorFlow' : 'ONNX'}:</strong
                    >
                    {currentAnalyzer.description}
                  </p>
                {/if}
              {/if}
            </div>
          {/if}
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
            disabled={(mode === 'extended' && !selectedFile) || uploading || analyzing}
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

  /* モード選択タブ */
  .mode-tabs {
    display: flex;
    border-bottom: 1px solid #e0e0e0;
    background: #f5f5f5;
  }

  .mode-tabs .tab {
    flex: 1;
    padding: 1rem;
    border: none;
    background: transparent;
    color: #666;
    font-size: 0.95rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border-bottom: 3px solid transparent;
  }

  .mode-tabs .tab:hover:not(:disabled):not(.active) {
    background: #eeeeee;
    color: #333;
  }

  .mode-tabs .tab.active {
    background: white;
    color: #1976d2;
    border-bottom-color: #1976d2;
  }

  .mode-tabs .tab:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .mode-tabs .tab i {
    font-size: 1rem;
  }

  /* モード説明 */
  .mode-description {
    background: #e3f2fd;
    border: 1px solid #90caf9;
    border-radius: 6px;
    padding: 0.75rem 1rem;
    margin: 1rem 0;
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
  }

  .mode-description i {
    color: #1976d2;
    font-size: 1rem;
    margin-top: 0.125rem;
  }

  .mode-description p {
    margin: 0;
    color: #01579b;
    font-size: 0.9rem;
    line-height: 1.5;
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

  .runtime-badge {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    background: #1976d2;
    color: white;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    margin-right: 0.5rem;
  }

  .runtime-badge.onnx {
    background: #4caf50;
  }

  .analyzer-select optgroup {
    font-weight: 600;
    color: #333;
  }

  .analyzer-select option {
    padding: 0.5rem;
    font-size: 0.875rem;
  }
</style>
