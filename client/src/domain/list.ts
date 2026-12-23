export interface Item {
  id: string;
  text: string;
  checked: boolean;
  createdAt: number;
}

// Sequence is local ordering only; opId makes future network retries identifiable.
export type PendingOperation = {
  sequence?: number;
  opId: string;
} & (
  | { type: 'add_item'; item: Item }
  | { type: 'set_checked'; itemId: string; checked: boolean }
);
