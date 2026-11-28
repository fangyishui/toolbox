import { createRouter, createWebHashHistory } from "vue-router";
import ToolView from "../views/ToolView.vue";

const routes = [
  {
    path: "/",
    redirect: "/tool/json-format",
  },
  {
    path: "/tool/:toolId",
    name: "tool",
    component: ToolView,
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
