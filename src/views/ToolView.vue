<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import PlaceholderView from "./PlaceholderView.vue";
import { getTool } from "../tools/registry";

const route = useRoute();

const toolId = computed(() => String(route.params.toolId ?? ""));

// 从工具注册表解析组件，未注册的工具显示占位页
const currentComponent = computed(() => {
  return getTool(toolId.value)?.component ?? PlaceholderView;
});
</script>

<template>
  <component :is="currentComponent" />
</template>
