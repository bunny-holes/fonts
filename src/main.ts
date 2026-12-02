import { mount } from "svelte";
import App from "./App.svelte";
import "./style.css";

if (!("commandForElement" in HTMLButtonElement.prototype)) {
  void import("invokers-polyfill");
}

if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  void import("@oddbird/popover-polyfill");
}

if (!Object.hasOwn(HTMLElement.prototype, "focusGroup")) {
  void import("@microsoft/focusgroup-polyfill").then(({ polyfillBodyAndObserve }) =>
    polyfillBodyAndObserve(),
  );
}

const target = document.getElementById("app");

if (!target) {
  throw new Error("Missing app element");
}

target.replaceChildren();
mount(App, { target });
