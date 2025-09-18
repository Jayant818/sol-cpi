import * as borsh from "borsh";

export class CounterState {
  count: number;

  constructor(fields: { count: number }) {
    this.count = fields.count;
  }
}

export const Schema: borsh.Schema = new Map([
  [
    CounterState,
    {
      kind: "struct",
      fields: [["count", "u8"]],
    },
  ],
]);
