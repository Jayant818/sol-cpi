import {
  getCreateAccountInstruction,
  SystemInstruction,
} from "@solana-program/system";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { beforeEach, describe, expect, test } from "bun:test";
import { LiteSVM } from "litesvm";
import { getEffectiveConstraintOfTypeParameter } from "typescript";
import * as borsh from "borsh";
import { CounterState, Schema } from "./types";
import { executeRpcPubSubSubscriptionPlan } from "@solana/kit";

describe("Counter Program Test with litesvm", async () => {
  let svm: LiteSVM;
  let programId: PublicKey;
  let dataAccount: Keypair;
  let userAccount: Keypair;
  const LAMPORTS_PER_SOL = 1_000_000_000n;

  const programPath = "./double_program.so";

  beforeEach(async () => {
    svm = new LiteSVM();
    programId = PublicKey.unique();

    svm.addProgramFromFile(programId, programPath);

    dataAccount = Keypair.generate();
    userAccount = Keypair.generate();

    svm.airdrop(userAccount.publicKey, LAMPORTS_PER_SOL);

    let ix = SystemProgram.createAccount({
      fromPubkey: userAccount.publicKey,
      newAccountPubkey: dataAccount.publicKey,
      lamports: Number(svm.minimumBalanceForRentExemption(4n)),
      space: 1,
      programId: programId,
    });

    let tx = new Transaction().add(ix);

    tx.recentBlockhash = await svm.latestBlockhash();
    tx.feePayer = userAccount.publicKey;

    tx.sign(userAccount, dataAccount);
    await svm.sendTransaction(tx);
  });

  test("double counter variable make it 1 for 1st time", async () => {
    // STEPS
    // 1) Need to create a Tx with Ix to call the pg with required account
    // 2) Get Info of the data account and check the data is 1

    let ix = new TransactionInstruction({
      keys: [
        {
          isSigner: false,
          isWritable: true,
          pubkey: dataAccount.publicKey,
        },
      ],
      programId: programId,
      data: Buffer.from([]),
    });

    const Tx = new Transaction().add(ix);
    Tx.recentBlockhash = await svm.latestBlockhash();
    Tx.feePayer = userAccount.publicKey;

    Tx.sign(userAccount, dataAccount);
    await svm.sendTransaction(Tx);

    let accountInfo = await svm.getAccount(dataAccount.publicKey);
    if (accountInfo === null) {
      throw new Error("Error: cannot find the account");
    }
    let data = accountInfo.data;

    // Convert using borsh

    const values = borsh.deserialize(
      Schema,
      CounterState,
      Buffer.from(accountInfo.data)
    );

    // Here blockhash are static so it is problematic to use same blockhash again and again
    svm.expireBlockhash();

    console.log("Values: ", values.count);

    expect(values.count).toBe(1);
  });
});
