import { Component, onWillStart, proxy } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { View } from "@web/views/view";

export class ProductConversation extends Component {
    static template = "matjari_assistant.ProductConversation";
    static components = { View };

    setup() {
        this.state = proxy({ editing: false, saved: "", generation: 0 });
        onWillStart(() => import("/matjari_assistant/static/dist/assistant.js"));
    }

    openProduct() {
        this.state.saved = "";
        this.state.editing = true;
    }

    closeProduct() {
        this.state.editing = false;
    }

    onSaved(record) {
        if (record.resId) {
            this.state.editing = false;
            this.state.saved = record.data.display_name || record.data.name || String(record.resId);
        }
    }

    startAnother() {
        this.state.editing = true;
        this.state.generation++;
        this.state.saved = "";
    }
}
registry.category("actions").add("matjari_assistant.product", ProductConversation);
