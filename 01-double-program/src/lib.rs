use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::{
    account_info::{next_account_info, AccountInfo},
    entrypoint::{ProgramResult}, pubkey::Pubkey,
    entrypoint,
};

#[derive(BorshDeserialize,BorshSerialize)]
struct Counter{
    count:u8
}

entrypoint!(process_instruction);

pub fn process_instruction(
    _program_id:&Pubkey,
    accounts : &[AccountInfo],
    _instruction: &[u8]
)->ProgramResult{

    let mut account_iter = accounts.iter();

    let data_account = next_account_info(&mut account_iter)?;

    let mut counter_state = Counter::try_from_slice(&data_account.data.borrow())?;

    if counter_state.count == 0 {
        counter_state.count = 1;
    }else {
        counter_state.count = counter_state.count*2;
    }

    counter_state.serialize(&mut *data_account.data.borrow_mut())?;

    ProgramResult::Ok(())
}