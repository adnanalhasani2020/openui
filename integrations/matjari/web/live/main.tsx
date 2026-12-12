/// <reference types="vite/client" />
import { createRoot, type Root } from "react-dom/client";
import { LiveAssistant } from "../src/LiveAssistant";
import styles from "../src/style.css?inline";

class MatjariChat extends HTMLElement {
  private react?: Root;
  connectedCallback() {
    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    const mount = document.createElement("div");
    shadow.replaceChildren(style, mount);
    this.react = createRoot(mount);
    this.react.render(
      <LiveAssistant
        onProduct={
          this.hasAttribute("native-product")
            ? () =>
                this.dispatchEvent(
                  new Event("matjari-product", { bubbles: true }),
                )
            : undefined
        }
      />,
    );
  }
  disconnectedCallback() {
    this.react?.unmount();
  }
}

if (!customElements.get("matjari-chat"))
  customElements.define("matjari-chat", MatjariChat);
