export interface Item {
    name: string;
    nickName: string | null;
    img: string | null;
    selectedType: string | null;
}

/** An item together with its position in whichever list it came from. */
export interface ItemRef {
    index: number;
    data: Item;
}

export type ListKey = "wheel" | "selected" | "done";
