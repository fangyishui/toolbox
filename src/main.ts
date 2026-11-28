import { createApp } from "vue";
import { createPinia } from "pinia";
import ElementPlus from "element-plus";
import router from "./router";
import { registerIcons } from "./icons";
import { useAppStore } from "./stores/appStore";
import App from "./App.vue";

// Tailwind + Element Plus 全局样式
import "./assets/styles.css";

const app = createApp(App);

// Pinia 状态管理
const pinia = createPinia();
app.use(pinia);

// Vue Router
app.use(router);

// Element Plus UI 组件库
app.use(ElementPlus);

// Element Plus 图标全局注册（支持字符串名渲染）
registerIcons(app);

// 挂载后立即初始化应用配置
app.mount("#app");

const appStore = useAppStore();
appStore.initStore().then(() => {
  appStore.setupThemeListener();
  appStore.setupWindowSizeListener();
});
