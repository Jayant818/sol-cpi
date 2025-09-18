use solana_program::{
    account_info::{
        next_account_info, AccountInfo
    }, entrypoint::{self, ProgramResult}, msg, program::{ invoke, invoke_signed}, pubkey::Pubkey, system_instruction::create_account
};

entrypoint!(process_instruction);

fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instructions: &[u8],
)->ProgramResult{

    // Step 1) Get all the accounts 
    let mut acc_iter =  accounts.iter();
    let pda_account = next_account_info(&mut acc_iter)?;
    let payer_account = next_account_info(&mut acc_iter)?;
    let system_program_account = next_account_info(&mut acc_iter)?;

    let payer_pubKey = payer_account.key;


    // Step 2) Get the Pda 

    let (pda,bump) = Pubkey::find_program_address(&[b"client",payer_pubKey.as_ref()], &program_id);

    let ix = create_account(&payer_pubKey, &pda, 1000000000, 4, program_id);

    let signer_seed = &[
        b"client",
        payer_pubKey.as_ref(),
        &[bump]
    ];

    invoke(instruction, account_infos)

    invoke_signed(&ix, &[
        payer_account.clone(),
        pda_account.clone(),
        system_program_account.clone()
    ], &[signer_seed])?;

    ProgramResult::Ok(())
}