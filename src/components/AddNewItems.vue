<script lang="ts" setup>
import { NButton, NCard, NConfigProvider, NForm, NFormItem, NInput, NModal, NSelect } from "naive-ui";
import { ref } from "vue";
import SelectionTypeOptions from "./selectedTypeOptions";
import Swal from "sweetalert2";

// naive-ui ships green as its primary; pull it onto the wheel's pink.
const themeOverrides = {
    common: {
        primaryColor: "#f5147f",
        primaryColorHover: "#ff4fa8",
        primaryColorPressed: "#d81070",
        primaryColorSuppl: "#ff4fa8",
        borderRadius: "10px"
    }
};

const isEdit = ref(false);
const itemToUpdate = ref<any>(null);
const emit = defineEmits(["add", "update"]);
const showStoreModal = ref(false);
const formRef = ref();
const size = ref<"small" | "medium" | "large">("medium");
const formValue = ref<{
    name: null | string;
    nickName: null | string;
    img: string | null;
    selectedType: string | null;
}>({
    name: null,
    nickName: null,
    img: null,
    selectedType: null
});

const rules = {
    name: {
        required: true,
        message: "Enter Name",
        trigger: ["input"]
    },
    nickName: {
        required: true,
        message: "Enter NickName",
        trigger: ["input"]
    },
    img: {
        required: false,
        message: "Enter Image URL",
        trigger: ["input"]
    },
    selectedType: {
        required: false,
        message: "please Selected Type",
        trigger: ["change"]
    }
};

function handleValidateClick(e: MouseEvent) {
    e.preventDefault();
    if (formRef.value)
        formRef.value?.validate((errors: any) => {
            if (!errors) {
                const data = {
                    name: formValue.value.name,
                    img: formValue.value.img,
                    nickName: formValue.value.nickName,
                    selectedType: formValue.value.selectedType
                };
                formValue.value.name = null;
                formValue.value.img = null;
                formValue.value.nickName = null;
                formValue.value.selectedType = null;

                showStoreModal.value = false;

                if (isEdit.value) {
                    isEdit.value = false;
                    emit("update", {
                        index: itemToUpdate.value.index,
                        data: data
                    });
                    return;
                }
                emit("add", data);
            } else {
                Swal.fire("Oops! Error", "Please Check fields you might forgot something.", "error");
            }
        });
}

function toggleEdit(item: any) {
    showStoreModal.value = true;
    isEdit.value = !!item;
    itemToUpdate.value = item;
    formValue.value.name = item && item.data && item.data.name ? item.data.name : null;
    formValue.value.img = item && item.data && item.data.img ? item.data.img : null;
    formValue.value.nickName = item && item.data && item.data.nickName ? item.data.nickName : null;
    formValue.value.selectedType = item && item.data && item.data.selectedType ? item.data.selectedType : null;
}

function cancelUpdate() {
    formValue.value.name = null;
    formValue.value.img = null;
    formValue.value.nickName = null;
    formValue.value.selectedType = null;
    isEdit.value = false;
    showStoreModal.value = false;
}

defineExpose({
    toggleEdit
});
</script>

<template>
    <NConfigProvider :theme-overrides="themeOverrides">
        <NModal v-model:show="showStoreModal">
            <NCard style="max-width: 420px" :bordered="false">
                <header class="dialog__head">
                    <span class="dialog__mark">{{ isEdit ? "✎" : "+" }}</span>
                    <div>
                        <h2 class="dialog__title">{{ isEdit ? "Edit name" : "Add a name" }}</h2>
                        <p class="dialog__sub">It goes straight onto the wheel.</p>
                    </div>
                </header>

                <NForm ref="formRef" :model="formValue" :rules="rules" :size="size" label-placement="top">
                    <NFormItem label="Name" path="name">
                        <NInput v-model:value="formValue.name" placeholder="e.g. Jenuel" />
                    </NFormItem>
                    <NFormItem label="Nickname" path="nickName">
                        <NInput v-model:value="formValue.nickName" placeholder="e.g. The Coder" />
                    </NFormItem>
                    <NFormItem label="Image URL" path="img">
                        <NInput v-model:value="formValue.img" placeholder="Optional — https://…" />
                    </NFormItem>
                    <NFormItem label="Type" path="selectedType">
                        <NSelect v-model:value="formValue.selectedType" :options="SelectionTypeOptions as any" />
                    </NFormItem>
                    <div class="dialog__actions">
                        <NButton v-if="isEdit" quaternary @click="cancelUpdate">Cancel</NButton>
                        <NButton color="#f5147f" @click="handleValidateClick">
                            {{ isEdit ? "Save changes" : "Add to wheel" }}
                        </NButton>
                    </div>
                </NForm>
            </NCard>
        </NModal>
    </NConfigProvider>
</template>

<style scoped>
.dialog__head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
}

.dialog__mark {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    flex: none;
    border-radius: 14px;
    background: linear-gradient(160deg, #ff4fa8, #f5147f);
    color: #fff;
    font-size: 18px;
    font-weight: 700;
    box-shadow: 0 10px 22px -8px rgba(245, 20, 127, 0.7);
}

.dialog__title {
    margin: 0;
    font-size: 19px;
    font-weight: 700;
    color: #2b2430;
}

.dialog__sub {
    margin: 2px 0 0;
    font-size: 12px;
    color: #b3a3ae;
}

.dialog__actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 6px;
}
</style>
