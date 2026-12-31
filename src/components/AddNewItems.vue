<script lang="ts" setup>
import { nextTick, reactive, ref } from "vue";
import { X } from "@lucide/vue";
import ItemAvatar from "./ItemAvatar.vue";
import typeOptions from "./selectedTypeOptions";
import type { Item, ItemRef } from "../lib/types";
import { PALETTE } from "../lib/wheel";

const emit = defineEmits<{ (e: "add", item: Item): void; (e: "update", item: ItemRef): void }>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const nameRef = ref<HTMLInputElement | null>(null);
const editing = ref<ItemRef | null>(null);
const nameMissing = ref(false);
const form = reactive({ name: "", nickName: "", img: "", selectedType: null as string | null });

function open(item: ItemRef | null, name = "") {
    editing.value = item;
    nameMissing.value = false;
    form.name = item?.data.name || name;
    form.nickName = item?.data.nickName || "";
    form.img = item?.data.img || "";
    form.selectedType = item?.data.selectedType || null;
    dialogRef.value?.showModal();
    nextTick(() => nameRef.value?.focus());
}

function close() {
    dialogRef.value?.close();
}

function submit() {
    const name = form.name.trim();
    if (!name) {
        nameMissing.value = true;
        nameRef.value?.focus();
        return;
    }
    const data: Item = {
        name,
        nickName: form.nickName.trim() || null,
        img: form.img.trim() || null,
        selectedType: form.selectedType
    };
    if (editing.value) emit("update", { index: editing.value.index, data });
    else emit("add", data);
    close();
}

defineExpose({ open });
</script>

<template>
    <dialog ref="dialogRef" class="dialog" aria-labelledby="dialog-title" @mousedown.self="close">
        <form class="dialog__form" novalidate @submit.prevent="submit">
            <header class="dialog__head">
                <ItemAvatar :name="form.name" :img="form.img.trim()" :color="PALETTE[1]" />
                <h2 id="dialog-title">{{ editing ? "Edit name" : "Add a name" }}</h2>
                <button class="icon-btn" type="button" aria-label="Close" @click="close"><X :size="20" /></button>
            </header>

            <label class="field">
                <span>Name</span>
                <input
                    ref="nameRef"
                    v-model="form.name"
                    class="input"
                    autocomplete="off"
                    :aria-invalid="nameMissing"
                    aria-describedby="name-error"
                    @input="nameMissing = false"
                />
                <small v-if="nameMissing" id="name-error" class="field__error">Enter a name to put on the wheel.</small>
            </label>

            <label class="field">
                <span>Nickname <em>optional</em></span>
                <input v-model="form.nickName" class="input" autocomplete="off" placeholder="The Coder" />
            </label>

            <label class="field">
                <span>Photo link <em>optional</em></span>
                <input v-model="form.img" class="input" type="url" autocomplete="off" placeholder="https://" />
            </label>

            <label class="field">
                <span>Type <em>optional</em></span>
                <select v-model="form.selectedType" class="input">
                    <option v-for="option in typeOptions" :key="option.label" :value="option.value">
                        {{ option.value ? option.label : "None" }}
                    </option>
                </select>
            </label>

            <footer class="dialog__foot">
                <button class="btn btn--quiet" type="button" @click="close">Cancel</button>
                <button class="btn btn--gold" type="submit">{{ editing ? "Save changes" : "Add to wheel" }}</button>
            </footer>
        </form>
    </dialog>
</template>

<style scoped>
.dialog {
    width: min(420px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    margin: auto;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--panel);
    color: var(--ink);
    box-shadow: 0 40px 80px -20px rgba(0, 0, 0, 0.7);
}

.dialog::backdrop {
    background: rgba(6, 10, 36, 0.72);
}

.dialog__form {
    display: grid;
    gap: 16px;
    padding: 20px;
}

.dialog__head {
    display: flex;
    align-items: center;
    gap: 12px;
}

.dialog__head h2 {
    flex: 1;
    margin: 0;
    font-family: var(--font-display);
    font-size: 26px;
    font-weight: 700;
    line-height: 1.1;
}

.field {
    display: grid;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
}

.field em {
    color: var(--muted);
    font-style: normal;
    font-weight: 400;
}

.field__error {
    color: #ff9aa6;
    font-size: 13px;
    font-weight: 500;
}

.dialog__foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
}
</style>
