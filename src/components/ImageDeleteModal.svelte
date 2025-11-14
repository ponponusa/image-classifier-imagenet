<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { imageUpdateStore } from '../lib/stores/images';

  export let show = false;
  export let imageId: number = 0;
  export let fileName: string = '';

  const dispatch = createEventDispatcher();

  let deleting = false;
  let error = '';

  onMount(() => {
    // カスタムイベントでモーダルを開く
    const handleOpenModal = (event: Event) => {
      const customEvent = event as CustomEvent<{ imageId: number; fileName: string }>;
      imageId = customEvent.detail.imageId;
      fileName = customEvent.detail.fileName;
      show = true;
    };
    window.addEventListener('open-delete-modal', handleOpenModal);

    return () => {
      window.removeEventListener('open-delete-modal', handleOpenModal);
    };
  });

  async function handleDelete() {
    deleting = true;
    error = '';

    try {
      const response = await fetch(`/api/images/${imageId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('削除に失敗しました');
      }

      // ストアを更新
      imageUpdateStore.notifyDeleted();

      // 削除成功後、トップページにリダイレクト
      window.location.href = '/';
    } catch (e) {
      error = e instanceof Error ? e.message : '削除に失敗しました';
      deleting = false;
    }
  }

  function close() {
    show = false;
    error = '';
    dispatch('close');
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget && !deleting) {
      close();
    }
  }
</script>

{#if show}
  <div class="modal-backdrop" on:click={handleBackdropClick} role="presentation">
    <div class="modal">
      <div class="modal-header">
        <h3>画像を削除</h3>
        <button class="close-btn" on:click={close} disabled={deleting} title="閉じる">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="modal-body">
        {#if error}
          <div class="alert alert-error">{error}</div>
        {/if}

        <p class="warning-text">
          <i class="fas fa-exclamation-triangle"></i>
          以下の画像を削除してもよろしいですか？
        </p>
        <div class="file-info">
          <strong>{fileName}</strong>
        </div>
        <p class="note">この操作は取り消せません。</p>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" on:click={close} disabled={deleting}> キャンセル </button>
        <button class="btn btn-danger" on:click={handleDelete} disabled={deleting}>
          {deleting ? '削除中...' : '削除'}
        </button>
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
    max-width: 450px;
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
    font-size: 1.25rem;
  }

  .close-btn {
    background: none;
    border: none;
    font-size: 1.5rem;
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

  .warning-text {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: #f57c00;
    margin-bottom: 1rem;
    font-weight: 500;
  }

  .warning-text i {
    font-size: 1.25rem;
  }

  .file-info {
    background: #f5f5f5;
    padding: 1rem;
    border-radius: 6px;
    margin-bottom: 1rem;
    word-break: break-all;
  }

  .note {
    font-size: 0.875rem;
    color: #666;
    margin: 0;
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
    font-size: 1rem;
    cursor: pointer;
    transition: all 0.2s;
    font-weight: 500;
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

  .btn-danger {
    background: #d32f2f;
    color: white;
  }

  .btn-danger:hover:not(:disabled) {
    background: #c62828;
  }
</style>
