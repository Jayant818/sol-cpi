import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import * as borsh from "borsh";
import { beforeEach, describe, expect, test } from "bun:test";
import { LiteSVM } from "litesvm";

class Counter {
  count: number;
  constructor(fields: { count: number }) {
    this.count = fields.count;
  }
}

// @ts-ignore
const schema = new Map([
  [
    Counter,
    {
      kind: "struct", //data type,
      fields: [["count", "u8"]],
    },
  ],
]);

describe("Counter Program CPI test", async () => {
  let svm: LiteSVM;
  let userAccount: Keypair;
  let dataAccount: Keypair;
  let CpiProgramId: PublicKey;
  let CounterProgramId: PublicKey;
  const LAMPORTS_PER_SOL = 1_000_000_000n;

  const cpiProgramPath = "program_cpi.so";
  const doubleProgramPath = "double_program.so";
  beforeEach(() => {
    svm = new LiteSVM();

    userAccount = Keypair.generate();
    dataAccount = Keypair.generate();

    CpiProgramId = PublicKey.unique();
    CounterProgramId = PublicKey.unique();

    svm.addProgramFromFile(CpiProgramId, cpiProgramPath);
    svm.addProgramFromFile(CounterProgramId, doubleProgramPath);

    svm.airdrop(userAccount.publicKey, LAMPORTS_PER_SOL);

    let ix = SystemProgram.createAccount({
      fromPubkey: userAccount.publicKey,
      lamports: Number(svm.minimumBalanceForRentExemption(4n)),
      newAccountPubkey: dataAccount.publicKey,
      programId: CounterProgramId,
      space: 1,
    });

    const tx = new Transaction().add(ix);
    tx.feePayer = userAccount.publicKey;
    tx.recentBlockhash = svm.latestBlockhash();
    tx.sign(userAccount, dataAccount);
    svm.sendTransaction(tx);
  });

  test("CPI call to double the counter variable", async () => {
    // STEPS
    // 1) create Ix to call the cpi program with 2 accounts

    const ix = new TransactionInstruction({
      keys: [
        {
          isSigner: true,
          isWritable: true,
          pubkey: dataAccount.publicKey,
        },
        {
          isSigner: false,
          isWritable: true,
          pubkey: CounterProgramId,
        },
      ],
      programId: CpiProgramId,
      data: Buffer.from([]),
    });

    const tx = new Transaction().add(ix);
    tx.feePayer = userAccount.publicKey;
    tx.recentBlockhash = svm.latestBlockhash();
    tx.sign(userAccount, dataAccount);
    svm.sendTransaction(tx);

    const accountInfo = svm.getAccount(dataAccount.publicKey);
    if (accountInfo === null) {
      throw new Error("Account not found");
    }
    const data = borsh.deserialize(
      schema,
      Counter,
      Buffer.from(accountInfo.data)
    ) as Counter;

    if (!data) {
      throw new Error("Failed to deserialize account data");
    }

    console.log("Data account count value: ", data.count);

    expect(data.count).toBe(1);
  });
});
