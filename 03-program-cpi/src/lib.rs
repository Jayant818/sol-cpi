use solana_program::{
    account_info::{next_account_info, AccountInfo}, entrypoint::{ ProgramResult}, instruction::{AccountMeta, Instruction}, msg, program::invoke, pubkey::Pubkey,
    entrypoint,
};

entrypoint!(process_instrcution);

pub fn process_instrcution(
    _program_address:&Pubkey,
    accounts: &[AccountInfo],
    instructions: &[u8],
)->ProgramResult{

    let mut iter = accounts.iter();

    let data_account = next_account_info(&mut iter)?;
    let double_program_account = next_account_info(&mut iter)?;

    let instruction = Instruction{
        program_id:*double_program_account.key,
        data:instructions.to_vec(),
        accounts:vec![AccountMeta::new(*data_account.key, true)],
    };

    invoke(&instruction, &[data_account.clone()])?;

    ProgramResult::Ok(())
}