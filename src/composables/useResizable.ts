import { ref, onMounted, onUnmounted } from "vue";

/**
 * 可拖动分隔栏 composable
 * @param storageKey localStorage 存储键
 * @param defaultWidth 默认宽度(px)
 * @param minWidth 最小宽度
 * @param maxWidth 最大宽度
 */
export function useResizable(
  storageKey: string,
  defaultWidth: number,
  minWidth = 160,
  maxWidth = 480,
) {
  const width = ref(defaultWidth);
  const isDragging = ref(false);

  function loadWidth(): void {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= minWidth && val <= maxWidth) {
          width.value = val;
        }
      }
    } catch { /* ignore */ }
  }

  function saveWidth(): void {
    try {
      localStorage.setItem(storageKey, String(width.value));
    } catch { /* ignore */ }
  }

  function onMouseDown(e: MouseEvent): void {
    e.preventDefault();
    isDragging.value = true;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }

  function onMouseMove(e: MouseEvent): void {
    if (!isDragging.value) return;
    const newWidth = e.clientX;
    // 减去左侧固定栏宽度（72px for LeftRightLayout）
    const adjustedWidth = newWidth - 72;
    if (adjustedWidth >= minWidth && adjustedWidth <= maxWidth) {
      width.value = adjustedWidth;
    }
  }

  function onMouseUp(): void {
    isDragging.value = false;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    saveWidth();
  }

  onMounted(() => {
    loadWidth();
  });

  onUnmounted(() => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  });

  return {
    width,
    isDragging,
    onMouseDown,
  };
}
