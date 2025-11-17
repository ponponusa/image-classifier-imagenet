<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { imageUpdateStore } from '../lib/stores/images';
  import { analyzeImageOnClient, type ClientAnalyzerType } from '../lib/client-analyzer';

  export let show = false;

  const dispatch = createEventDispatcher();

  type Mode = 'assignment' | 'extended';
  type ExecutionMode = 'client' | 'server';

  let mode: Mode = 'assignment';
  let executionMode: ExecutionMode = 'client'; // デフォルトはクライアント実行
  let selectedFile: File | null = null;
  let previewUrl: string | null = null; // 画像プレビューURL
  let dragActive = false;
  let uploading = false;
  let analyzing = false;
  let error = '';
  let uploadProgress = 0;
  let analysisStage = '';
  let selectedAnalyzer:
    | 'mock'
    | 'mobilenet'
    | 'mobilenet-v2'
    | 'inception-v3'
    | 'squeezenet-onnx'
    | 'mobilenet-v2-onnx'
    | 'resnet50-onnx' = 'squeezenet-onnx'; // クライアント対応モデルをデフォルトに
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

  // クライアント対応アナライザー
  const clientAnalyzerTypes: ClientAnalyzerType[] = [
    'squeezenet-onnx',
    'mobilenet-v2-onnx',
    'resnet50-onnx',
  ];

  // 実行環境に応じてアナライザーをフィルタ
  $: filteredAnalyzers =
    mode === 'extended'
      ? executionMode === 'client'
        ? analyzers.filter((a) => clientAnalyzerTypes.includes(a.type))
        : analyzers
      : [];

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
      setSelectedFile(target.files[0]);
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragActive = false;
    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      setSelectedFile(event.dataTransfer.files[0]);
    }
  }

  function setSelectedFile(file: File) {
    // 既存のプレビューURLを解放
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    selectedFile = file;
    previewUrl = URL.createObjectURL(file);
    error = '';
    analysisResult = null;
  }

  function clearSelectedFile() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    selectedFile = null;
    previewUrl = null;
    // ファイル入力をリセット
    const fileInput = document.getElementById('file-input') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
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
    analysisStage = '';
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
      } else if (executionMode === 'client') {
        // クライアント実行モード
        if (!selectedFile) {
          throw new Error('ファイルを選択してください');
        }

        // クライアント対応アナライザーかチェック
        if (!clientAnalyzerTypes.includes(selectedAnalyzer as ClientAnalyzerType)) {
          throw new Error('選択されたモデルはクライアント実行に対応していません');
        }

        uploading = false;
        analyzing = true;

        // クライアント側で分析実行
        const result = await analyzeImageOnClient(
          selectedFile,
          selectedAnalyzer as ClientAnalyzerType,
          (progress) => {
            uploadProgress = progress.progress;
            analysisStage = progress.message;
          }
        );

        // サーバーにアップロード（分析結果付き）
        analysisStage = '結果を保存しています...';
        const formData = new FormData();
        formData.append('image', selectedFile);
        formData.append('predicted_class', result.predictedClass);
        formData.append('confidence', result.confidence.toString());

        const uploadResponse = await fetch(`/api/upload?client=true&analyzer=${selectedAnalyzer}`, {
          method: 'POST',
          body: formData,
        });

        if (!uploadResponse.ok) {
          throw new Error('結果の保存に失敗しました');
        }

        const data = await uploadResponse.json();

        // 結果を表示（サーバーから返されたモデル情報を使用）
        analysisResult = {
          id: data.id,
          predicted_class: result.predictedClass,
          confidence: result.confidence,
          analyzer: data.analyzer,
          performance: {
            processingTime: `${result.processingTime.toFixed(0)}ms`,
            memoryUsage: null, // クライアント実行ではサーバーメモリ使用なし
          },
        };
      } else {
        // サーバー実行モード（既存のフロー）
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
      analysisStage = '';
    }
  }

  function close() {
    show = false;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    selectedFile = null;
    previewUrl = null;
    error = '';
    uploading = false;
    analyzing = false;
    uploadProgress = 0;
    analysisStage = '';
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

      <div class="modal-body" class:two-column={mode === 'extended'}>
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
                      class:onnx={analysisResult.analyzer.runtime === 'onnx' ||
                        analysisResult.analyzer.runtime === 'onnx-web'}
                    >
                      {analysisResult.analyzer.runtime === 'onnx'
                        ? 'ONNX Runtime'
                        : analysisResult.analyzer.runtime === 'onnx-web'
                          ? 'ONNX Runtime Web'
                          : 'TensorFlow'}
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
                <p>{analysisStage || '画像を分析中...'}</p>
              </div>
              {#if executionMode === 'client' && uploadProgress > 0}
                <div class="progress-bar">
                  <div class="progress-fill" style="width: {uploadProgress}%"></div>
                </div>
                <p class="progress-text">{uploadProgress}%</p>
              {:else}
                <div class="spinner"></div>
              {/if}
            {/if}
          </div>
        {:else}
          <!-- ファイル選択UI -->
          <div
            class="dropzone"
            class:active={dragActive}
            class:has-preview={!!previewUrl}
            on:drop={handleDrop}
            on:dragover={handleDragOver}
            on:dragleave={handleDragLeave}
            role="button"
            tabindex="0"
          >
            {#if previewUrl}
              <!-- プレビュー表示 -->
              <div class="preview-container">
                <img src={previewUrl} alt="プレビュー" class="preview-image" />
                <button
                  type="button"
                  class="preview-close"
                  on:click|stopPropagation={clearSelectedFile}
                  title="画像を削除"
                >
                  <i class="fas fa-times"></i>
                </button>
                <div class="preview-info">
                  <i class="fas fa-file-image"></i>
                  <span class="preview-filename">{selectedFile?.name}</span>
                  <span class="preview-size">
                    ({selectedFile ? (selectedFile.size / 1024).toFixed(2) : 0} KB)
                  </span>
                </div>
              </div>
            {:else}
              <!-- ドラッグ＆ドロップエリア -->
              <input type="file" id="file-input" accept="image/*" on:change={handleFileSelect} />
              <label for="file-input">
                <i class="fas fa-cloud-upload-alt"></i>
                <p>ファイルをドラッグ＆ドロップ</p>
                <p class="or">または</p>
                <span class="btn-select">ファイルを選択</span>
              </label>
            {/if}
          </div>

          <!-- モード説明 -->
          {#if mode === 'assignment'}
            <div class="mode-description">
              <i class="fas fa-info-circle"></i>
              <p>課題モードでは、MobileNetモデルを使用して画像を分析します。</p>
            </div>
          {/if}

          <!-- 実行モード選択（拡張モードのみ） -->
          {#if mode === 'extended'}
            <div class="execution-mode-toggle">
              <div class="toggle-label">
                <i class="fas fa-server"></i>
                実行環境
              </div>
              <div class="toggle-buttons">
                <button
                  type="button"
                  class="toggle-btn"
                  class:active={executionMode === 'client'}
                  on:click={() => (executionMode = 'client')}
                >
                  <i class="fas fa-laptop"></i>
                  クライアント
                  <span class="toggle-hint">（ブラウザ）</span>
                </button>
                <button
                  type="button"
                  class="toggle-btn"
                  class:active={executionMode === 'server'}
                  on:click={() => (executionMode = 'server')}
                >
                  <i class="fas fa-cloud"></i>
                  サーバー
                  <span class="toggle-hint">（Render）</span>
                </button>
              </div>
              <p class="execution-mode-description">
                {#if executionMode === 'client'}
                  <i class="fas fa-info-circle"></i>
                  ブラウザでモデルを実行します。サーバーのメモリを消費せず、初回はモデルのダウンロードに時間がかかります。
                {:else}
                  <i class="fas fa-info-circle"></i>
                  サーバーでモデルを実行します。安定した速度ですが、サーバーメモリを消費します。
                {/if}
              </p>
            </div>
          {/if}

          <!-- モデル選択（拡張モードのみ） -->
          {#if mode === 'extended'}
            <div class="analyzer-select">
              <label for="analyzer">
                <i class="fas fa-brain"></i>
                分析モデル
              </label>
              <select id="analyzer" bind:value={selectedAnalyzer} disabled={analyzers.length === 0}>
                {#if filteredAnalyzers.length > 0}
                  {#if executionMode === 'client'}
                    <!-- クライアント対応モデルのみ表示 -->
                    <optgroup label="ONNX Runtime Web（クライアント実行）">
                      {#each filteredAnalyzers as analyzer (analyzer.type)}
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
                    <!-- サーバー実行: 全モデル表示 -->
                    <optgroup label="TensorFlow（サーバー実行）">
                      {#each filteredAnalyzers.filter((a) => a.runtime === 'tensorflow') as analyzer (analyzer.type)}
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
                    <optgroup label="ONNX Runtime（サーバー実行）">
                      {#each filteredAnalyzers.filter((a) => a.runtime === 'onnx') as analyzer (analyzer.type)}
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
                  {/if}
                {:else}
                  <option value="squeezenet-onnx">読み込み中...</option>
                {/if}
              </select>
              {#if filteredAnalyzers.length > 0}
                {@const currentAnalyzer = filteredAnalyzers.find(
                  (a) => a.type === selectedAnalyzer
                )}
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
    max-width: 900px; /* スマホ以外では横長に */
    max-height: 90vh;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  /* スマホでは縦長レイアウト */
  @media (max-width: 768px) {
    .modal {
      max-width: 500px;
    }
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
    flex: 1;
    overflow-y: auto;
    display: grid;
    column-gap: 1.5rem;
    row-gap: 0;
    /* デフォルトは1列（課題モード用） */
    grid-template-columns: 1fr;
    justify-items: center;
  }

  /* 課題モード時のコンテンツ幅制限 */
  .modal-body:not(.two-column) > * {
    max-width: 600px;
    width: 100%;
  }

  /* タブレット以上で拡張モード時は2列レイアウト */
  @media (min-width: 769px) {
    .modal-body.two-column {
      grid-template-columns: 1fr 1fr;
      grid-template-rows: auto auto;
      align-items: start;
      justify-items: stretch;
    }

    .modal-body.two-column > * {
      max-width: none;
      width: auto;
    }

    /* ドロップゾーンは左側の2行分を占有 */
    .modal-body.two-column .dropzone {
      grid-column: 1;
      grid-row: span 2;
    }

    /* モード説明は左側 */
    .modal-body.two-column .mode-description {
      grid-column: 1;
      grid-row: auto;
    }

    /* 実行モード選択は右側1行目 */
    .modal-body.two-column .execution-mode-toggle {
      grid-column: 2;
      grid-row: 1;
    }

    /* モデル選択は右側2行目 */
    .modal-body.two-column .analyzer-select {
      grid-column: 2;
      grid-row: 2;
    }

    /* プログレス表示と結果表示は全幅 */
    .modal-body.two-column .progress-container,
    .modal-body.two-column .result-container {
      grid-column: span 2;
      grid-row: auto;
    }

    /* エラー表示も全幅 */
    .modal-body.two-column .alert {
      grid-column: span 2;
      grid-row: auto;
    }
  }

  /* スマホでは縦並びレイアウト */
  @media (max-width: 768px) {
    .modal-body {
      grid-template-columns: 1fr;
      row-gap: 1rem;
    }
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
    border: 2px dashed #d0d0d0;
    border-radius: 8px;
    padding: 2rem;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
    background: #fafafa;
    width: 100%;
    min-height: 350px;
    max-height: 450px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    overflow: hidden;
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

  /* プレビューコンテナ */
  .dropzone.has-preview {
    padding: 0;
    border-style: solid;
    border-color: #1976d2;
  }

  .preview-container {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 350px;
    max-height: 450px;
  }

  .preview-image {
    width: 100%;
    height: 100%;
    max-height: 300px;
    object-fit: contain;
    display: block;
    border-radius: 6px 6px 0 0;
    flex: 1;
  }

  .preview-close {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    z-index: 10;
  }

  .preview-close:hover {
    background: rgba(0, 0, 0, 0.9);
    transform: scale(1.1);
  }

  .preview-close i {
    font-size: 1rem;
    color: white;
    margin: 0;
  }

  .preview-info {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    background: #f5f5f5;
    border-radius: 0 0 6px 6px;
    font-size: 0.875rem;
  }

  .preview-info i {
    color: #1976d2;
    font-size: 1rem;
    margin: 0;
  }

  .preview-filename {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: #333;
  }

  .preview-size {
    color: #666;
    flex-shrink: 0;
  }

  /* 使われなくなったスタイルを削除 */
  /* .selected-file は使用していないので削除 */

  .analyzer-select {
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

  /* 実行モードトグル */
  .execution-mode-toggle {
    margin-bottom: 0;
  }

  .toggle-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    font-weight: 600;
    color: #333;
    font-size: 0.9rem;
  }

  .toggle-label i {
    color: #1976d2;
  }

  .toggle-buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  .toggle-btn {
    padding: 1rem;
    border: 2px solid #d0d0d0;
    border-radius: 8px;
    background: white;
    color: #666;
    font-size: 0.9rem;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
  }

  .toggle-btn i {
    font-size: 1.5rem;
    margin-bottom: 0.25rem;
  }

  .toggle-btn.active {
    border-color: #1976d2;
    background: #e3f2fd;
    color: #1976d2;
    font-weight: 600;
  }

  .toggle-btn:hover:not(.active) {
    border-color: #1976d2;
    background: #f5f5f5;
  }

  .toggle-hint {
    font-size: 0.75rem;
    color: #999;
    font-weight: normal;
  }

  .toggle-btn.active .toggle-hint {
    color: #1976d2;
  }

  .execution-mode-description {
    margin-top: 0.75rem;
    padding: 0.75rem;
    background: #f5f5f5;
    border-left: 3px solid #1976d2;
    border-radius: 4px;
    font-size: 0.8rem;
    color: #555;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    line-height: 1.5;
  }

  .execution-mode-description i {
    color: #1976d2;
    margin-top: 0.2rem;
  }
</style>
